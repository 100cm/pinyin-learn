/**
 * Curriculum helpers: which syllables, words and sentences a child can read
 * at a given station, and how to display / pronounce learning items.
 */
import manifest from '../data/audioManifest.json'
import { LETTERS, LETTER_MAP, type Letter } from '../data/letters'
import { STATIONS, stationOf } from '../data/stations'
import { SENTENCES, VOCAB, WORD_MAP, sentenceTokens, type Sentence, type Word } from '../data/vocab'
import { baseOf, decompose, idToMarked, makeId, markTone, TONE_NAMES, type Tone } from './pinyin'
import { unique } from './rng'

export const SYLLABLE_SET: ReadonlySet<string> = new Set(manifest.syllables)
export const WORD_AUDIO_SET: ReadonlySet<string> = new Set(manifest.words)
export const TONES: Tone[] = [1, 2, 3, 4]

const stationCache = new Map<string, number>()

/** First station at which a written syllable can be read (Infinity if never). */
export function baseStation(base: string): number {
  let st = stationCache.get(base)
  if (st === undefined) {
    st = computeBaseStation(base)
    stationCache.set(base, st)
  }
  return st
}

function computeBaseStation(base: string): number {
  const d = decompose(base)
  if (!d) return Infinity
  if (d.whole) return LETTER_MAP[d.whole]?.station ?? Infinity
  let st = LETTER_MAP[d.final]?.station ?? Infinity
  if (d.initial) st = Math.max(st, LETTER_MAP[d.initial]?.station ?? Infinity)
  // 三拼音节 are introduced at station 6.
  if (d.medial) st = Math.max(st, 6, LETTER_MAP[d.medial]?.station ?? Infinity)
  return st
}

export const syllableStation = (id: string) => baseStation(baseOf(id))
export const wordStation = (w: Word) => Math.max(...w.syllables.map(syllableStation))
export const sentenceStation = (s: Sentence) =>
  Math.max(...sentenceTokens(s.py).map((t) => syllableStation(t.id)))

export const isSyllable = (id: string) => SYLLABLE_SET.has(id)
export const sylText = (id: string) => idToMarked(id)

/** All recorded tones (1–4) of a base. */
export function expandBase(base: string): string[] {
  return TONES.map((t) => makeId(base, t)).filter((id) => SYLLABLE_SET.has(id))
}

/** Stations covered by a station: itself, or the range a review station revises. */
export function stationRange(n: number): [number, number] {
  const st = stationOf(n)
  if (st.kind === 'learn') return [n, n]
  if (st.kind === 'final') return [1, n - 1]
  let from = n - 1
  while (from > 1 && stationOf(from - 1).kind === 'learn') from--
  return [from, n - 1]
}

const inRange = (x: number, [a, b]: [number, number]) => x >= a && x <= b

export function lettersUpTo(n: number): Letter[] {
  return LETTERS.filter((l) => l.station <= n)
}

/** Letters a station teaches (or revises). */
export function stationLetters(n: number): Letter[] {
  const range = stationRange(n)
  return LETTERS.filter((l) => inRange(l.station, range))
}

/** Practice syllables for a station (its own bases, or the whole range). */
export function stationSyllables(n: number): string[] {
  const range = stationRange(n)
  const bases = STATIONS.filter((s) => s.kind === 'learn' && inRange(s.n, range)).flatMap((s) => s.bases)
  return unique(bases.flatMap(expandBase)).filter((id) => syllableStation(id) <= n)
}

export function syllablesUpTo(n: number): string[] {
  return unique(
    STATIONS.filter((s) => s.kind === 'learn' && s.n <= n)
      .flatMap((s) => s.bases)
      .flatMap(expandBase),
  )
}

export function wordsUpTo(n: number): Word[] {
  return VOCAB.filter((w) => wordStation(w) <= n)
}

/** Words introduced in the station's range; falls back to all readable words. */
export function stationWords(n: number, min = 4): Word[] {
  const range = stationRange(n)
  const own = VOCAB.filter((w) => inRange(wordStation(w), range))
  if (own.length >= min) return own
  return wordsUpTo(n)
}

export function sentencesUpTo(n: number): Sentence[] {
  return SENTENCES.filter((s) => sentenceStation(s) <= n)
}

// ── tone items (stations 1–2: ā á ǎ à before any initials are taught) ─────

export interface ToneItem {
  letter: string
  tone: Tone
  text: string
  audio: string
}

export function toneItem(letterId: string, tone: Tone): ToneItem | null {
  const l = LETTER_MAP[letterId]
  if (!l?.toneBase) return null
  const audio = makeId(l.toneBase, tone)
  if (!SYLLABLE_SET.has(audio)) return null
  return { letter: letterId, tone, text: markTone(letterId, tone), audio }
}

/** Sound of a 韵母 with a tone, e.g. ('ui', 3) → 'wei3'. */
export function finalAudio(final: string, tone: Tone): string {
  const l = LETTER_MAP[final]
  if (l?.toneBase) {
    const id = makeId(l.toneBase, tone)
    if (SYLLABLE_SET.has(id)) return `{${id}}`
  }
  return `[${final}]`
}

export interface Parts {
  /** Written parts shown on cards, e.g. ['g', 'u', 'ā']. */
  text: string[]
  /** Speech markup for each part. */
  say: string[]
}

/** Split a syllable into the parts used for 拼读 (null for 整体认读). */
export function syllableParts(id: string): Parts | null {
  const base = baseOf(id)
  const d = decompose(base)
  if (!d || d.whole) return null
  const tone = (Number(id.slice(-1)) || 5) as Tone
  const text: string[] = []
  const say: string[] = []
  if (d.initial) {
    text.push(d.initial)
    say.push(`[${d.initial}]`)
  }
  if (d.medial) {
    text.push(d.medial)
    say.push(`[${d.medial}]`)
  }
  text.push(markTone(d.final, tone))
  say.push(finalAudio(d.final, tone))
  return { text, say }
}

// ── learning-item keys (used by the spaced-repetition store) ───────────────
//   L:b  letter     S:ba1  syllable     V:ping2_guo3  word     T:3  tone

export function keyText(key: string): string {
  const [type, id] = splitKey(key)
  if (type === 'L') return id
  if (type === 'S') return sylText(id)
  if (type === 'V') return WORD_MAP[id]?.py ?? id
  if (type === 'T') return TONE_NAMES[Number(id) as Tone] ?? id
  return id
}

export function keySay(key: string): string {
  const [type, id] = splitKey(key)
  if (type === 'L') return `[${id}]`
  if (type === 'S') return `{${id}}`
  if (type === 'V') return `{w:${id}}`
  if (type === 'T') return `{${makeId('a', Number(id) as Tone)}}`
  return ''
}

export function keyEmoji(key: string): string {
  const [type, id] = splitKey(key)
  if (type === 'L') return LETTER_MAP[id]?.emoji ?? ''
  if (type === 'V') return WORD_MAP[id]?.emoji ?? ''
  return ''
}

export function splitKey(key: string): [string, string] {
  const i = key.indexOf(':')
  return [key.slice(0, i), key.slice(i + 1)]
}

/** Category of a key, used by the parent report. */
export function keyCategory(key: string): string {
  const [type, id] = splitKey(key)
  if (type === 'L') {
    const l = LETTER_MAP[id]
    if (!l) return 'other'
    return l.kind === 'final' ? (l.group ?? 'single') : l.kind
  }
  if (type === 'S') return 'syllable'
  if (type === 'V') return 'word'
  return 'tone'
}

export const CATEGORY_NAMES: Record<string, string> = {
  initial: '声母',
  single: '单韵母',
  compound: '复韵母',
  special: '特殊韵母',
  nasal: '鼻韵母',
  whole: '整体认读',
  syllable: '音节拼读',
  word: '词语认读',
  tone: '声调',
}
