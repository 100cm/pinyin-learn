import { useEffect } from 'react'
import { stationOf, type GameId } from '../data/stations'
import { go } from '../lib/router'
import { act, useProfile } from '../store/game'
import { markSeen } from '../store/logic'
import { stationUnlocked } from '../store/selectors'
import { howtoId } from '../tour/content'
import { toursOff } from '../tour/flags'
import { HowTo } from '../tour/HowTo'
import { Memory } from './Memory'
import { QuestionGame } from './QuestionGame'
import { Trace } from './Trace'
import { Train } from './Train'

export function GameRouter({ n, id }: { n: number; id: string }) {
  const p = useProfile()
  const ok = stationUnlocked(p, n) && stationOf(n).games.includes(id as GameId)
  useEffect(() => {
    if (!ok) go(`/station/${n}`, true)
  }, [ok, n])
  if (!ok) return null
  const game = id as GameId
  // first play: a how-to card first (marking it seen swaps in the game)
  if (!toursOff() && !p.seen.includes(howtoId(game))) {
    return <HowTo n={n} id={game} onStart={() => act((q) => markSeen(q, howtoId(game)))} />
  }
  switch (game) {
    case 'memory':
      return <Memory n={n} />
    case 'train':
      return <Train n={n} />
    case 'trace':
      return <Trace n={n} />
    default:
      return <QuestionGame n={n} id={game} />
  }
}
