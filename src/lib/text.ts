import { sentenceTokens } from '../data/vocab'
import { sylText } from './items'
import { phraseToIds } from './pinyin'

/** Shows rhyme / tip markup as plain text: [b] → b, {ba1} → bā, {w:ba4_ba5} → bà ba. */
export function markupText(markup: string, toText: (id: string) => string = sylText): string {
  return markup
    .replace(/\[([^\]]+)\]/g, '$1')
    .replace(/\{w:([^}]+)\}/g, (_, id: string) => id.split('_').map(toText).join(' '))
    .replace(/\{([^}]+)\}/g, (_, id: string) => toText(id))
}

/** Speech markup for a word given as written pinyin ("píng guǒ"). */
export function sayIds(ids: string[]): string {
  return ids.length === 1 ? `{${ids[0]}}` : `{w:${ids.join('_')}}`
}

/** Speech markup for a letter's picture word (阿姨 → {w:a1_yi2}). */
export const letterWordSay = (l: { wordPy: string }) => sayIds(phraseToIds(l.wordPy))

/** Speech markup for a sentence: each clause is stitched from syllable clips. */
export function sentenceSay(py: string): string {
  const groups: string[][] = [[]]
  for (const t of sentenceTokens(py)) {
    groups[groups.length - 1].push(t.id)
    if (t.punct) groups.push([])
  }
  return groups
    .filter((g) => g.length)
    .map(sayIds)
    .join(' ')
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

export function dateText(t: number): string {
  const d = new Date(t)
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`
}

const ZONE_NAMES = ['上格', '中格', '下格']

/** "上格和中格" for the letters of a text. */
export function zonesText(zones: number[]): string {
  const names = [...new Set(zones)].sort().map((z) => ZONE_NAMES[z])
  if (names.length <= 1) return names.join('')
  return names.slice(0, -1).join('、') + '和' + names[names.length - 1]
}
