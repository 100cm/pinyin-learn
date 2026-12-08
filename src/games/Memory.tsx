import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Activity } from '../components/Activity'
import { Icon, Pic } from '../components/art'
import { GAMES } from '../data/games'
import { LETTER_MAP } from '../data/letters'
import { WORD_MAP } from '../data/vocab'
import { speak } from '../lib/audio'
import { splitKey } from '../lib/items'
import { memoryPairs, type MemoryPair } from '../lib/questions'
import { makeRng, shuffle } from '../lib/rng'
import { go } from '../lib/router'
import { memoryStars } from '../lib/score'
import { sfx } from '../lib/sfx'
import type { Card as SrsCard } from '../lib/srs'
import { useProfile } from '../store/game'
import { finishGame, type GameRes } from './finish'
import { GameResults } from './GameResults'
import { VOICE } from '../voice/lines'

const PAIRS = 6

interface MemCard {
  pair: MemoryPair
  face: 'text' | 'pic'
}

function deal(n: number, srs: Record<string, SrsCard>): MemCard[] {
  const rng = makeRng()
  const pairs = memoryPairs(n, { n, rng, srs }, PAIRS)
  return shuffle(
    pairs.flatMap((pair): MemCard[] => [
      { pair, face: 'text' },
      { pair, face: 'pic' },
    ]),
    rng,
  )
}

/** The little caption under a picture card (阿姨, 苹果 …). */
function caption(key: string): string {
  const [type, id] = splitKey(key)
  if (type === 'L') return LETTER_MAP[id]?.word ?? ''
  if (type === 'V') return WORD_MAP[id]?.hanzi ?? ''
  return ''
}

function Board({ n, onDone }: { n: number; onDone: (misses: number) => void }) {
  const p = useProfile()
  const [cards] = useState(() => deal(n, p.srs))
  const [open, setOpen] = useState<number[]>([])
  const [matched, setMatched] = useState<string[]>([])
  const [misses, setMisses] = useState(0)
  const [miss, setMiss] = useState<number[]>([])
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const words = cards[0]?.pair.key.startsWith('V:')

  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => {
    const t = setTimeout(() => void speak(words ? VOICE.memoryWords : VOICE.memoryLetters), 300)
    return () => clearTimeout(t)
  }, [words])

  const total = new Set(cards.map((c) => c.pair.key)).size
  const flip = (i: number) => {
    const c = cards[i]
    if (open.length >= 2 || open.includes(i) || matched.includes(c.pair.key)) return
    sfx('flip')
    // Pictures say their name; pinyin cards must be read by the child.
    if (c.face === 'pic') void speak(c.pair.say)
    if (!open.length) {
      setOpen([i])
      return
    }
    const j = open[0]
    setOpen([j, i])
    if (cards[j].pair.key === c.pair.key) {
      timer.current = setTimeout(() => {
        sfx('right')
        void speak(c.pair.say)
        const done = [...matched, c.pair.key]
        setMatched(done)
        setOpen([])
        if (done.length >= total) timer.current = setTimeout(() => onDone(misses), 1100)
      }, 450)
    } else {
      setMisses((m) => m + 1)
      timer.current = setTimeout(() => {
        sfx('wrong')
        setMiss([j, i])
        timer.current = setTimeout(() => {
          setMiss([])
          setOpen([])
        }, 450)
      }, 900)
    }
  }

  return (
    <Activity title={GAMES.memory.name} emoji={GAMES.memory.emoji} value={matched.length} max={total} onExit={() => go(`/station/${n}`)}>
      <div className="memory">
        <p className="game-hint">
          {words ? '拼音卡片和图片卡片是一对' : '字母卡片和图片卡片是一对'} · 翻错 {misses} 次
        </p>
        <div className="mem-grid">
          {cards.map((c, i) => {
            const isMatched = matched.includes(c.pair.key)
            const up = isMatched || open.includes(i)
            return (
              <button
                key={i}
                type="button"
                className={`mem-card${up ? ' up' : ''}${isMatched ? ' matched' : ''}${miss.includes(i) ? ' miss' : ''}`}
                style={{ '--i': i } as CSSProperties}
                onClick={() => flip(i)}
                data-sfx="none"
                aria-label={up ? (c.face === 'text' ? c.pair.text : caption(c.pair.key) || '图片') : `卡片 ${i + 1}`}
                data-pair={window.__E2E__ ? c.pair.key : undefined}
              >
                <span className="mem-inner">
                  <span className="mem-back" aria-hidden="true">
                    <Pic e="🚇" />
                  </span>
                  <span className="mem-front">
                    {c.face === 'text' ? (
                      <span className="mem-text py" style={{ '--len': Math.max(...c.pair.text.split(' ').map((t) => [...t].length)) } as CSSProperties}>
                        {c.pair.text}
                      </span>
                    ) : (
                      <>
                        <Pic e={c.pair.emoji} className="mem-pic" />
                        <span className="mem-cap zh">{caption(c.pair.key)}</span>
                      </>
                    )}
                    {isMatched && (
                      <span className="mem-ok" aria-hidden="true">
                        <Icon name="check-bold" />
                      </span>
                    )}
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </Activity>
  )
}

export function Memory({ n }: { n: number }) {
  const [round, setRound] = useState(1)
  const [res, setRes] = useState<GameRes | null>(null)
  if (res) {
    return (
      <GameResults
        n={n}
        id="memory"
        res={res}
        onAgain={() => {
          setRes(null)
          setRound((r) => r + 1)
        }}
      />
    )
  }
  return (
    <Board
      key={round}
      n={n}
      onDone={(misses) => {
        const stars = memoryStars(misses)
        setRes({ ...finishGame(n, 'memory', stars, misses === 0), text: misses ? `翻错了 ${misses} 次` : '一次都没翻错！' })
      }}
    />
  )
}
