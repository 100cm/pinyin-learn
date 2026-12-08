/**
 * Core pinyin helpers.
 *
 * Syllable ids use the "numbered" convention shared with the audio files:
 *   ma3, lv4 (lǜ), ju2 (jú), guang1 … tone 5 = neutral (轻声).
 * A "base" is the written syllable without tone, using ü where it is written
 * (lü, nüe) and u where the dots are dropped (ju, xue, yun).
 */

export type Tone = 1 | 2 | 3 | 4 | 5

const TONE_CHARS: Record<string, string[]> = {
  a: ['a', 'ā', 'á', 'ǎ', 'à'],
  o: ['o', 'ō', 'ó', 'ǒ', 'ò'],
  e: ['e', 'ē', 'é', 'ě', 'è'],
  i: ['i', 'ī', 'í', 'ǐ', 'ì'],
  u: ['u', 'ū', 'ú', 'ǔ', 'ù'],
  ü: ['ü', 'ǖ', 'ǘ', 'ǚ', 'ǜ'],
}

const MARKED_TO_PLAIN: Record<string, [string, Tone]> = {}
for (const [plain, forms] of Object.entries(TONE_CHARS)) {
  forms.forEach((ch, i) => {
    if (i > 0) MARKED_TO_PLAIN[ch] = [plain, i as Tone]
  })
}

export const INITIALS = [
  'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x',
  'zh', 'ch', 'sh', 'r', 'z', 'c', 's', 'y', 'w',
] as const

export const FINALS = [
  'a', 'o', 'e', 'i', 'u', 'ü',
  'ai', 'ei', 'ui', 'ao', 'ou', 'iu', 'ie', 'üe', 'er',
  'an', 'en', 'in', 'un', 'ün',
  'ang', 'eng', 'ing', 'ong',
] as const

export const WHOLE_SYLLABLES = [
  'zhi', 'chi', 'shi', 'ri', 'zi', 'ci', 'si',
  'yi', 'wu', 'yu', 'ye', 'yue', 'yuan', 'yin', 'yun', 'ying',
] as const

const INITIALS_BY_LENGTH = [...INITIALS].sort((a, b) => b.length - a.length)
const FINAL_SET = new Set<string>(FINALS)
const WHOLE_SET = new Set<string>(WHOLE_SYLLABLES)

/** Place a tone mark following 标调规则: 有a不放过，没a找o e，i u并列标在后. */
export function markTone(base: string, tone: Tone): string {
  if (tone === 5) return base
  let idx = base.indexOf('a')
  if (idx < 0) idx = base.indexOf('e')
  if (idx < 0 && base.includes('ou')) idx = base.indexOf('o')
  if (idx < 0) {
    for (let i = base.length - 1; i >= 0; i--) {
      if ('iouü'.includes(base[i])) {
        idx = i
        break
      }
    }
  }
  if (idx < 0) return base
  const ch = base[idx]
  return base.slice(0, idx) + TONE_CHARS[ch][tone] + base.slice(idx + 1)
}

/** Index of the vowel that carries the tone mark (for teaching 标调). */
export function toneMarkIndex(base: string): number {
  const marked = markTone(base, 1)
  for (let i = 0; i < marked.length; i++) if (marked[i] !== base[i]) return i
  return -1
}

/** 'lǜ' → { base: 'lü', tone: 4 }. Unmarked syllables are neutral (5). */
export function parseMarked(s: string): { base: string; tone: Tone } {
  let tone: Tone = 5
  let base = ''
  for (const ch of s.normalize('NFC')) {
    const hit = MARKED_TO_PLAIN[ch]
    if (hit) {
      base += hit[0]
      tone = hit[1]
    } else {
      base += ch
    }
  }
  return { base, tone }
}

/** 'lv4' → { base: 'lü', tone: 4 }; 'ju2' → { base: 'ju', tone: 2 } */
export function parseId(id: string): { base: string; tone: Tone } {
  const m = /^([a-zü]+?)([1-5])?$/.exec(id.replace(/v/g, 'ü'))
  if (!m) throw new Error(`bad syllable id: ${id}`)
  // j q x y never show the dots.
  const base = m[1].replace(/^([jqxy])ü/, '$1u')
  return { base, tone: (m[2] ? Number(m[2]) : 5) as Tone }
}

export function makeId(base: string, tone: Tone): string {
  return base.replace(/ü/g, 'v') + tone
}

/** 'lv4' → 'lǜ' */
export function idToMarked(id: string): string {
  const { base, tone } = parseId(id)
  return markTone(base, tone)
}

/** 'lǜ' → 'lv4' */
export function markedToId(marked: string): string {
  const { base, tone } = parseMarked(marked)
  return makeId(base, tone)
}

export interface Decomposed {
  base: string
  /** Set for 整体认读音节 (zhi, yi, yuan …). */
  whole: string | null
  initial: string
  /** Glide for 三拼音节: i, u or ü. */
  medial: string
  /** The 韵母 as taught (ü form, e.g. 'üe' for xue). */
  final: string
}

/** Break a written base into its taught parts. Returns null for invalid input. */
export function decompose(baseIn: string): Decomposed | null {
  const base = baseIn.replace(/v/g, 'ü')
  if (WHOLE_SET.has(base)) {
    return { base, whole: base, initial: '', medial: '', final: '' }
  }
  const initial = INITIALS_BY_LENGTH.find((ini) => base.startsWith(ini)) ?? ''
  let rest = base.slice(initial.length)
  if (!rest) return null
  if (initial !== '' && 'jqxy'.includes(initial) && rest.startsWith('u')) {
    rest = 'ü' + rest.slice(1)
  }
  if (FINAL_SET.has(rest)) {
    return { base, whole: null, initial, medial: '', final: rest }
  }
  if ('iuü'.includes(rest[0]) && FINAL_SET.has(rest.slice(1))) {
    return { base, whole: null, initial, medial: rest[0], final: rest.slice(1) }
  }
  return null
}

/** Written form after blending parts, applying the ü-dots rule for j q x y. */
export function composeBase(initial: string, medial: string, final: string): string {
  const tail = medial + final
  if (initial !== '' && 'jqxy'.includes(initial)) return initial + tail.replace(/^ü/, 'u')
  return initial + tail
}

export function toneOf(id: string): Tone {
  return parseId(id).tone
}

export function baseOf(id: string): string {
  return parseId(id).base
}

/** Space separated marked pinyin → syllable ids. 'píng guǒ' → ['ping2','guo3'] */
export function phraseToIds(py: string): string[] {
  return py
    .trim()
    .split(/\s+/)
    .map((s) => s.replace(/[，。！？、,.!?'’]/g, ''))
    .filter(Boolean)
    .map((s) => markedToId(s.toLowerCase()))
}

export const TONE_NAMES: Record<Tone, string> = {
  1: '一声',
  2: '二声',
  3: '三声',
  4: '四声',
  5: '轻声',
}

/** Tone mark glyphs used on buttons. */
export const TONE_GLYPH: Record<Tone, string> = {
  1: 'ˉ',
  2: 'ˊ',
  3: 'ˇ',
  4: 'ˋ',
  5: '·',
}
