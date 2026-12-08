import { LETTERS } from '../data/letters'
import { FULL_DECAY_MS, MOOD_DECAY_MS, NEED_FLOOR, petLevel, stageOf } from '../data/pets'
import { STATIONS, STATION_COUNT, stationOf } from '../data/stations'
import { VOCAB } from '../data/vocab'
import { dayIndex, dueCount, tierOf } from '../lib/srs'
import type { DayLog, Pet, Profile, StationProgress } from './types'

export const today = (now = Date.now()) => dayIndex(now)

export const emptyDay = (): DayLog => ({
  answers: 0,
  correct: 0,
  ms: 0,
  games: 0,
  quizzes: 0,
  reviews: 0,
  drills: 0,
  stars: 0,
  fed: 0,
  played: 0,
  learned: 0,
  bestCombo: 0,
  coins: 0,
})

export const emptyStation = (): StationProgress => ({ learned: [], games: {}, quiz: 0, quizBest: 0, quizTries: 0 })

export function dayLog(p: Profile, day = today()): DayLog {
  return p.days[day] ?? emptyDay()
}

export function station(p: Profile, n: number): StationProgress {
  return p.stations[n] ?? emptyStation()
}

export function isPassed(p: Profile, n: number): boolean {
  return station(p, n).quiz > 0
}

export function stationUnlocked(p: Profile, n: number): boolean {
  if (n <= 1 || p.settings.unlockAll) return true
  return isPassed(p, n - 1)
}

export function learnDone(p: Profile, n: number): boolean {
  const st = stationOf(n)
  if (st.kind !== 'learn') return true
  const learned = station(p, n).learned
  return st.letters.every((l) => learned.includes(l))
}

export function quizUnlocked(p: Profile, n: number): boolean {
  return stationUnlocked(p, n) && (learnDone(p, n) || p.settings.unlockAll)
}

/** The station the child is working on: first unlocked one not yet passed. */
export function currentStation(p: Profile): number {
  for (let n = 1; n <= STATION_COUNT; n++) if (!isPassed(p, n)) return n
  return STATION_COUNT
}

/** Highest station whose material the child has met (for distractors and review). */
export function reachStation(p: Profile): number {
  let reach = 1
  for (let n = 1; n <= STATION_COUNT; n++) {
    const s = station(p, n)
    if (s.quiz > 0 || s.learned.length || Object.keys(s.games).length) reach = n
  }
  return Math.max(reach, currentStation(p))
}

export function passedCount(p: Profile): number {
  return STATIONS.filter((s) => isPassed(p, s.n)).length
}

export function totalStars(p: Profile): number {
  let sum = 0
  for (const s of Object.values(p.stations)) {
    sum += s.quiz
    for (const v of Object.values(s.games)) sum += v ?? 0
  }
  return sum
}

export const COLLECTABLE = [...LETTERS.map((l) => `L:${l.id}`), ...VOCAB.map((w) => `V:${w.id}`)]
const INITIAL_KEYS = LETTERS.filter((l) => l.kind === 'initial').map((l) => `L:${l.id}`)

export function cardStats(p: Profile) {
  let collected = 0
  let silver = 0
  let gold = 0
  for (const k of COLLECTABLE) {
    const t = tierOf(p.srs[k])
    if (t === 'none') continue
    collected++
    if (t === 'silver' || t === 'gold') silver++
    if (t === 'gold') gold++
  }
  const goldInitials = INITIAL_KEYS.filter((k) => tierOf(p.srs[k]) === 'gold').length
  return { collected, silver, gold, goldInitials, total: COLLECTABLE.length, initials: INITIAL_KEYS.length }
}

/** Pet with needs decayed to `now`. */
export function petNow(pet: Pet, now = Date.now()): Pet {
  const dt = Math.max(0, now - pet.at)
  const fullness = Math.max(Math.min(pet.fullness, NEED_FLOOR), pet.fullness - dt / FULL_DECAY_MS)
  const mood = Math.max(Math.min(pet.mood, NEED_FLOOR), pet.mood - dt / MOOD_DECAY_MS)
  return { ...pet, fullness, mood, at: Math.max(pet.at, now) }
}

export function petInfo(pet: Pet) {
  const lv = petLevel(pet.xp)
  return { ...lv, stage: stageOf(lv.level) }
}

export type PetFeeling = 'happy' | 'ok' | 'hungry' | 'bored'

export function petFeeling(pet: Pet): PetFeeling {
  if (pet.fullness < 35) return 'hungry'
  if (pet.mood < 35) return 'bored'
  if (pet.fullness >= 70 && pet.mood >= 70) return 'happy'
  return 'ok'
}

export function reviewDue(p: Profile, day = today()): number {
  return dueCount(p.srs, day)
}

export function minutesToday(p: Profile, day = today()): number {
  return dayLog(p, day).ms / 60000
}

/** Minutes left today, or Infinity without a limit. */
export function minutesLeft(p: Profile, day = today()): number {
  if (!p.settings.dailyLimit) return Infinity
  const bonus = p.bonusTime?.day === day ? p.bonusTime.minutes : 0
  return p.settings.dailyLimit + bonus - minutesToday(p, day)
}

/** Accuracy over the last `days` days (null when nothing was answered). */
export function recentAccuracy(p: Profile, days = 7, day = today()): number | null {
  let a = 0
  let c = 0
  for (let d = day - days + 1; d <= day; d++) {
    const log = p.days[d]
    if (log) {
      a += log.answers
      c += log.correct
    }
  }
  return a ? c / a : null
}
