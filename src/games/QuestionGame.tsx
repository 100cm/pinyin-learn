import { useState } from 'react'
import { QuestionRun } from '../components/QuestionRun'
import type { Variant } from '../components/QuestionView'
import { GAME_ROUNDS, GAMES } from '../data/games'
import type { GameId } from '../data/stations'
import { buildSet } from '../lib/questions'
import { makeRng } from '../lib/rng'
import { go } from '../lib/router'
import { gameStars, storyStars } from '../lib/score'
import { useProfile } from '../store/game'
import { finishGame, type GameRes } from './finish'
import { GameResults } from './GameResults'

/** Every multiple-choice game (balloon, fish, mole, tone, blend, picture, read, sort, split, grid, story). */
export function QuestionGame({ n, id }: { n: number; id: GameId }) {
  const p = useProfile()
  const meta = GAMES[id]
  const make = () => buildSet(n, meta.kinds?.(n) ?? ['listen-syllable'], meta.rounds ?? GAME_ROUNDS, { n, rng: makeRng(), srs: p.srs })
  const [run, setRun] = useState(() => ({ id: 1, qs: make() }))
  const [res, setRes] = useState<GameRes | null>(null)

  if (res) {
    return (
      <GameResults
        n={n}
        id={id}
        res={res}
        onAgain={() => {
          setRes(null)
          setRun((r) => ({ id: r.id + 1, qs: make() }))
        }}
      />
    )
  }
  return (
    <QuestionRun
      key={run.id}
      questions={run.qs}
      mode="game"
      variant={id as Variant}
      title={meta.name}
      emoji={meta.emoji}
      onExit={() => go(`/station/${n}`)}
      onDone={(r) => {
        const stars = id === 'story' ? storyStars(r.firstRight, r.total) : gameStars(r.firstRight, r.total)
        setRes({ ...finishGame(n, id, stars, r.perfect, r), text: `第一次就答对 ${r.firstRight}/${r.total} 题` })
      }}
    />
  )
}
