import type { Letter } from '../data/letters'
import { SYLLABLE_SET, syllableParts, syllablesUpTo, TONES } from './items'
import { baseOf, decompose, makeId } from './pinyin'

export interface Example {
  id: string
  parts: string[]
  say: string
}

/** A few practice syllables built with a letter, varied in tone (for the 拼一拼 row). */
export function exampleSyllables(l: Letter, n: number, max = 4): Example[] {
  if (l.kind === 'whole') return []
  const bases: string[] = []
  for (const id of syllablesUpTo(n)) {
    const base = baseOf(id)
    if (bases.includes(base)) continue
    const d = decompose(base)
    if (!d || d.whole || !d.initial) continue
    if (l.kind === 'initial' ? d.initial === l.id : d.final === l.id && !d.medial) bases.push(base)
    if (bases.length >= max) break
  }
  return bases.flatMap((base, k) => {
    const tone = [0, 1, 2, 3].map((j) => TONES[(k + j) % 4]).find((t) => SYLLABLE_SET.has(makeId(base, t)))
    if (!tone) return []
    const id = makeId(base, tone)
    const parts = syllableParts(id)
    if (!parts) return []
    return [{ id, parts: parts.text, say: `${parts.say.join(' ')} {${id}}` }]
  })
}
