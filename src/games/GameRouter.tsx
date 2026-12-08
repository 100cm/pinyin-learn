import { useEffect } from 'react'
import { stationOf, type GameId } from '../data/stations'
import { go } from '../lib/router'
import { useProfile } from '../store/game'
import { stationUnlocked } from '../store/selectors'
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
  switch (id as GameId) {
    case 'memory':
      return <Memory n={n} />
    case 'train':
      return <Train n={n} />
    case 'trace':
      return <Trace n={n} />
    default:
      return <QuestionGame n={n} id={id as GameId} />
  }
}
