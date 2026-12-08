import { useEffect, useRef, useState } from 'react'
import { Activity } from '../components/Activity'
import { Pic } from '../components/art'
import { Speaker } from '../components/ui'
import { GAMES } from '../data/games'
import { speak } from '../lib/audio'
import { trainSet, type TrainSet } from '../lib/questions'
import { makeRng, shuffle } from '../lib/rng'
import { go } from '../lib/router'
import { trainStars } from '../lib/score'
import { sfx } from '../lib/sfx'
import { finishGame, type GameRes } from './finish'
import { GameResults } from './GameResults'
import { trainNextSay, trainStartSay } from '../voice/lines'

const ROUNDS = 3
const CARS = 5
const COLORS = ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#9775fa']

function makeSets(n: number): TrainSet[] {
  const rng = makeRng()
  const out: TrainSet[] = []
  for (let guard = 0; out.length < ROUNDS && guard < 30; guard++) {
    const s = trainSet(n, { n, rng }, CARS)
    if (guard < 20 && out.some((o) => o.items.join() === s.items.join())) continue
    out.push(s)
  }
  return out
}

const sayAll = (items: string[]) => items.map((x) => `[${x}]`).join(' ')

function Round({ set, onDone }: { set: TrainSet; onDone: (mistakes: number) => void }) {
  // The first carriage is already hooked on as a clue.
  const [placed, setPlaced] = useState(1)
  const [yard] = useState(() => shuffle(set.items.slice(1), makeRng()))
  const [mistakes, setMistakes] = useState(0)
  const [wrongHere, setWrongHere] = useState(0)
  const [shake, setShake] = useState<string | null>(null)
  const [leaving, setLeaving] = useState(false)
  const alive = useRef(true)
  const expected = set.items[placed]
  const done = placed >= set.items.length

  useEffect(() => {
    alive.current = true
    const t = setTimeout(() => void speak(trainStartSay(set.title, set.items[0])), 300)
    return () => {
      alive.current = false
      clearTimeout(t)
    }
  }, [set])

  const tap = (x: string) => {
    if (done || placed > set.items.indexOf(x)) return
    if (x === expected) {
      sfx('right')
      const next = placed + 1
      setPlaced(next)
      setWrongHere(0)
      if (next >= set.items.length) {
        void (async () => {
          await Promise.race([speak(sayAll(set.items)), new Promise((r) => setTimeout(r, window.__E2E__ ? 50 : 6000))])
          if (!alive.current) return
          sfx('whoosh')
          setLeaving(true)
          setTimeout(() => alive.current && onDone(mistakes), window.__E2E__ ? 50 : 1100)
        })()
      } else void speak(`[${x}]`)
      return
    }
    sfx('wrong')
    setMistakes((m) => m + 1)
    setShake(x)
    setTimeout(() => setShake(null), 500)
    const w = wrongHere + 1
    setWrongHere(w)
    if (w >= 2) void speak(trainNextSay(expected))
  }

  return (
    <div className="train-game">
      <p className="game-hint">
        按<b>{set.title}</b>的顺序，把车厢接到火车后面
      </p>
      <div className={`train-line${leaving ? ' leaving' : ''}`}>
        <div className="train" aria-label="火车">
          <Pic e="🚂" className="loco" />
          {set.items.map((x, i) => (
            <span key={x} className={`carriage${i < placed ? ' on' : ' slot'}`} style={i < placed ? { background: COLORS[i % COLORS.length] } : undefined}>
              <span className="py">{i < placed ? x : '?'}</span>
            </span>
          ))}
        </div>
        <div className="rails" aria-hidden="true" />
      </div>
      <div className="yard">
        {yard.map((x) => {
          const i = set.items.indexOf(x)
          const used = i < placed
          return (
            <button
              key={x}
              type="button"
              className={`carriage pick${used ? ' used' : ''}${shake === x ? ' shake' : ''}${wrongHere >= 2 && x === expected ? ' hint' : ''}`}
              style={{ background: used ? undefined : COLORS[i % COLORS.length] }}
              disabled={used || done}
              onClick={() => tap(x)}
              data-sfx="none"
              data-burst="none"
              data-ok={window.__E2E__ && x === expected ? '1' : undefined}
            >
              <span className="py">{x}</span>
            </button>
          )
        })}
      </div>
      {done && (
        <div className="train-done">
          <Speaker say={sayAll(set.items)} size="sm" label="再听一遍" />
          <span className="qv-good">
            <Pic e="🎉" />
            <span>接好啦，开车！</span>
          </span>
        </div>
      )}
    </div>
  )
}

function Game({ n, onDone }: { n: number; onDone: (mistakes: number) => void }) {
  const [sets] = useState(() => makeSets(n))
  const [idx, setIdx] = useState(0)
  const total = useRef(0)
  return (
    <Activity title={GAMES.train.name} emoji={GAMES.train.emoji} value={idx} max={sets.length} onExit={() => go(`/station/${n}`)}>
      <Round
        key={idx}
        set={sets[idx]}
        onDone={(m) => {
          total.current += m
          if (idx + 1 >= sets.length) onDone(total.current)
          else setIdx(idx + 1)
        }}
      />
    </Activity>
  )
}

export function Train({ n }: { n: number }) {
  const [round, setRound] = useState(1)
  const [res, setRes] = useState<GameRes | null>(null)
  if (res) {
    return (
      <GameResults
        n={n}
        id="train"
        res={res}
        onAgain={() => {
          setRes(null)
          setRound((r) => r + 1)
        }}
      />
    )
  }
  return (
    <Game
      key={round}
      n={n}
      onDone={(mistakes) => {
        const stars = trainStars(mistakes)
        setRes({ ...finishGame(n, 'train', stars, mistakes === 0), text: mistakes ? `接错了 ${mistakes} 次` : '一次都没接错！' })
      }}
    />
  )
}
