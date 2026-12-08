import type { CSSProperties, ReactNode } from 'react'
import { Icon, Pic } from '../components/art'
import { FourLine } from '../components/FourLine'
import type { GameId } from '../data/stations'
import { GLYPHS } from '../data/strokes'

/**
 * Tiny looping mock-ups of each game for the how-to cards. Every demo is drawn on a
 * 300 × 180 stage in px; a hand taps the right answer and the answer reacts.
 * Without animation (reduced motion) each demo shows its "answered" frame.
 */

type Pt = readonly [number, number]

const css = (s: Record<string, string | number>) => s as CSSProperties

/** The demo hand: its fingertip rests on `at`; with `first` it taps there before. */
function Hand({ at, first }: { at: Pt; first?: Pt }) {
  const style: Record<string, string | number> = { left: at[0], top: at[1] }
  if (first) {
    style['--fx'] = `${first[0] - at[0]}px`
    style['--fy'] = `${first[1] - at[1]}px`
  }
  return (
    <span className={`ht-hand${first ? ' two' : ''}`} style={css(style)}>
      <Pic e="👆" />
    </span>
  )
}

/** A ring where the finger lands (tap 1 or 2 of a two-tap demo). */
function Ripple({ at, tap = 0 }: { at: Pt; tap?: 0 | 1 | 2 }) {
  return <span className={`ht-ripple${tap ? ` t${tap}` : ''}`} style={{ left: at[0], top: at[1] }} />
}

/** "You hear this": the sound the game plays, as a speaker bubble. */
function Ear({ text }: { text: string }) {
  return (
    <span className="ht-ear">
      <span className="ht-ear-ico">
        <Icon name="speaker-high-fill" />
      </span>
      <b className="py">{text}</b>
    </span>
  )
}

/** Green ring + tick on the right answer. */
function Ok() {
  return (
    <i className="ht-ok">
      <span>
        <Icon name="check-bold" />
      </span>
    </i>
  )
}

/** An answer card centred on (x, y). */
function Opt({
  x,
  y,
  w,
  h,
  hit,
  className = '',
  style,
  children,
}: {
  x: number
  y: number
  w: number
  h: number
  hit?: boolean
  className?: string
  style?: Record<string, string | number>
  children: ReactNode
}) {
  return (
    <span className={`ht-opt${hit ? ' hit' : ''} ${className}`} style={css({ ...style, left: x - w / 2, top: y - h / 2, width: w, height: h })}>
      {children}
      {hit && <Ok />}
    </span>
  )
}

const COLS3 = [70, 150, 230]

function Balloon() {
  const items = [
    ['o', '#4fb3ff', '#2f86cc'],
    ['a', '#ff6b8b', '#d94467'],
    ['e', '#ffc93c', '#d99a00'],
  ]
  return (
    <>
      <Ear text="a" />
      {items.map(([t, c, d], k) => (
        <span key={t} className={`ht-balloon${k === 1 ? ' hit' : ''}`} style={css({ left: COLS3[k], top: 94, '--oc': c, '--od': d })}>
          <i className="ht-skin" />
          <b className="py">{t}</b>
        </span>
      ))}
      <Pic e="💥" className="ht-burst" style={{ left: 150, top: 90 }} />
      <Ripple at={[150, 98]} />
      <Hand at={[150, 100]} />
    </>
  )
}

function Fish() {
  const items: [string, string, string, number, number][] = [
    ['p', '#ffa94d', '#e8590c', 64, 82],
    ['b', '#ff6b8b', '#d94467', 142, 132],
    ['m', '#69db7c', '#2f9e44', 222, 82],
  ]
  return (
    <>
      <span className="ht-sea" />
      <Pic e="🐱" className="ht-cat" />
      <Ear text="b" />
      {items.map(([t, c, d, x, y], k) => (
        <span key={t} className={`ht-fish${k === 1 ? ' hit' : ''}`} style={css({ left: x, top: y, '--oc': c, '--od': d })}>
          <b className="py">{t}</b>
          {k === 1 && <Ok />}
        </span>
      ))}
      <Pic e="💦" className="ht-burst" style={{ left: 146, top: 92 }} />
      <Ripple at={[140, 132]} />
      <Hand at={[140, 134]} />
    </>
  )
}

function Mole() {
  return (
    <>
      <span className="ht-grass" />
      <Ear text="d" />
      {['t', 'd', 'n'].map((t, k) => (
        <span key={t} className={`ht-mole${k === 1 ? ' hit' : ''}`} style={{ left: 60 + k * 90 }}>
          <span className="ht-pit">
            <Pic e="🐹" />
          </span>
          <b className="ht-sign py">{t}</b>
        </span>
      ))}
      <Pic e="💫" className="ht-dizzy" style={{ left: 150, top: 84 }} />
      <Pic e="🔨" className="ht-hammer" style={{ left: 178, top: 80 }} />
      <Ripple at={[150, 104]} />
      <Hand at={[150, 106]} />
    </>
  )
}

const TRACK = ['M8 14 L92 14', 'M8 44 L92 10', 'M8 18 Q30 52 50 44 Q70 36 92 8', 'M8 8 L92 44']
const TONE = ['一声', '二声', '三声', '四声']
const TONE_C = ['#4fb3ff', '#69c34d', '#ffa94d', '#ff6b8b']

function Tone() {
  return (
    <>
      <Ear text="mā" />
      {TRACK.map((d, k) => (
        <Opt key={k} x={42 + k * 72} y={104} w={64} h={74} hit={k === 0} className="ht-tone" style={{ '--oc': TONE_C[k] }}>
          <span className="ht-trackbox">
            <svg className="ht-track" viewBox="0 0 100 52">
              <path d={d} className="rail" />
              <path d={d} className="rail-top" />
            </svg>
            {k === 0 && <Pic e="🚃" className="ht-car" />}
          </span>
          <small>{TONE[k]}</small>
        </Opt>
      ))}
      <Ripple at={[42, 104]} />
      <Hand at={[42, 106]} />
    </>
  )
}

function Blend() {
  return (
    <>
      <span className="ht-sum">
        <b className="ht-part p0 py">b</b>
        <i>+</i>
        <b className="ht-part p1 py">a</b>
        <i>=</i>
        <b className="ht-part ans py">
          <span className="q">?</span>
          <span className="a">bā</span>
        </b>
      </span>
      {['pā', 'bā', 'mā'].map((t, k) => (
        <Opt key={t} x={COLS3[k]} y={124} w={72} h={54} hit={k === 1}>
          <b className="py">{t}</b>
        </Opt>
      ))}
      <Ripple at={[150, 126]} />
      <Hand at={[150, 128]} />
    </>
  )
}

function Picture() {
  return (
    <>
      <span className="ht-photo">
        <span className="ht-frame">
          <Pic e="🐱" />
        </span>
        <span className="ht-hint">
          猫
          <Icon name="speaker-high-fill" />
        </span>
      </span>
      {['niú', 'māo', 'yú'].map((t, k) => (
        <Opt key={t} x={COLS3[k]} y={130} w={72} h={50} hit={k === 1}>
          <b className="py">{t}</b>
        </Opt>
      ))}
      <Ripple at={[150, 132]} />
      <Hand at={[150, 134]} />
    </>
  )
}

function Read() {
  return (
    <>
      <b className="ht-word py">māo</b>
      {['🐮', '🐱', '🐟'].map((e, k) => (
        <Opt key={e} x={COLS3[k]} y={122} w={70} h={66} hit={k === 1}>
          <Pic e={e} />
        </Opt>
      ))}
      <Ripple at={[150, 124]} />
      <Hand at={[150, 126]} />
    </>
  )
}

function Sort() {
  return (
    <>
      <b className="ht-item py">b</b>
      {['声母', '韵母'].map((t, k) => (
        <Opt key={t} x={96 + k * 108} y={122} w={92} h={80} hit={k === 0} className="ht-basket">
          <Pic e="🧺" />
          <small>{t}</small>
        </Opt>
      ))}
      <Ripple at={[96, 130]} />
      <Hand at={[96, 132]} />
    </>
  )
}

function Split() {
  return (
    <>
      <span className="ht-cut">
        <Pic e="✂️" className="ht-scissors" />
        <b className="py ini">b</b>
        <b className="py fin">ā</b>
      </span>
      {['p', 'b', 'm'].map((t, k) => (
        <Opt key={t} x={COLS3[k]} y={128} w={64} h={54} hit={k === 1}>
          <b className="py">{t}</b>
        </Opt>
      ))}
      <Ripple at={[150, 130]} />
      <Hand at={[150, 132]} />
    </>
  )
}

function Grid() {
  return (
    <>
      <b className="ht-item small py">a</b>
      {[-1, 0, 1].map((dy, k) => (
        <Opt key={dy} x={60 + k * 90} y={114} w={80} h={96} hit={k === 1} className="ht-lines">
          <FourLine text="a" dy={dy} height={84} zones={[1]} label="a" />
        </Opt>
      ))}
      <Ripple at={[150, 116]} />
      <Hand at={[150, 118]} />
    </>
  )
}

const SENTENCE = ['xiǎo', 'māo', 'chī', 'yú']
const SCENES = [
  ['🐶', '🦴'],
  ['🐱', '🐟'],
  ['🐰', '🥕'],
]

function Story() {
  return (
    <>
      <span className="ht-sentence">
        {SENTENCE.map((t, k) => (
          <b key={t} className={`py${k === 1 ? ' tap' : ''}`}>
            {t}
            {k === 1 && (
              <span className="ht-say">
                <Icon name="speaker-high-fill" />
              </span>
            )}
          </b>
        ))}
      </span>
      {SCENES.map((s, k) => (
        <Opt key={k} x={COLS3[k]} y={128} w={80} h={60} hit={k === 1} className="ht-scene">
          {s.map((e) => (
            <Pic key={e} e={e} />
          ))}
        </Opt>
      ))}
      <Ripple at={[120, 34]} tap={1} />
      <Ripple at={[150, 130]} tap={2} />
      <Hand at={[150, 132]} first={[120, 38]} />
    </>
  )
}

function Memory() {
  return (
    <>
      {Array.from({ length: 8 }, (_, k) => {
        const x = 48 + (k % 4) * 68
        const y = 48 + Math.floor(k / 4) * 86
        const face = k === 0 ? <b className="py">a</b> : k === 6 ? <Pic e="👧" /> : null
        return (
          <span key={k} className={`ht-mem${k === 0 ? ' f1' : k === 6 ? ' f2' : ''}`} style={{ left: x - 29, top: y - 38 }}>
            <span className="ht-mem-in">
              <span className="ht-mem-back">
                <Pic e="🚇" />
              </span>
              {face && (
                <span className="ht-mem-front">
                  {face}
                  <Ok />
                </span>
              )}
            </span>
          </span>
        )
      })}
      <Ripple at={[48, 50]} tap={1} />
      <Ripple at={[184, 136]} tap={2} />
      <Hand at={[184, 138]} first={[48, 52]} />
    </>
  )
}

function Train() {
  return (
    <>
      <span className="ht-rails" />
      <Pic e="🚂" className="ht-loco" />
      <span className="ht-wagon on" style={css({ left: 74, top: 26, '--cc': '#ff6b6b' })}>
        <b className="py">b</b>
      </span>
      <span className="ht-wagon slot" style={{ left: 136, top: 26 }}>
        <b className="py">?</b>
      </span>
      <span className="ht-wagon slot" style={{ left: 198, top: 26 }}>
        <b className="py">?</b>
      </span>
      <span className="ht-wagon pick w1" style={css({ left: 164, top: 112, '--cc': '#ffa94d' })}>
        <b className="py">p</b>
      </span>
      <span className="ht-wagon pick w2" style={css({ left: 94, top: 112, '--cc': '#69db7c' })}>
        <b className="py">m</b>
      </span>
      <Ripple at={[191, 134]} tap={1} />
      <Ripple at={[121, 134]} tap={2} />
      <Hand at={[121, 136]} first={[191, 136]} />
    </>
  )
}

/** Trace: the letter a on a four-line grid, 54 px per line gap. */
const U = 54
const X0 = 150 - U / 2
const Y0 = 9
const toPx = (d: string) => {
  let k = 0
  return d.replace(/-?\d*\.?\d+/g, (m) => String(Math.round(((k++ % 2 ? Y0 : X0) + Number(m) * U) * 10) / 10))
}
const STROKES = GLYPHS.a.strokes.map(toPx)
const START = STROKES[0].match(/^M([\d.]+) ([\d.]+)/)!.slice(1).map(Number)

function Trace() {
  return (
    <>
      <svg className="ht-pad" viewBox="0 0 300 180">
        {[0, 1, 2, 3].map((y) => (
          <line key={y} className={y === 2 ? 'gl base' : 'gl'} x1="0" x2="300" y1={Y0 + y * U} y2={Y0 + y * U} />
        ))}
        {STROKES.map((d, k) => (
          <path key={k} d={d} className="guide" />
        ))}
        {STROKES.map((d, k) => (
          <path key={k} d={d} className={`ink i${k + 1}`} pathLength={1} />
        ))}
        <circle className="start" cx={START[0]} cy={START[1]} r="9" />
      </svg>
      <Pic e="✨" className="ht-spark" style={{ left: 196, top: 52 }} />
      {STROKES.map((d, k) => (
        <span key={k} className={`ht-pen p${k + 1}`} style={{ offsetPath: `path('${d}')` }}>
          <Pic e="👆" />
        </span>
      ))}
    </>
  )
}

const DEMOS: Record<GameId, () => ReactNode> = {
  balloon: Balloon,
  fish: Fish,
  mole: Mole,
  tone: Tone,
  blend: Blend,
  picture: Picture,
  read: Read,
  sort: Sort,
  split: Split,
  grid: Grid,
  story: Story,
  memory: Memory,
  train: Train,
  trace: Trace,
}

/** Two-tap demos run on a longer loop. */
const TWO: GameId[] = ['story', 'memory', 'train', 'trace']

export function Demo({ id }: { id: GameId }) {
  const Body = DEMOS[id]
  return (
    <div className={`ht-stage hts-${id}${TWO.includes(id) ? ' two' : ''}`} aria-hidden="true">
      <Body />
    </div>
  )
}
