import { Activity, Results } from '../components/Activity'
import { GAMES } from '../data/games'
import { stationOf, type GameId } from '../data/stations'
import { go } from '../lib/router'
import type { GameRes } from './finish'

export function GameResults({ n, id, res, onAgain }: { n: number; id: GameId; res: GameRes; onAgain: () => void }) {
  const list = stationOf(n).games
  const next = list[(list.indexOf(id) + 1) % list.length]
  const back = () => go(`/station/${n}`)
  const text = [res.text, res.best && res.stars > 0 ? '🏅 新纪录！' : ''].filter(Boolean).join(' ')
  return (
    <Activity title={GAMES[id].name} emoji={GAMES[id].emoji} confirmExit={false} onExit={back}>
      <Results
        stars={res.stars}
        coins={res.coins}
        xp={res.xp}
        text={text || undefined}
        missed={res.missed}
        onAgain={onAgain}
        onBack={back}
        onNext={next && next !== id ? () => go(`/station/${n}/game/${next}`) : undefined}
        nextLabel={next ? `${GAMES[next].emoji} ${GAMES[next].name}` : undefined}
      />
    </Activity>
  )
}
