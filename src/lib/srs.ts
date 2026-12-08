/**
 * Leitner-style spaced repetition. Each learning item (letter, syllable,
 * word, tone) has a box 0–6; a correct answer on a due item moves it up a
 * box, a wrong answer moves it down and makes it due again today.
 */

export interface Card {
  box: number
  /** Day index when the item should be reviewed next. */
  due: number
  right: number
  wrong: number
  /** Day index of the last answer. */
  last: number
}

export const INTERVALS = [0, 1, 2, 4, 7, 15, 30]
export const MAX_BOX = INTERVALS.length - 1

/** Local calendar day number. */
export function dayIndex(now = Date.now()): number {
  const offset = new Date(now).getTimezoneOffset() * 60000
  return Math.floor((now - offset) / 86400000)
}

export function review(card: Card | undefined, correct: boolean, day: number): Card {
  const c: Card = card ? { ...card } : { box: 0, due: day, right: 0, wrong: 0, last: day }
  if (correct) {
    c.right++
    // Only promote when the item was due: cramming the same day does not count.
    if (c.box === 0 || c.due <= day) {
      c.box = Math.min(MAX_BOX, c.box + 1)
      c.due = day + INTERVALS[c.box]
    }
  } else {
    c.wrong++
    c.box = Math.max(1, Math.floor(c.box / 2))
    c.due = day
  }
  c.last = day
  return c
}

export type Tier = 'none' | 'bronze' | 'silver' | 'gold'

/** A card is collected once it has been answered correctly at least once. */
export function tierOf(card: Card | undefined): Tier {
  if (!card || card.box < 1 || card.right === 0) return 'none'
  if (card.box >= 4) return 'gold'
  if (card.box >= 3) return 'silver'
  return 'bronze'
}

export const TIER_NAMES: Record<Tier, string> = {
  none: '未收集',
  bronze: '铜卡',
  silver: '银卡',
  gold: '金卡',
}

/** Rough weakness score: higher means the child needs more practice. */
export function weakness(card: Card): number {
  const total = card.right + card.wrong
  const errRate = total ? card.wrong / total : 0
  return errRate * 3 + (MAX_BOX - card.box) * 0.3 + (card.wrong >= 3 ? 1 : 0)
}

/** Items due today (most overdue first), topped up with the weakest items. */
export function reviewQueue(srs: Record<string, Card>, day: number, limit = 10): string[] {
  const entries = Object.entries(srs)
  const due = entries
    .filter(([, c]) => c.due <= day && c.box > 0)
    .sort((a, b) => a[1].due - b[1].due || a[1].box - b[1].box)
    .map(([k]) => k)
  if (due.length >= limit) return due.slice(0, limit)
  const extra = entries
    .filter(([k, c]) => !due.includes(k) && c.wrong > 0)
    .sort((a, b) => weakness(b[1]) - weakness(a[1]))
    .map(([k]) => k)
  return [...due, ...extra].slice(0, limit)
}

export function dueCount(srs: Record<string, Card>, day: number): number {
  let n = 0
  for (const c of Object.values(srs)) if (c.due <= day && c.box > 0) n++
  return n
}

/** Weakest items that have been answered wrongly at least once. */
export function weakItems(srs: Record<string, Card>, limit = 12): string[] {
  return Object.entries(srs)
    .filter(([, c]) => c.wrong > 0)
    .sort((a, b) => weakness(b[1]) - weakness(a[1]))
    .slice(0, limit)
    .map(([k]) => k)
}
