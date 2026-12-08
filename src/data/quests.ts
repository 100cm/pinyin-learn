import { hashString, makeRng, pick } from '../lib/rng'
import type { DayLog, Profile } from '../store/types'
import { reachStation } from '../store/selectors'

export interface Quest {
  id: string
  emoji: string
  title: string
  target: number
  metric: keyof DayLog
  /** Minimum station reached for the quest to be offered. */
  from?: number
}

const LEARN: Quest[] = [
  { id: 'correct-20', emoji: '✅', title: '答对 20 题', target: 20, metric: 'correct' },
  { id: 'correct-40', emoji: '✅', title: '答对 40 题', target: 40, metric: 'correct', from: 3 },
  { id: 'stars-5', emoji: '⭐', title: '拿到 5 颗星', target: 5, metric: 'stars' },
  { id: 'combo-8', emoji: '🔥', title: '连对 8 题', target: 8, metric: 'bestCombo' },
]

const ACTIVITY: Quest[] = [
  { id: 'games-2', emoji: '🎮', title: '玩 2 局游戏', target: 2, metric: 'games' },
  { id: 'learn-2', emoji: '📖', title: '认一认 2 张卡片', target: 2, metric: 'learned' },
  { id: 'review-1', emoji: '🔁', title: '完成 1 次复习', target: 1, metric: 'reviews', from: 2 },
  { id: 'drill-1', emoji: '🎯', title: '完成 1 次特训', target: 1, metric: 'drills', from: 4 },
  { id: 'quiz-1', emoji: '🚩', title: '闯关 1 次', target: 1, metric: 'quizzes' },
]

const PET: Quest[] = [
  { id: 'feed-1', emoji: '🍽️', title: '喂宠物吃东西', target: 1, metric: 'fed' },
  { id: 'play-2', emoji: '🎾', title: '陪宠物玩 2 次', target: 2, metric: 'played' },
]

export const QUESTS: Record<string, Quest> = Object.fromEntries([...LEARN, ...ACTIVITY, ...PET].map((q) => [q.id, q]))

/** Three quests for the day: one learning, one activity, one pet care. */
export function questsFor(p: Profile, day: number): string[] {
  const rng = makeRng(hashString(`${p.id}:${day}`))
  const reach = reachStation(p)
  const ok = (q: Quest) => (q.from ?? 0) <= reach
  return [pick(LEARN.filter(ok), rng).id, pick(ACTIVITY.filter(ok), rng).id, pick(PET, rng).id]
}

export function questProgress(q: Quest, log: DayLog): number {
  return Math.min(q.target, log[q.metric])
}

export const CHEST_COINS = [20, 40] as const
