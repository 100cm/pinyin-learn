import { describe, expect, it } from 'vitest'
import { dayIndex, review, reviewQueue, tierOf, type Card } from '../src/lib/srs'

describe('spaced repetition', () => {
  it('promotes on due correct answers only', () => {
    let c = review(undefined, true, 100)
    expect(c.box).toBe(1)
    expect(c.due).toBe(101)
    // Same-day cramming does not promote.
    c = review(c, true, 100)
    expect(c.box).toBe(1)
    c = review(c, true, 101)
    expect(c.box).toBe(2)
    expect(c.due).toBe(103)
  })

  it('demotes on mistakes and makes the item due today', () => {
    const c: Card = { box: 5, due: 120, right: 9, wrong: 0, last: 100 }
    const d = review(c, false, 110)
    expect(d.box).toBe(2)
    expect(d.due).toBe(110)
    expect(review({ ...c, box: 1 }, false, 110).box).toBe(1)
  })

  it('maps boxes to card tiers', () => {
    expect(tierOf(undefined)).toBe('none')
    expect(tierOf(review(undefined, false, 5))).toBe('none')
    expect(tierOf({ box: 1, due: 0, right: 1, wrong: 0, last: 0 })).toBe('bronze')
    expect(tierOf({ box: 3, due: 0, right: 1, wrong: 0, last: 0 })).toBe('silver')
    expect(tierOf({ box: 4, due: 0, right: 1, wrong: 0, last: 0 })).toBe('gold')
  })

  it('queues due items first, then weak ones', () => {
    const srs: Record<string, Card> = {
      'L:b': { box: 2, due: 10, right: 2, wrong: 0, last: 8 },
      'L:d': { box: 3, due: 50, right: 2, wrong: 3, last: 8 },
      'L:p': { box: 4, due: 50, right: 5, wrong: 0, last: 8 },
    }
    expect(reviewQueue(srs, 12, 10)).toEqual(['L:b', 'L:d'])
  })

  it('uses local calendar days', () => {
    const a = new Date(2024, 0, 1, 0, 5).getTime()
    const b = new Date(2024, 0, 1, 23, 55).getTime()
    expect(dayIndex(a)).toBe(dayIndex(b))
    expect(dayIndex(b + 10 * 60000)).toBe(dayIndex(a) + 1)
  })
})
