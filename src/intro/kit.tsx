import { useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { Icon, Pic } from '../components/art'
import { layoutText } from '../data/strokes'
import { sylText } from '../lib/items'
import { picUrl } from '../lib/pic'
import type { Line } from './content'
import type { StepApi } from './types'
import { E2E, FLOORS, initialOf, reduced, tokenText, useChoice } from './util'

// ── text ─────────────────────────────────────────────────────────────────────

const TOKEN = /\[([^\]]+)\]|\{([^}]+)\}/g
const PUNCT = /([，。！？、：；]+)/

/** Groups text into phrases that only wrap after punctuation (so lines never break mid-word). */
function phrases(nodes: ReactNode[]): ReactNode[] {
  const groups: ReactNode[][] = [[]]
  for (const n of nodes) {
    if (typeof n !== 'string') {
      groups[groups.length - 1].push(n)
      continue
    }
    // odd pieces are the captured punctuation, which ends a phrase
    n.split(PUNCT).forEach((bit, j) => {
      if (bit) groups[groups.length - 1].push(bit)
      if (j % 2 === 1) groups.push([])
    })
  }
  return groups
    .filter((g) => g.length)
    .map((g, k) => (
      <span key={`ph${k}`} className="ix-ph">
        {g}
      </span>
    ))
}

/** Speech markup shown as text: sounds become bold pinyin (or a speaker when secret). */
export function Markup({ text, secret = false, chunk = false }: { text: string; secret?: boolean; chunk?: boolean }) {
  const out: ReactNode[] = []
  let last = 0
  let k = 0
  for (const m of text.matchAll(TOKEN)) {
    const at = m.index ?? 0
    if (at > last) out.push(text.slice(last, at))
    last = at + m[0].length
    if (secret && !m[1]) {
      out.push(
        <span key={k++} className="ix-tok secret" aria-label="听">
          <Icon name="speaker-high-fill" />
        </span>,
      )
    } else {
      out.push(
        <b key={k++} className={m[1] ? 'ix-tok py letter' : 'ix-tok py'}>
          {tokenText(m[1], m[2])}
        </b>,
      )
    }
  }
  if (last < text.length) out.push(text.slice(last))
  return <>{chunk ? phrases(out) : out}</>
}

// ── syllables ────────────────────────────────────────────────────────────────

type Tone = 1 | 2 | 3 | 4 | 5

const HAT: Record<1 | 2 | 3 | 4, string> = {
  1: 'M5 10H35',
  2: 'M10 16L30 4',
  3: 'M7 5L20 15L33 5',
  4: 'M10 4L30 16',
}

/** A tone mark drawn as a little yellow hat. */
export function ToneMark({ tone, className = '', style }: { tone: Tone; className?: string; style?: CSSProperties }) {
  if (tone === 5) return null
  return (
    <svg className={`ix-mark ${className}`} viewBox="0 0 40 20" aria-hidden="true" style={style}>
      <path d={HAT[tone]} className="o" />
      <path d={HAT[tone]} className="f" />
    </svg>
  )
}

const MARK = /[\u0304\u0301\u030C\u0300]/
const MARK_TONE: Record<string, Tone> = { '\u0304': 1, '\u0301': 2, '\u030C': 3, '\u0300': 4 }

/** Splits written pinyin around the tone-marked vowel. */
function splitVowel(s: string): { pre: string; base: string; tone: Tone; post: string } {
  const chars = [...s]
  for (let k = 0; k < chars.length; k++) {
    const nfd = chars[k].normalize('NFD')
    const m = nfd.match(MARK)
    if (m) {
      return {
        pre: chars.slice(0, k).join(''),
        base: nfd.replace(MARK, '').normalize('NFC'),
        tone: MARK_TONE[m[0]],
        post: chars.slice(k + 1).join(''),
      }
    }
  }
  return { pre: s, base: '', tone: 5, post: '' }
}

/** Written pinyin with its tone mark as a yellow hat. `color` paints 声母 blue and 韵母 red. */
export function Syl({
  id,
  text,
  color = false,
  ini,
  hatTag,
  hatLit = false,
  className = '',
}: {
  /** Syllable id (mao1); or give the written text. */
  id?: string
  text?: string
  color?: boolean
  /** The 声母 to split off (default: found automatically when coloured; false = none). */
  ini?: string | false
  /** A little label above the hat (声调). */
  hatTag?: string
  hatLit?: boolean
  className?: string
}) {
  const s = text ?? sylText(id ?? '')
  const i = ini === false ? '' : (ini ?? (color ? initialOf(s) : ''))
  const v = splitVowel(s.slice(i.length))
  return (
    <span className={`ix-syl py ${color ? 'color' : ''} ${className}`}>
      {i && <span className="ix-ini">{i}</span>}
      <span className="ix-fin">
        {v.pre}
        {v.base && (
          <span className={v.base === 'ü' ? 'ix-v tall' : 'ix-v'}>
            {v.base === 'i' ? 'ı' : v.base}
            <ToneMark tone={v.tone} className="ix-hat" />
            {hatTag && <span className={hatLit ? 'ix-hat-tag on' : 'ix-hat-tag'}>{hatTag}</span>}
          </span>
        )}
        {v.post}
      </span>
    </span>
  )
}

/** A coloured block: 声母 (blue), 韵母 (red), 整体认读 (green) or plain. */
export function Block({
  kind,
  label,
  className = '',
  children,
}: {
  kind: 'ini' | 'fin' | 'whole' | 'plain'
  label?: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <span className={`ix-block ${kind} ${className}`}>
      <span className="ix-block-face">{children}</span>
      {label && <span className="ix-block-label">{label}</span>}
    </span>
  )
}

// ── four-line three-grid house ───────────────────────────────────────────────

export interface FloorPick {
  /** Class for a floor: right / wrong / lit / hint. */
  state: (z: number) => string | undefined
  onPick: (z: number) => void
  /** The right floor (marked for e2e). */
  ok?: number
}

/** 四线三格 drawn as a little house; letters are drawn with the app's stroke font. */
export function House({
  letters = [],
  zones,
  dy = 0,
  draw = false,
  replay = 0,
  roof = true,
  labels = true,
  floors,
  className = '',
  style,
}: {
  letters?: string[]
  /** Highlighted floors (0 上格, 1 中格, 2 下格). */
  zones?: number[]
  /** Moves the letters up / down by whole floors (wrong placements). */
  dy?: number
  draw?: boolean
  replay?: number
  roof?: boolean
  labels?: boolean
  floors?: FloorPick
  className?: string
  style?: CSSProperties
}) {
  const LW = labels ? 1.5 : 0
  let x = LW + 0.7
  let n = 0
  const placed: { at: number; strokes: { d: string; dx: number; delay: string }[] }[] = []
  for (const ch of letters) {
    const l = layoutText(ch)
    placed.push({ at: x, strokes: l.strokes.map((s) => ({ d: s.d, dx: s.dx, delay: `${(n++ * 0.35).toFixed(2)}s` })) })
    x += l.width + 0.9
  }
  const inner = (placed.length ? x - 0.9 : x) + 0.7
  // an empty house stays wide enough to tap each floor
  const W = Math.max(inner, LW + (labels ? 3.4 : 2))
  const shift = (W - inner) / 2
  const top = roof ? -1.5 : -0.25
  const vbX = -0.25
  const vbW = W + 0.5
  const vbH = 3.3 - top
  return (
    <span className={`ix-house ${className}`} style={{ '--r': vbW / vbH, ...style } as CSSProperties}>
      <svg className="fourline" viewBox={`${vbX} ${top} ${vbW} ${vbH}`} aria-hidden="true">
        {roof && (
          <>
            <rect className="ix-chimney" x={W * 0.74} y={-1.25} width={0.36} height={0.75} rx={0.06} />
            <path className="ix-roof" d={`M-0.18 -0.08 L${W / 2} -1.38 L${W + 0.18} -0.08 Z`} />
          </>
        )}
        <rect className="ix-wall" x={0} y={-0.08} width={W} height={3.16} rx={0.12} />
        {[0, 1, 2].map((z) => (
          <rect key={z} className={zones?.includes(z) ? 'zone on' : 'zone'} x={0} y={z} width={W} height={1} />
        ))}
        {[0, 1, 2, 3].map((y) => (
          <line key={y} className={y === 2 ? 'gl base' : 'gl'} x1={0} x2={W} y1={y} y2={y} />
        ))}
        {labels && (
          // text in hundredths: tiny font sizes in user units render badly in some browsers
          <g transform="scale(0.01)">
            {FLOORS.map((name, z) => (
              <text key={name} className={zones?.includes(z) ? 'ix-flabel on' : 'ix-flabel'} x={LW * 50} y={z * 100 + 53} textAnchor="middle" dominantBaseline="central">
                {name}
              </text>
            ))}
          </g>
        )}
        {labels && <line className="ix-fsep" x1={LW} x2={LW} y1={0.08} y2={2.92} />}
        <g key={replay}>
          {placed.map((g, gi) => (
            <g key={gi} transform={`translate(${g.at + shift} ${dy})`}>
              {g.strokes.map((s, si) => (
                <path
                  key={si}
                  d={s.d}
                  transform={`translate(${s.dx} 0)`}
                  className={draw ? 'ink draw' : 'ink'}
                  pathLength={1}
                  style={draw ? { animationDelay: s.delay } : undefined}
                />
              ))}
            </g>
          ))}
        </g>
      </svg>
      {floors &&
        [0, 1, 2].map((z) => (
          <button
            key={z}
            type="button"
            className={`ix-floor ${floors.state(z) ?? ''}`}
            style={{ top: `${((z - top) / vbH) * 100}%`, height: `${(1 / vbH) * 100}%`, left: `${(0.25 / vbW) * 100}%`, width: `${(W / vbW) * 100}%` }}
            aria-label={FLOORS[z]}
            data-sfx="none"
            data-ok={E2E() && floors.ok === z ? '1' : undefined}
            onClick={() => floors.onPick(z)}
          />
        ))}
    </span>
  )
}

// ── things moving along a path ───────────────────────────────────────────────

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)

/**
 * Moves an SVG group along a path. `run` > 0 starts a ride (a new value rides
 * again); `loop` keeps riding while mounted.
 */
function useRide(run: number, ms: number, loop: boolean, place: (x: number, y: number, deg: number) => string) {
  const path = useRef<SVGPathElement>(null)
  const item = useRef<SVGGElement>(null)
  const placeRef = useRef(place)
  useLayoutEffect(() => {
    placeRef.current = place
  })
  useEffect(() => {
    const p = path.current
    const g = item.current
    if (!p || !g) return
    const len = p.getTotalLength()
    const put = (t: number) => {
      const a = p.getPointAtLength(t * len)
      const b = p.getPointAtLength(Math.min(len, t * len + 1))
      const c = p.getPointAtLength(Math.max(0, t * len - 1))
      g.setAttribute('transform', placeRef.current(a.x, a.y, (Math.atan2(b.y - c.y, b.x - c.x) * 180) / Math.PI))
    }
    if (!run) return put(0)
    if (reduced()) return put(1)
    let raf = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      const raw = (now - t0) / ms
      const t = loop ? raw % 1.25 : Math.min(1, raw)
      put(ease(Math.min(1, t)))
      if (loop || t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [run, ms, loop])
  return { path, item }
}

const ROAD: Record<1 | 2 | 3 | 4, string> = {
  1: 'M14 40H106',
  2: 'M14 62L106 18',
  3: 'M14 16Q60 112 106 16',
  4: 'M14 18L106 62',
}

/** A tone mark as a road with a little car driving along it. */
export function Road({ tone, run }: { tone: 1 | 2 | 3 | 4; run: number }) {
  const { path, item } = useRide(run, 1700, false, (x, y, deg) => `translate(${x} ${y}) rotate(${deg}) translate(0 -5) scale(-1 1)`)
  return (
    <svg className="ix-road" viewBox="0 0 120 76" aria-hidden="true">
      <path d={ROAD[tone]} className="ix-road-edge" />
      <path ref={path} d={ROAD[tone]} className="ix-road-top" />
      <path d={ROAD[tone]} className="ix-road-dash" />
      <g ref={item}>
        <image href={picUrl('🚗')} x={-15} y={-27} width={30} height={30} />
      </g>
    </svg>
  )
}

const TRACE: Record<1 | 2 | 3 | 4, string> = {
  1: 'M14 30H86',
  2: 'M20 62L80 14',
  3: 'M14 18L50 60L86 18',
  4: 'M20 14L80 62',
}

/** A big tone mark; while `on`, a finger traces it over and over. */
export function Trace({ tone, on }: { tone: 1 | 2 | 3 | 4; on: boolean }) {
  const { path, item } = useRide(on ? tone : 0, 1100, true, (x, y) => `translate(${x} ${y})`)
  return (
    <svg className="ix-trace" viewBox="0 0 100 76" aria-hidden="true">
      <path d={TRACE[tone]} className="o" />
      <path ref={path} d={TRACE[tone]} className="f" />
      <g ref={item} style={{ opacity: on ? 1 : 0 }}>
        <image href={picUrl('☝️')} x={-9} y={-3} width={26} height={26} />
      </g>
    </svg>
  )
}

// ── checks ───────────────────────────────────────────────────────────────────

/** Big answer buttons. */
export function Choice({
  api,
  keys,
  right,
  sayRight,
  sayWrong,
  label,
  render,
  className = '',
}: {
  api: StepApi
  keys: readonly string[]
  right: string
  sayRight: Line
  sayWrong: Line | ((k: string) => Line)
  label: (k: string) => string
  render: (k: string, state: string | undefined) => ReactNode
  className?: string
}) {
  const c = useChoice(api, { right: (k) => k === right, sayRight, sayWrong })
  return (
    <div className={`ix-choices n${keys.length} ${className}`}>
      {keys.map((k) => {
        const st = c.state(k)
        return (
          <button
            key={k}
            type="button"
            className={`ix-opt ${st ?? ''}`}
            data-sfx="none"
            data-ok={E2E() && k === right ? '1' : undefined}
            aria-label={label(k)}
            disabled={st === 'wrong' || st === 'off'}
            onClick={() => c.pick(k)}
          >
            {render(k, st)}
            {st === 'right' && (
              <span className="ix-opt-badge ok" aria-hidden="true">
                <Icon name="check-bold" />
              </span>
            )}
            {st === 'wrong' && (
              <span className="ix-opt-badge no" aria-hidden="true">
                <Icon name="x-bold" />
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

/** A pointing hand that taps at whatever it sits in. */
export function Hand({ className = '' }: { className?: string }) {
  return (
    <span className={`ix-hand ${className}`} aria-hidden="true">
      <Pic e="👆" />
    </span>
  )
}

/** Tap-to-hear card used all over the lessons. */
export function Tap({
  onTap,
  label,
  className = '',
  style,
  children,
}: {
  onTap: () => void
  label: string
  className?: string
  style?: CSSProperties
  children: ReactNode
}) {
  return (
    <button type="button" className={`ix-tap ${className}`} style={style} aria-label={label} data-sfx="none" onClick={onTap}>
      {children}
    </button>
  )
}
