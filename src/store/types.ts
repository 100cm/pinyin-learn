import type { GameId } from '../data/stations'
import type { Slot, Species } from '../data/pets'
import type { Card } from '../lib/srs'

export interface Pet {
  species: Species
  name: string
  xp: number
  fullness: number
  mood: number
  /** When fullness/mood were last written (they decay from here). */
  at: number
  wear: Partial<Record<Slot, string>>
  /** Food id → times eaten. */
  fed: Record<string, number>
  lastPlay: number
}

export interface StationProgress {
  /** Learn cards completed (letter ids). */
  learned: string[]
  /** Best stars per game. */
  games: Partial<Record<GameId, number>>
  /** Best quiz stars; 0 = not passed yet. */
  quiz: number
  quizBest: number
  quizTries: number
}

export interface DayLog {
  answers: number
  correct: number
  ms: number
  games: number
  quizzes: number
  reviews: number
  drills: number
  stars: number
  fed: number
  played: number
  learned: number
  bestCombo: number
  coins: number
}

export interface Stats {
  answers: number
  correct: number
  bestCombo: number
  games: number
  perfectGames: number
  gameKinds: GameId[]
  quizzes: number
  reviews: number
  /** Drill id → best percentage. */
  drills: Record<string, number>
  traced: number
  recordings: number
  feeds: number
  plays: number
  purchases: number
  coinsEarned: number
  chests: number
  daysActive: number
  dressed: number
}

export interface Settings {
  /** Read instructions with the device voice. */
  tts: boolean
  sfx: boolean
  music: boolean
  /** Speech rate for instructions. */
  rate: number
  /** 20-second eye break every 15 minutes. */
  eyeBreak: boolean
  /** Minutes per day; 0 = no limit. */
  dailyLimit: number
  /** Parents may open every station (for children who already know pinyin). */
  unlockAll: boolean
}

export interface Profile {
  id: string
  name: string
  avatar: string
  createdAt: number
  coins: number
  pet: Pet
  /** Food inventory. */
  items: Record<string, number>
  /** Permanent items (clothes, backgrounds, furniture). */
  owned: string[]
  room: { bg: string; deco: string[] }
  stations: Record<number, StationProgress>
  srs: Record<string, Card>
  stats: Stats
  /** Day index → activity (last ~90 days). */
  days: Record<number, DayLog>
  streak: { count: number; best: number; last: number }
  /** Achievement id → unlock time. */
  achievements: Record<string, number>
  /** Achievements the child hasn't looked at yet. */
  fresh: string[]
  quests: { day: number; ids: string[]; claimed: boolean }
  settings: Settings
  graduated?: number
  /** Extra minutes granted by a parent today. */
  bonusTime?: { day: number; minutes: number }
  /** Finished "认识拼音" lessons (src/data/intro.ts). */
  intro: string[]
  /** Guided tours and "how to play" cards already shown. */
  seen: string[]
}

export interface RootData {
  version: 1
  profiles: Record<string, Profile>
  order: string[]
  currentId: string | null
}

/** Something to celebrate on screen (achievement, level-up, chest…). */
export interface Celebration {
  id: string
  kind: 'achievement' | 'level' | 'hatch' | 'chest' | 'station'
  emoji: string
  title: string
  text: string
  coins?: number
  /** What to read aloud (speech markup) when it differs from title + text, e.g. no names. */
  say?: string
}
