import { ACHIEVEMENTS, type Achievement } from '../data/achievements'
import { STAGE_NAMES, petLevel, stageOf, type Species } from '../data/pets'
import { CHEST_COINS, QUESTS, questProgress, questsFor } from '../data/quests'
import { INTRO_COINS } from '../data/intro'
import { FOODS, MAX_DECO, SHOP_MAP } from '../data/shop'
import { STATION_COUNT, starsFor, stationOf, type GameId } from '../data/stations'
import { makeRng, pick, randInt, type Rng } from '../lib/rng'
import { dayIndex, review } from '../lib/srs'
import { hatchSay, levelSay } from '../voice/lines'
import { emptyDay, emptyStation, petNow } from './selectors'
import type { Celebration, DayLog, Profile, RootData, Settings, Stats } from './types'

/** Side-effect context for one store action: clock, randomness and things to celebrate. */
export interface Fx {
  now: number
  day: number
  rng: Rng
  out: Celebration[]
}

export function makeFx(now = Date.now(), rng: Rng = makeRng()): Fx {
  return { now, day: dayIndex(now), rng, out: [] }
}

let celebrationSeq = 0
function celebrate(fx: Fx, c: Omit<Celebration, 'id'>) {
  fx.out.push({ ...c, id: `${c.kind}-${fx.now}-${celebrationSeq++}` })
}

const KEEP_DAYS = 90

export const defaultSettings = (): Settings => ({
  tts: true,
  sfx: true,
  music: true,
  rate: 0.9,
  eyeBreak: true,
  dailyLimit: 20,
  unlockAll: false,
})

const emptyStats = (): Stats => ({
  answers: 0,
  correct: 0,
  bestCombo: 0,
  games: 0,
  perfectGames: 0,
  gameKinds: [],
  quizzes: 0,
  reviews: 0,
  drills: {},
  traced: 0,
  recordings: 0,
  feeds: 0,
  plays: 0,
  purchases: 0,
  coinsEarned: 0,
  chests: 0,
  daysActive: 0,
  dressed: 0,
})

export const START_COINS = 30

export function newProfile(
  input: { name: string; avatar: string; species: Species; petName: string },
  now = Date.now(),
  id = `p${now.toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`,
): Profile {
  return {
    id,
    name: input.name.trim() || '小朋友',
    avatar: input.avatar,
    createdAt: now,
    coins: START_COINS,
    pet: {
      species: input.species,
      name: input.petName.trim() || '小宝',
      xp: 0,
      fullness: 80,
      mood: 80,
      at: now,
      wear: {},
      fed: {},
      lastPlay: 0,
    },
    items: { 'food-xlb': 1, 'food-dbt': 1 },
    owned: ['bg-home'],
    room: { bg: 'bg-home', deco: [] },
    stations: {},
    srs: {},
    stats: emptyStats(),
    days: {},
    streak: { count: 0, best: 0, last: -1 },
    achievements: {},
    fresh: [],
    quests: { day: -1, ids: [], claimed: false },
    settings: defaultSettings(),
    intro: [],
    seen: [],
  }
}

// ---------------------------------------------------------------- helpers

export function ensureDay(p: Profile, fx: Fx): DayLog {
  let log = p.days[fx.day]
  if (!log) {
    log = p.days[fx.day] = emptyDay()
    for (const k of Object.keys(p.days)) if (Number(k) < fx.day - KEEP_DAYS) delete p.days[Number(k)]
  }
  return log
}

/** Fix the day's three quests the first time the child does anything that day. */
export function ensureQuests(p: Profile, fx: Fx) {
  if (p.quests.day !== fx.day) p.quests = { day: fx.day, ids: questsFor(p, fx.day), claimed: false }
}

/** Quests for display: today's saved quests, or what they will be. */
export function questsToday(p: Profile, day: number) {
  const q = p.quests.day === day ? p.quests : { day, ids: questsFor(p, day), claimed: false }
  const log = p.days[day] ?? emptyDay()
  const items = q.ids.map((id) => {
    const quest = QUESTS[id]
    return { quest, progress: questProgress(quest, log), done: questProgress(quest, log) >= quest.target }
  })
  return { items, claimed: q.claimed, ready: !q.claimed && items.every((i) => i.done) }
}

function earn(p: Profile, fx: Fx, coins: number) {
  if (coins <= 0) return
  p.coins += coins
  p.stats.coinsEarned += coins
  ensureDay(p, fx).coins += coins
}

export function gainXp(p: Profile, fx: Fx, amount: number) {
  const before = petLevel(p.pet.xp).level
  p.pet.xp += amount
  const after = petLevel(p.pet.xp).level
  if (after <= before) return
  if (before === 0) {
    celebrate(fx, {
      kind: 'hatch',
      emoji: '🐣',
      title: `${p.pet.name}出生啦！`,
      text: '宠物蛋孵出来了！快去家园看看它吧。',
      say: hatchSay(),
    })
  } else {
    const grown = stageOf(after) !== stageOf(before)
    celebrate(fx, {
      kind: 'level',
      emoji: '⬆️',
      title: `${p.pet.name}升到 ${after} 级！`,
      text: grown ? `长成${STAGE_NAMES[stageOf(after)]}啦，样子变了哦！` : '多学拼音，它会越长越大！',
      say: levelSay(after, grown ? stageOf(after) : null),
    })
  }
}

function bumpStreak(p: Profile, fx: Fx) {
  if (p.streak.last === fx.day) return
  p.streak.count = p.streak.last === fx.day - 1 ? p.streak.count + 1 : 1
  p.streak.best = Math.max(p.streak.best, p.streak.count)
  p.streak.last = fx.day
  p.stats.daysActive++
}

/** Pet needs are written back after decaying them to now. */
function freshPet(p: Profile, fx: Fx) {
  p.pet = petNow(p.pet, fx.now)
  return p.pet
}

// ---------------------------------------------------------------- learning

export interface AnswerInput {
  /** Learning items the question tested (SRS keys). */
  keys: string[]
  correct: boolean
  /** First attempt at this question: only first attempts count for memory and rewards. */
  first: boolean
  /** Current run of correct answers, including this one. */
  combo: number
}

export function applyAnswer(p: Profile, fx: Fx, a: AnswerInput): { coins: number; xp: number } {
  const log = ensureDay(p, fx)
  bumpStreak(p, fx)
  p.stats.bestCombo = Math.max(p.stats.bestCombo, a.combo)
  log.bestCombo = Math.max(log.bestCombo, a.combo)
  if (!a.first) return { coins: 0, xp: 0 }
  for (const k of a.keys) p.srs[k] = review(p.srs[k], a.correct, fx.day)
  p.stats.answers++
  log.answers++
  if (!a.correct) return { coins: 0, xp: 0 }
  p.stats.correct++
  log.correct++
  earn(p, fx, 1)
  const pet = petNow(p.pet, fx.now)
  // A well-fed, happy pet learns faster.
  const xp = pet.fullness >= 60 && pet.mood >= 60 ? 3 : 2
  gainXp(p, fx, xp)
  return { coins: 1, xp }
}

export function applyGame(p: Profile, fx: Fx, n: number, game: GameId, stars: number, perfect: boolean) {
  const log = ensureDay(p, fx)
  const st = (p.stations[n] ??= emptyStation())
  const prev = st.games[game] ?? 0
  st.games[game] = Math.max(prev, stars)
  p.stats.games++
  log.games++
  log.stars += stars
  if (!p.stats.gameKinds.includes(game)) p.stats.gameKinds.push(game)
  if (perfect) p.stats.perfectGames++
  const coins = stars * 5
  earn(p, fx, coins)
  gainXp(p, fx, 5)
  return { coins, best: stars > prev }
}

export function applyQuiz(p: Profile, fx: Fx, n: number, correct: number, total: number) {
  const log = ensureDay(p, fx)
  const st = (p.stations[n] ??= emptyStation())
  const ratio = total ? correct / total : 0
  const stars = starsFor(ratio)
  const firstPass = stars > 0 && st.quiz === 0
  st.quizTries++
  st.quizBest = Math.max(st.quizBest, ratio)
  st.quiz = Math.max(st.quiz, stars)
  p.stats.quizzes++
  log.quizzes++
  log.stars += stars
  const coins = stars ? 10 + stars * 5 + (firstPass ? 20 : 0) : 3
  earn(p, fx, coins)
  gainXp(p, fx, stars ? 10 : 3)
  if (firstPass) {
    if (n >= STATION_COUNT) p.graduated ??= fx.now
    celebrate(fx, stationNews(n))
  }
  return { stars, coins, firstPass, ratio }
}

/** The first review of the day pays the full bonus; extra rounds pay a little. */
export function applyReview(p: Profile, fx: Fx) {
  const log = ensureDay(p, fx)
  const coins = log.reviews === 0 ? 15 : 5
  p.stats.reviews++
  log.reviews++
  earn(p, fx, coins)
  gainXp(p, fx, 5)
  return { coins }
}

export function applyDrill(p: Profile, fx: Fx, id: string, correct: number, total: number) {
  const log = ensureDay(p, fx)
  const pct = total ? Math.round((correct / total) * 100) : 0
  p.stats.drills[id] = Math.max(p.stats.drills[id] ?? 0, pct)
  const coins = log.drills < 3 ? 10 : 3
  log.drills++
  earn(p, fx, coins)
  gainXp(p, fx, 5)
  return { coins, pct }
}

/** The child pressed “我学会了” on a letter card. */
export function markLearned(p: Profile, fx: Fx, n: number, letter: string): boolean {
  const log = ensureDay(p, fx)
  const st = (p.stations[n] ??= emptyStation())
  log.learned++
  if (st.learned.includes(letter)) return false
  st.learned.push(letter)
  earn(p, fx, 2)
  gainXp(p, fx, 3)
  return true
}

/** First time a starter lesson is finished: a few coins and xp. Returns the coins. */
export function completeIntro(p: Profile, fx: Fx, id: string): number {
  ensureDay(p, fx)
  if (p.intro.includes(id)) return 0
  p.intro.push(id)
  earn(p, fx, INTRO_COINS)
  gainXp(p, fx, 3)
  return INTRO_COINS
}

/** Guided tours and "how to play" cards are shown once per child. */
export function markSeen(p: Profile, id: string) {
  if (!p.seen.includes(id)) p.seen.push(id)
}

export function resetSeen(p: Profile) {
  p.seen = []
}

export function noteTraced(p: Profile) {
  p.stats.traced++
}

export function noteRecording(p: Profile) {
  p.stats.recordings++
}

export function addTime(p: Profile, fx: Fx, ms: number) {
  ensureDay(p, fx).ms += ms
}

export function grantTime(p: Profile, fx: Fx, minutes: number) {
  const prev = p.bonusTime?.day === fx.day ? p.bonusTime.minutes : 0
  p.bonusTime = { day: fx.day, minutes: prev + minutes }
}

// ---------------------------------------------------------------- pet & shop

export const PLAY_COOLDOWN_MS = 60 * 1000

export function feed(p: Profile, fx: Fx, foodId: string): 'ok' | 'none' | 'full' {
  const food = SHOP_MAP[foodId]
  if (!food || food.kind !== 'food' || !(p.items[foodId] > 0)) return 'none'
  const pet = freshPet(p, fx)
  if (pet.fullness >= 95) return 'full'
  p.items[foodId]--
  if (!p.items[foodId]) delete p.items[foodId]
  pet.fullness = Math.min(100, pet.fullness + (food.full ?? 10))
  pet.mood = Math.min(100, pet.mood + (food.mood ?? 3))
  pet.fed[foodId] = (pet.fed[foodId] ?? 0) + 1
  p.stats.feeds++
  ensureDay(p, fx).fed++
  gainXp(p, fx, 5)
  return 'ok'
}

export function play(p: Profile, fx: Fx): 'ok' | 'tired' {
  const pet = freshPet(p, fx)
  if (fx.now - pet.lastPlay < PLAY_COOLDOWN_MS) return 'tired'
  pet.lastPlay = fx.now
  pet.mood = Math.min(100, pet.mood + randInt(15, 20, fx.rng))
  p.stats.plays++
  ensureDay(p, fx).played++
  gainXp(p, fx, 3)
  return 'ok'
}

export const MAX_FOOD = 20

export function buy(p: Profile, _fx: Fx, id: string): 'ok' | 'poor' | 'owned' | 'special' | 'full' {
  const item = SHOP_MAP[id]
  if (!item || item.special) return 'special'
  if (item.kind === 'food') {
    if ((p.items[id] ?? 0) >= MAX_FOOD) return 'full'
  } else if (p.owned.includes(id)) return 'owned'
  if (p.coins < item.price) return 'poor'
  p.coins -= item.price
  if (item.kind === 'food') p.items[id] = (p.items[id] ?? 0) + 1
  else p.owned.push(id)
  p.stats.purchases++
  return 'ok'
}

/** Put on (or take off) a piece of clothing. Returns whether it is now worn. */
export function toggleWear(p: Profile, id: string): boolean {
  const item = SHOP_MAP[id]
  if (!item?.slot || !p.owned.includes(id)) return false
  if (p.pet.wear[item.slot] === id) {
    delete p.pet.wear[item.slot]
    return false
  }
  p.pet.wear[item.slot] = id
  p.stats.dressed++
  return true
}

export function setBackground(p: Profile, id: string): boolean {
  const item = SHOP_MAP[id]
  if (item?.kind !== 'bg' || !p.owned.includes(id)) return false
  p.room.bg = id
  return true
}

export function toggleDeco(p: Profile, id: string): 'on' | 'off' | 'full' | 'none' {
  const item = SHOP_MAP[id]
  if (item?.kind !== 'deco' || !p.owned.includes(id)) return 'none'
  const i = p.room.deco.indexOf(id)
  if (i >= 0) {
    p.room.deco.splice(i, 1)
    return 'off'
  }
  if (p.room.deco.length >= MAX_DECO) return 'full'
  p.room.deco.push(id)
  return 'on'
}

/** Open the daily chest once all three quests are done. */
export function claimChest(p: Profile, fx: Fx): { coins: number; food: string } | null {
  ensureQuests(p, fx)
  if (!questsToday(p, fx.day).ready) return null
  const coins = randInt(CHEST_COINS[0], CHEST_COINS[1], fx.rng)
  const food = pick(FOODS, fx.rng).id
  p.quests.claimed = true
  p.items[food] = Math.min(MAX_FOOD, (p.items[food] ?? 0) + 1)
  p.stats.chests++
  earn(p, fx, coins)
  return { coins, food }
}

// ---------------------------------------------------------------- achievements

/** The card shown when station `n` is passed for the first time. */
export function stationNews(n: number): Omit<Celebration, 'id'> {
  if (n >= STATION_COUNT) return { kind: 'station', emoji: '🎓', title: '拼音小博士！', text: '你通过了终点考试，学会了全部拼音！' }
  const next = stationOf(n + 1)
  return { kind: 'station', emoji: next.emoji, title: `${next.name}站开通啦！`, text: `拼音地铁向第 ${next.n} 站出发！` }
}

export function achievementNews(a: Achievement): Omit<Celebration, 'id'> {
  const reward = a.reward ? `，还得到了${SHOP_MAP[a.reward]?.name ?? '奖品'}` : ''
  return { kind: 'achievement', emoji: a.emoji, title: a.title, text: `${a.desc}${reward}！`, coins: a.coins }
}

export function evaluateAchievements(p: Profile, fx: Fx): string[] {
  const unlocked: string[] = []
  for (const a of ACHIEVEMENTS) {
    if (p.achievements[a.id]) continue
    const [cur, target] = a.goal(p)
    if (cur < target) continue
    p.achievements[a.id] = fx.now
    p.fresh.push(a.id)
    unlocked.push(a.id)
    earn(p, fx, a.coins)
    if (a.reward && !p.owned.includes(a.reward)) p.owned.push(a.reward)
    celebrate(fx, achievementNews(a))
  }
  return unlocked
}

// ---------------------------------------------------------------- backup

export const BACKUP_APP = 'pinyin-metro'

export interface Backup {
  app: typeof BACKUP_APP
  version: 1
  exportedAt: number
  data: RootData
}

export function exportBackup(data: RootData, now = Date.now()): string {
  const backup: Backup = { app: BACKUP_APP, version: 1, exportedAt: now, data }
  return JSON.stringify(backup)
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)

/** Fill in fields missing from older or hand-edited saves. */
export function normalizeProfile(raw: unknown): Profile | null {
  if (!isObj(raw) || typeof raw.id !== 'string' || !isObj(raw.pet)) return null
  const base = newProfile(
    {
      name: String(raw.name ?? ''),
      avatar: String(raw.avatar ?? '🐼'),
      species: (raw.pet.species as Species) ?? 'panda',
      petName: String(raw.pet.name ?? ''),
    },
    Number(raw.createdAt) || Date.now(),
    raw.id,
  )
  const r = raw as Partial<Profile>
  return {
    ...base,
    ...r,
    pet: { ...base.pet, ...r.pet },
    room: { ...base.room, ...r.room },
    stats: { ...base.stats, ...r.stats },
    streak: { ...base.streak, ...r.streak },
    quests: { ...base.quests, ...r.quests },
    settings: { ...base.settings, ...r.settings },
    items: { ...(r.items ?? base.items) },
    owned: [...new Set([...(r.owned ?? []), 'bg-home'])],
    stations: { ...r.stations },
    srs: { ...r.srs },
    days: { ...r.days },
    achievements: { ...r.achievements },
    fresh: [...(r.fresh ?? [])],
    intro: Array.isArray(r.intro) ? r.intro.filter((x) => typeof x === 'string') : [],
    seen: Array.isArray(r.seen) ? r.seen.filter((x) => typeof x === 'string') : [],
  }
}

export function normalizeRoot(raw: unknown): RootData {
  const out: RootData = { version: 1, profiles: {}, order: [], currentId: null }
  if (!isObj(raw) || !isObj(raw.profiles)) return out
  for (const v of Object.values(raw.profiles)) {
    const p = normalizeProfile(v)
    if (p) out.profiles[p.id] = p
  }
  const order = Array.isArray(raw.order) ? raw.order.filter((id): id is string => typeof id === 'string') : []
  out.order = [...new Set([...order.filter((id) => out.profiles[id]), ...Object.keys(out.profiles)])]
  out.currentId = typeof raw.currentId === 'string' && out.profiles[raw.currentId] ? raw.currentId : null
  return out
}

/** Parse a backup file. Throws with a parent-friendly message. */
export function parseBackup(text: string): RootData {
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    throw new Error('这不是拼音地铁的备份文件。')
  }
  if (!isObj(json) || json.app !== BACKUP_APP) throw new Error('这不是拼音地铁的备份文件。')
  const data = normalizeRoot(json.data)
  if (!data.order.length) throw new Error('备份文件里没有找到孩子的记录。')
  return data
}

/** Imported profiles replace local ones with the same id; others are kept. */
export function mergeBackup(local: RootData, incoming: RootData): RootData {
  const profiles = { ...local.profiles, ...incoming.profiles }
  const order = [...new Set([...local.order, ...incoming.order])].filter((id) => profiles[id])
  return { version: 1, profiles, order, currentId: local.currentId ?? incoming.order[0] ?? null }
}
