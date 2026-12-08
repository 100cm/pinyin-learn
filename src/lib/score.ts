/** Star rules for the different activities (kept in one place so they're easy to tune). */

/** Question games: share of questions answered right the first time. */
export function gameStars(firstRight: number, total: number): number {
  const r = total ? firstRight / total : 0
  return r >= 0.85 ? 3 : r >= 0.6 ? 2 : 1
}

/** 翻翻乐: number of mismatched flips. */
export const memoryStars = (misses: number) => (misses <= 3 ? 3 : misses <= 7 ? 2 : 1)

/** 字母小火车: wrong carriages tapped. */
export const trainStars = (mistakes: number) => (mistakes <= 1 ? 3 : mistakes <= 4 ? 2 : 1)

/** 读句子: sentences answered right the first time (out of 5). */
export const storyStars = (right: number, total: number) => (right >= total ? 3 : right >= total - 1 ? 2 : 1)

/** 描一描: times the pen wandered far off the stroke. */
export const traceStars = (slips: number) => (slips <= 3 ? 3 : slips <= 8 ? 2 : 1)
