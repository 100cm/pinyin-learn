import { describe, expect, it } from 'vitest'
import { ACHIEVEMENTS } from '../src/data/achievements'
import { QUESTS, questsFor } from '../src/data/quests'
import { FOODS } from '../src/data/shop'
import { stationOf } from '../src/data/stations'
import { makeRng } from '../src/lib/rng'
import { dayIndex } from '../src/lib/srs'
import { useGame } from '../src/store/game'
import {
  applyAnswer,
  applyDrill,
  applyGame,
  applyQuiz,
  applyReview,
  buy,
  claimChest,
  evaluateAchievements,
  exportBackup,
  feed,
  makeFx,
  markLearned,
  mergeBackup,
  newProfile,
  normalizeProfile,
  parseBackup,
  play,
  questsToday,
  setBackground,
  toggleDeco,
  toggleWear,
} from '../src/store/logic'
import { cardStats, currentStation, petNow, quizUnlocked, stationUnlocked } from '../src/store/selectors'
import { useUi } from '../src/store/ui'

const T0 = new Date(2025, 8, 1, 9, 0).getTime()
const DAY = 86400000
const kid = () => newProfile({ name: '小明', avatar: '🐯', species: 'dragon', petName: '龙龙' }, T0, 'kid1')
const fxAt = (t: number) => makeFx(t, makeRng(7))

describe('progress', () => {
  it('unlocks stations in order', () => {
    const p = kid()
    expect(stationUnlocked(p, 1)).toBe(true)
    expect(stationUnlocked(p, 2)).toBe(false)
    expect(quizUnlocked(p, 1)).toBe(false)
    const fx = fxAt(T0)
    for (const l of stationOf(1).letters) markLearned(p, fx, 1, l)
    expect(quizUnlocked(p, 1)).toBe(true)

    const fail = applyQuiz(p, fx, 1, 5, 10)
    expect(fail.stars).toBe(0)
    expect(stationUnlocked(p, 2)).toBe(false)

    const pass = applyQuiz(p, fx, 1, 9, 10)
    expect(pass).toMatchObject({ stars: 2, firstPass: true })
    expect(stationUnlocked(p, 2)).toBe(true)
    expect(currentStation(p)).toBe(2)
    expect(fx.out.some((c) => c.kind === 'station')).toBe(true)

    const again = applyQuiz(p, fx, 1, 10, 10)
    expect(again.firstPass).toBe(false)
    expect(p.stations[1].quiz).toBe(3)
  })

  it('rewards first-try answers and feeds spaced repetition', () => {
    const p = kid()
    const fx = fxAt(T0)
    const coins = p.coins
    expect(applyAnswer(p, fx, { keys: ['L:a'], correct: true, first: true, combo: 1 })).toEqual({ coins: 1, xp: 3 })
    expect(p.coins).toBe(coins + 1)
    expect(p.srs['L:a'].box).toBe(1)

    // Retries never move cards or pay out.
    expect(applyAnswer(p, fx, { keys: ['L:o'], correct: true, first: false, combo: 1 })).toEqual({ coins: 0, xp: 0 })
    expect(p.srs['L:o']).toBeUndefined()

    applyAnswer(p, fx, { keys: ['L:e'], correct: false, first: true, combo: 0 })
    expect(p.srs['L:e'].wrong).toBe(1)
    expect(cardStats(p).collected).toBe(1)
    expect(p.stats).toMatchObject({ answers: 2, correct: 1 })
  })

  it('hatches the egg after a few correct answers', () => {
    const p = kid()
    const fx = fxAt(T0)
    for (let i = 0; i < 7; i++) applyAnswer(p, fx, { keys: [], correct: true, first: true, combo: i + 1 })
    expect(fx.out.map((c) => c.kind)).toContain('hatch')
  })

  it('counts streaks and active days', () => {
    const p = kid()
    const answer = (t: number) => applyAnswer(p, fxAt(t), { keys: [], correct: true, first: true, combo: 1 })
    answer(T0)
    answer(T0 + 3600000)
    answer(T0 + DAY)
    expect(p.streak).toMatchObject({ count: 2, best: 2 })
    answer(T0 + 3 * DAY)
    expect(p.streak).toMatchObject({ count: 1, best: 2 })
    expect(p.stats.daysActive).toBe(3)
  })

  it('records games', () => {
    const p = kid()
    const fx = fxAt(T0)
    expect(applyGame(p, fx, 1, 'balloon', 2, false)).toEqual({ coins: 10, best: true })
    expect(applyGame(p, fx, 1, 'balloon', 1, false).best).toBe(false)
    expect(p.stations[1].games.balloon).toBe(2)
    expect(p.stats.gameKinds).toEqual(['balloon'])
  })

  it('pays less for extra reviews and drills on the same day', () => {
    const p = kid()
    const fx = fxAt(T0)
    expect([1, 2, 3].map(() => applyReview(p, fx).coins)).toEqual([15, 5, 5])
    expect([4, 6, 8, 10].map((right) => applyDrill(p, fx, 'tones', right, 10).coins)).toEqual([10, 10, 10, 3])
    expect(p.stats.drills.tones).toBe(100)
    expect(applyReview(p, fxAt(T0 + DAY)).coins).toBe(15)
  })
})

describe('achievements', () => {
  it('have unique ids and sane goals for a new child', () => {
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length)
    const p = kid()
    for (const a of ACHIEVEMENTS) {
      const [cur, target] = a.goal(p)
      expect(target, a.id).toBeGreaterThan(0)
      expect(cur, a.id).toBeLessThan(target)
    }
  })

  it('unlock once, pay coins and grant reward items', () => {
    const p = kid()
    const fx = fxAt(T0)
    p.stations[18] = { learned: [], games: {}, quiz: 1, quizBest: 0.8, quizTries: 1 }
    p.stations[1] = { learned: [], games: {}, quiz: 1, quizBest: 0.8, quizTries: 1 }
    const coins = p.coins
    const got = evaluateAchievements(p, fx)
    expect(got).toEqual(expect.arrayContaining(['first-station', 'graduate']))
    expect(p.owned).toContain('hat-doctor')
    expect(p.coins).toBeGreaterThan(coins)
    expect(evaluateAchievements(p, fx)).toEqual([])
  })
})

describe('pet and shop', () => {
  it('needs decay slowly and stop at the floor', () => {
    const p = kid()
    expect(petNow(p.pet, T0 + 30 * 60000).fullness).toBeCloseTo(79)
    expect(petNow(p.pet, T0 + 10 * DAY)).toMatchObject({ fullness: 10, mood: 10 })
  })

  it('feeds, plays and refuses when full or tired', () => {
    const p = kid()
    const fx = fxAt(T0)
    expect(feed(p, fx, 'food-cym')).toBe('none')
    expect(feed(p, fx, 'food-xlb')).toBe('ok')
    expect(p.items['food-xlb']).toBeUndefined()
    expect(p.pet.fullness).toBe(100)
    expect(feed(p, fx, 'food-dbt')).toBe('full')
    expect(play(p, fx)).toBe('ok')
    expect(play(p, fxAt(T0 + 10000))).toBe('tired')
    expect(play(p, fxAt(T0 + 61000))).toBe('ok')
  })

  it('buys, wears and decorates', () => {
    const p = kid()
    const fx = fxAt(T0)
    p.coins = 150
    expect(buy(p, fx, 'hat-doctor')).toBe('special')
    expect(buy(p, fx, 'hat-crown')).toBe('ok')
    expect(buy(p, fx, 'hat-crown')).toBe('owned')
    expect(buy(p, fx, 'bg-space')).toBe('poor')
    expect(toggleWear(p, 'hat-crown')).toBe(true)
    expect(p.pet.wear.hat).toBe('hat-crown')
    expect(toggleWear(p, 'hat-crown')).toBe(false)
    expect(setBackground(p, 'bg-space')).toBe(false)
    p.owned.push('deco-ball')
    expect(toggleDeco(p, 'deco-ball')).toBe('on')
    expect(toggleDeco(p, 'deco-ball')).toBe('off')
  })
})

describe('daily quests', () => {
  it('pick three valid quests per day, deterministically', () => {
    const p = kid()
    const day = dayIndex(T0)
    const ids = questsFor(p, day)
    expect(ids).toHaveLength(3)
    for (const id of ids) expect(QUESTS[id]).toBeDefined()
    expect(questsFor(p, day)).toEqual(ids)
  })

  it('open the chest only when every quest is done', () => {
    const p = kid()
    const fx = fxAt(T0)
    expect(claimChest(p, fx)).toBeNull()
    const log = (p.days[fx.day] = { ...p.days[fx.day], answers: 99, correct: 99, ms: 0, games: 9, quizzes: 9, reviews: 9, drills: 9, stars: 99, fed: 9, played: 9, learned: 9, bestCombo: 99, coins: 0 })
    expect(log.correct).toBe(99)
    expect(questsToday(p, fx.day).ready).toBe(true)
    const chest = claimChest(p, fx)
    expect(chest?.coins).toBeGreaterThanOrEqual(20)
    expect(FOODS.map((f) => f.id)).toContain(chest?.food)
    expect(claimChest(p, fx)).toBeNull()
  })
})

describe('backup', () => {
  it('round-trips and merges', () => {
    const p = kid()
    applyAnswer(p, fxAt(T0), { keys: ['L:a'], correct: true, first: true, combo: 1 })
    const data = { version: 1 as const, profiles: { [p.id]: p }, order: [p.id], currentId: p.id }
    const back = parseBackup(exportBackup(data))
    expect(back.profiles[p.id]).toEqual(p)

    const other = newProfile({ name: '小红', avatar: '🐰', species: 'bunny', petName: '' }, T0, 'kid2')
    const merged = mergeBackup({ version: 1, profiles: { kid2: other }, order: ['kid2'], currentId: 'kid2' }, back)
    expect(merged.order).toEqual(['kid2', 'kid1'])
    expect(merged.currentId).toBe('kid2')
  })

  it('rejects other files and repairs old saves', () => {
    expect(() => parseBackup('hello')).toThrow()
    expect(() => parseBackup('{"app":"other"}')).toThrow()
    const old = normalizeProfile({ id: 'x', name: '旧', pet: { species: 'cat', xp: 50 } })
    expect(old?.settings.dailyLimit).toBe(20)
    expect(old?.pet.xp).toBe(50)
    expect(old?.owned).toContain('bg-home')
  })
})

describe('store', () => {
  it('applies actions to the current child and queues celebrations', () => {
    const id = useGame.getState().addProfile({ name: '小刚', avatar: '🦁', species: 'panda', petName: '' })
    expect(useGame.getState().data.currentId).toBe(id)
    for (let i = 0; i < 10; i++)
      useGame.getState().act((p, fx) => applyAnswer(p, fx, { keys: ['L:a'], correct: true, first: true, combo: i + 1 }))
    const p = useGame.getState().data.profiles[id]
    expect(p.stats.correct).toBe(10)
    expect(p.achievements['hatch']).toBeDefined()
    expect(useUi.getState().queue.map((c) => c.kind)).toEqual(expect.arrayContaining(['hatch', 'achievement']))
  })
})
