import type { GameId } from '../data/stations'
import { act } from '../store/game'
import { applyGame } from '../store/logic'

export interface GameRes {
  stars: number
  coins: number
  xp: number
  best: boolean
  text?: string
  missed: string[]
}

/** Record a finished game and merge in what the questions already earned. */
export function finishGame(n: number, id: GameId, stars: number, perfect: boolean, extra?: { coins: number; xp: number; missed: string[] }): GameRes {
  const g = act((p, fx) => applyGame(p, fx, n, id, stars, perfect))
  return { stars, coins: g.coins + (extra?.coins ?? 0), xp: 5 + (extra?.xp ?? 0), best: g.best, missed: extra?.missed ?? [] }
}
