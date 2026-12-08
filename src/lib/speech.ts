/**
 * Speech markup, shared by playback (audio.ts), the narration generator
 * (scripts/gen-voice.ts) and the tests. No DOM here.
 *
 *   [b]              letter sound (real recording)
 *   {ba1}            syllable (real recording)
 *   {w:ping2_guo3}   word: narrator clip for multi-syllable words, else the syllable
 *   anything else    narration, pre-generated one sentence per clip
 *
 * Narration must be plain Chinese: no Latin letters or tone-marked pinyin, which the
 * narrator would read as English. Put sounds in tokens instead ("[b] 像个6").
 */

export type Part =
  | { t: 'letter'; id: string }
  | { t: 'syl'; id: string }
  | { t: 'word'; id: string }
  | { t: 'text'; text: string }

const TOKEN = /\[([^\]]+)\]|\{([^}]+)\}/g
const PUNCT = '\\s，。、！？,.!?：:；;~～—…·\\-'
const SILENT = new RegExp(`^[${PUNCT}]*$`)
const LEAD = new RegExp(`^[${PUNCT}]+`)
/** One clip per sentence, so lines built from templates share clips. */
const SENTENCE = /[^。！？!?]+[。！？!?]*/g

/** Canonical form of a narration sentence (also what the clip key hashes). */
export function normText(s: string): string {
  const t = s
    .replace(/\s+/g, ' ')
    .trim()
    .replace(LEAD, '')
    .replace(/([。！？!?])[。！？!?]+/g, '$1')
    .trim()
  return SILENT.test(t) ? '' : t
}

export function splitMarkup(markup: string): Part[] {
  const out: Part[] = []
  const text = (s: string) => {
    for (const sentence of s.match(SENTENCE) ?? []) {
      const n = normText(sentence)
      if (n) out.push({ t: 'text', text: n })
    }
  }
  let last = 0
  for (const m of markup.matchAll(TOKEN)) {
    text(markup.slice(last, m.index))
    last = (m.index ?? 0) + m[0].length
    if (m[1]) out.push({ t: 'letter', id: m[1] })
    else if (m[2].startsWith('w:')) out.push({ t: 'word', id: m[2].slice(2) })
    else out.push({ t: 'syl', id: m[2] })
  }
  text(markup.slice(last))
  return out
}

/** Narration sentences in a piece of markup. */
export const narrationOf = (markup: string): string[] =>
  splitMarkup(markup).flatMap((p) => (p.t === 'text' ? [p.text] : []))

/** Word ids in a piece of markup. */
export const wordsOf = (markup: string): string[] =>
  splitMarkup(markup).flatMap((p) => (p.t === 'word' ? [p.id] : []))

/** Multi-syllable words get a narrator clip; single syllables keep the real recording. */
export const isNarratedWord = (id: string) => id.includes('_')

/** Stable file name for a narration sentence (cyrb53, base 36). */
export function voiceKey(text: string): string {
  let h1 = 0xdeadbeef
  let h2 = 0x41c6ce57
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36)
}

/** Latin letters (incl. tone-marked pinyin) that must not reach the narrator. */
export const LATIN = /[A-Za-zÀ-ɏ]/
