import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { Activity } from '../components/Activity'
import { Icon, Pic } from '../components/art'
import { Btn, Speaker } from '../components/ui'
import { GAMES } from '../data/games'
import { LETTER_MAP } from '../data/letters'
import { hasGlyphs, layoutText } from '../data/strokes'
import { speak } from '../lib/audio'
import { lettersUpTo, stationLetters } from '../lib/items'
import { makeRng, shuffle } from '../lib/rng'
import { go } from '../lib/router'
import { traceStars } from '../lib/score'
import { sfx } from '../lib/sfx'
import { act } from '../store/game'
import { noteTraced } from '../store/logic'
import { finishGame, type GameRes } from './finish'
import { GameResults } from './GameResults'
import { traceDoneSay, traceStartSay } from '../voice/lines'

const TOP = -0.15
const HEIGHT = 3.3
const STEP = 0.05
/** How close (grid units) the finger must stay to the stroke. */
const TOL = 0.3
const START_TOL = 0.42
const AHEAD = 0.5
/** Further than this from the pen counts as a slip. */
const SLIP = 0.75

interface Pt {
  x: number
  y: number
}

const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y)

function pickLetters(n: number): string[] {
  const rng = makeRng()
  const own = stationLetters(n)
    .map((l) => l.id)
    .filter(hasGlyphs)
    .slice(0, 5)
  const extra = shuffle(
    lettersUpTo(n)
      .map((l) => l.id)
      .filter((id) => hasGlyphs(id) && !own.includes(id) && id.length <= 2),
    rng,
  )
  return [...own, ...extra].slice(0, Math.max(4, own.length))
}

/** Sample a stroke into evenly spaced points (grid units, layout offset applied). */
function sample(el: SVGPathElement, dx: number): Pt[] {
  const len = el.getTotalLength()
  const count = Math.max(2, Math.ceil(len / STEP))
  const out: Pt[] = []
  for (let i = 0; i <= count; i++) {
    const p = el.getPointAtLength((len * i) / count)
    out.push({ x: p.x + dx, y: p.y })
  }
  return out
}

function Pad({ text, onDone, onSlip }: { text: string; onDone: () => void; onSlip: () => void }) {
  const layout = useMemo(() => layoutText(text), [text])
  const w = Math.max(layout.width, 1.4)
  const x0 = (w - layout.width) / 2
  const vbX = -0.4
  const vbW = w + 0.8
  const svgRef = useRef<SVGSVGElement>(null)
  const pathRefs = useRef<(SVGPathElement | null)[]>([])
  const [pts, setPts] = useState<Pt[][]>([])
  const [cur, setCur] = useState(0)
  const [prog, setProg] = useState(0)
  const [nudge, setNudge] = useState(0)
  const drawing = useRef(false)
  const slipped = useRef(false)
  const finished = cur >= layout.strokes.length

  useLayoutEffect(() => {
    setPts(layout.strokes.map((s, i) => (pathRefs.current[i] ? sample(pathRefs.current[i]!, s.dx + x0) : [])))
  }, [layout, x0])

  useEffect(() => {
    if (finished) onDone()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished])

  const stroke = pts[cur] ?? []
  const isDot = stroke.length > 0 && dist(stroke[0], stroke[stroke.length - 1]) < 0.15
  const frac = stroke.length > 1 ? prog / (stroke.length - 1) : 0

  const toSvg = (e: RPointerEvent): Pt | null => {
    const svg = svgRef.current
    const m = svg?.getScreenCTM()
    if (!svg || !m) return null
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    return { x: p.x, y: p.y }
  }

  const complete = () => {
    drawing.current = false
    sfx(cur + 1 >= layout.strokes.length ? 'star' : 'pop')
    setCur((c) => c + 1)
    setProg(0)
  }

  const down = (e: RPointerEvent<SVGSVGElement>) => {
    if (finished || !stroke.length) return
    const p = toSvg(e)
    if (!p) return
    if (isDot) {
      if (dist(p, stroke[0]) < START_TOL + 0.1) complete()
      else setNudge((x) => x + 1)
      return
    }
    if (dist(p, stroke[prog]) < START_TOL) {
      drawing.current = true
      slipped.current = false
      e.currentTarget.setPointerCapture?.(e.pointerId)
    } else setNudge((x) => x + 1)
  }

  const move = (e: RPointerEvent<SVGSVGElement>) => {
    if (!drawing.current) return
    const p = toSvg(e)
    if (!p) return
    const ahead = Math.ceil(AHEAD / STEP)
    let best = prog
    for (let i = prog + 1; i <= Math.min(stroke.length - 1, prog + ahead); i++) if (dist(p, stroke[i]) < TOL) best = i
    if (best !== prog) {
      slipped.current = false
      if (best >= stroke.length - 2) complete()
      else setProg(best)
    } else if (!slipped.current && dist(p, stroke[prog]) > SLIP) {
      slipped.current = true
      onSlip()
    }
  }

  const up = () => {
    if (!drawing.current) return
    drawing.current = false
    if (stroke.length && prog >= (stroke.length - 1) * 0.9) complete()
  }

  const start = stroke[prog] ?? stroke[0]
  return (
    <svg
      ref={svgRef}
      className={`trace-pad${finished ? ' finished' : ''}`}
      viewBox={`${vbX} ${TOP} ${vbW} ${HEIGHT}`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      role="img"
      aria-label={`描一描 ${text}`}
    >
      {[0, 1, 2, 3].map((y) => (
        <line key={y} className={y === 2 ? 'gl base' : 'gl'} x1={vbX} x2={vbX + vbW} y1={y} y2={y} />
      ))}
      <g transform={`translate(${x0} 0)`}>
        {layout.strokes.map((s, i) => (
          <path
            key={`g${i}`}
            ref={(el) => {
              pathRefs.current[i] = el
            }}
            d={s.d}
            transform={`translate(${s.dx} 0)`}
            className={`guide${i === cur ? ' cur' : ''}`}
          />
        ))}
        {layout.strokes.map((s, i) =>
          i < cur ? (
            <path key={`d${i}`} d={s.d} transform={`translate(${s.dx} 0)`} className="ink" />
          ) : i === cur && frac > 0 ? (
            <path key={`d${i}`} d={s.d} transform={`translate(${s.dx} 0)`} className="ink" pathLength={1} strokeDasharray={`${frac} 2`} />
          ) : null,
        )}
        {!finished && layout.strokes[cur] && !isDot && prog === 0 && (
          <g transform={`translate(${layout.strokes[cur].dx} 0)`} className="ghost">
            <circle r="0.09">
              <animateMotion dur="1.8s" repeatCount="indefinite" path={layout.strokes[cur].d} />
            </circle>
          </g>
        )}
      </g>
      {!finished && start && (
        <g key={nudge} className={`pen-start${nudge ? ' nudge' : ''}`} transform={`translate(${start.x} ${start.y})`}>
          <circle r="0.16" />
          <text textAnchor="middle" dominantBaseline="central" fontSize="0.18">
            {cur + 1}
          </text>
        </g>
      )}
    </svg>
  )
}

function Game({ n, onDone }: { n: number; onDone: (slips: number) => void }) {
  const [letters] = useState(() => pickLetters(n))
  const [idx, setIdx] = useState(0)
  const [again, setAgain] = useState(0)
  const [ok, setOk] = useState(false)
  const slips = useRef(0)
  const text = letters[idx]

  useEffect(() => {
    setOk(false)
    const t = setTimeout(() => void speak(idx === 0 ? traceStartSay(text) : `[${text}]`), 300)
    return () => clearTimeout(t)
  }, [idx, text])

  const finish = () => {
    setOk(true)
    act(noteTraced)
    void speak(traceDoneSay(text))
    setTimeout(
      () => {
        if (idx + 1 >= letters.length) onDone(slips.current)
        else setIdx(idx + 1)
      },
      window.__E2E__ ? 50 : 1500,
    )
  }

  const l = LETTER_MAP[text]
  return (
    <Activity title={GAMES.trace.name} emoji={GAMES.trace.emoji} value={idx + (ok ? 1 : 0)} max={letters.length} onExit={() => go(`/station/${n}`)}>
      <div className="trace">
        <p className="game-hint">按笔顺描一描：从绿色圆点出发，手指不要离开线条</p>
        <div className="trace-main card">
          <div className="trace-side">
            <div className="trace-letter py">{text}</div>
            {l?.emoji && (
              <div className="trace-emoji">
                <Pic e={l.emoji} />
              </div>
            )}
            <Speaker say={`[${text}]`} size="sm" />
          </div>
          <Pad key={`${idx}-${again}`} text={text} onDone={finish} onSlip={() => slips.current++} />
        </div>
        <div className="trace-foot">
          {ok ? (
            <span className="qv-good">
              <Pic e="🎉" />
              <span>写得真好！</span>
            </span>
          ) : (
            <Btn className="ghost" size="sm" sound="whoosh" onClick={() => setAgain((a) => a + 1)}>
              <Icon name="arrow-counter-clockwise-bold" />
              重写
            </Btn>
          )}
          {window.__E2E__ && !ok && (
            <button type="button" className="link small" data-ok="1" onClick={finish}>
              skip
            </button>
          )}
        </div>
      </div>
    </Activity>
  )
}

export function Trace({ n }: { n: number }) {
  const [round, setRound] = useState(1)
  const [res, setRes] = useState<GameRes | null>(null)
  if (res) {
    return (
      <GameResults
        n={n}
        id="trace"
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
      onDone={(slips) => {
        const stars = traceStars(slips)
        setRes({ ...finishGame(n, 'trace', stars, false), text: stars >= 3 ? '笔顺正确，线条很稳！' : '写得不错，手指再稳一点会更棒' })
      }}
    />
  )
}
