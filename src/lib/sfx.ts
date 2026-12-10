/** Little synthesized sound effects (no audio files needed). */
import { audioContext } from './audio'

export type SfxName =
  | 'tap'
  | 'right'
  | 'wrong'
  | 'coin'
  | 'star'
  | 'pop'
  | 'win'
  | 'unlock'
  | 'eat'
  | 'whoosh'
  | 'flip'
  | 'levelup'
  | 'splash'
  | 'bonk'
  // gentle UI sounds (see installClickSounds)
  | 'tick'
  | 'nav'
  | 'open'
  | 'close'
  | 'toggle'
  | 'back'
  | 'select'

/** Sounds the click handler may play; `none` silences an element (data-sfx="none"). */
export const UI_SFX: readonly SfxName[] = ['tap', 'tick', 'nav', 'open', 'close', 'toggle', 'back', 'select']

let enabled = true
let volume = 0.5

export function setSfxPrefs(p: { enabled?: boolean; volume?: number }) {
  if (p.enabled !== undefined) enabled = p.enabled
  if (p.volume !== undefined) volume = p.volume
}

let out: GainNode | null = null

function bus(): { c: AudioContext; o: GainNode } | null {
  const c = audioContext()
  if (!c || c.state !== 'running') return null
  // iOS may have handed us a new context (see audio.ts).
  if (out?.context !== c) {
    out = c.createGain()
    out.connect(c.destination)
  }
  out.gain.value = volume
  return { c, o: out }
}

function tone(
  freq: number,
  at: number,
  dur: number,
  opts: { type?: OscillatorType; gain?: number; to?: number; attack?: number } = {},
) {
  const b = bus()
  if (!b) return
  const { c, o } = b
  const t = c.currentTime + at
  const osc = c.createOscillator()
  const g = c.createGain()
  osc.type = opts.type ?? 'sine'
  osc.frequency.setValueAtTime(freq, t)
  if (opts.to) osc.frequency.exponentialRampToValueAtTime(opts.to, t + dur)
  const peak = opts.gain ?? 0.3
  const attack = opts.attack ?? 0.008
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(peak, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  osc.connect(g)
  g.connect(o)
  osc.start(t)
  osc.stop(t + dur + 0.02)
}

function noise(at: number, dur: number, opts: { gain?: number; freq?: number; q?: number; type?: BiquadFilterType } = {}) {
  const b = bus()
  if (!b) return
  const { c, o } = b
  const t = c.currentTime + at
  const len = Math.ceil(c.sampleRate * dur)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
  const src = c.createBufferSource()
  src.buffer = buf
  const f = c.createBiquadFilter()
  f.type = opts.type ?? 'bandpass'
  f.frequency.value = opts.freq ?? 2000
  f.Q.value = opts.q ?? 1
  const g = c.createGain()
  g.gain.setValueAtTime(opts.gain ?? 0.3, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  src.connect(f)
  f.connect(g)
  g.connect(o)
  src.start(t)
}

/** ±60 cents so repeated taps don't sound like a machine gun. */
const vary = (f: number) => f * 2 ** ((Math.random() - 0.5) * 0.1)

const C5 = 523.25
const E5 = 659.25
const G5 = 783.99
const C6 = 1046.5
const E6 = 1318.5
const G6 = 1568

// A "weak" sound (generic click, modal opening) waits one tick and is dropped
// when a real sound happens in the same moment: tapping "buy" plays the coin,
// not a click plus a coin.
let pending: { name: SfxName; timer: number } | null = null
let lastStrong = -1

/** Plays a sound. `weak` sounds give way to any other sound fired right around them. */
export function sfx(name: SfxName, opts: { weak?: boolean } = {}) {
  if (!enabled) return
  const now = performance.now()
  if (opts.weak) {
    if (now - lastStrong < 40) return
    if (pending) clearTimeout(pending.timer)
    pending = {
      name,
      timer: window.setTimeout(() => {
        pending = null
        play(name)
      }, 0),
    }
    return
  }
  lastStrong = now
  if (pending) {
    clearTimeout(pending.timer)
    pending = null
  }
  play(name)
}

function play(name: SfxName) {
  switch (name) {
    case 'tap':
      // a soft bubble "bloop"
      tone(vary(520), 0, 0.07, { type: 'sine', gain: 0.2, to: vary(900) })
      tone(vary(1800), 0, 0.03, { type: 'triangle', gain: 0.03 })
      break
    case 'tick':
      tone(vary(1500), 0, 0.035, { type: 'triangle', gain: 0.1 })
      noise(0, 0.02, { freq: 4500, q: 1.2, gain: 0.06 })
      break
    case 'nav':
      tone(vary(620), 0, 0.08, { type: 'sine', gain: 0.16, to: vary(980) })
      tone(vary(1320), 0.07, 0.1, { type: 'sine', gain: 0.07 })
      break
    case 'select':
      tone(vary(660), 0, 0.12, { type: 'sine', gain: 0.15, to: vary(990) })
      tone(vary(990), 0.05, 0.14, { type: 'triangle', gain: 0.07, to: vary(1480) })
      break
    case 'back':
      tone(vary(900), 0, 0.09, { type: 'sine', gain: 0.16, to: vary(500) })
      break
    case 'open':
      tone(G5, 0, 0.12, { type: 'sine', gain: 0.1 })
      tone(C6, 0.07, 0.22, { type: 'sine', gain: 0.1 })
      noise(0, 0.12, { freq: 2400, q: 0.8, gain: 0.03 })
      break
    case 'close':
      tone(C6, 0, 0.07, { type: 'sine', gain: 0.09 })
      tone(G5, 0.05, 0.14, { type: 'sine', gain: 0.09 })
      break
    case 'toggle':
      tone(vary(1200), 0, 0.03, { type: 'square', gain: 0.035 })
      tone(vary(1800), 0.035, 0.05, { type: 'sine', gain: 0.08 })
      break
    case 'flip':
      noise(0, 0.08, { freq: 3000, q: 0.7, gain: 0.15 })
      tone(600, 0, 0.08, { type: 'triangle', gain: 0.08, to: 900 })
      break
    case 'right':
      tone(E5, 0, 0.18, { type: 'triangle', gain: 0.28 })
      tone(G5, 0.09, 0.18, { type: 'triangle', gain: 0.28 })
      tone(C6, 0.18, 0.35, { type: 'triangle', gain: 0.3 })
      break
    case 'wrong':
      // Soft and low: a gentle "hmm", never a harsh buzzer.
      tone(330, 0, 0.18, { type: 'sine', gain: 0.22, to: 300 })
      tone(262, 0.16, 0.3, { type: 'sine', gain: 0.2, to: 240 })
      break
    case 'bonk':
      tone(180, 0, 0.15, { type: 'square', gain: 0.08, to: 90 })
      break
    case 'coin':
      tone(988, 0, 0.08, { type: 'square', gain: 0.08 })
      tone(1319, 0.07, 0.25, { type: 'square', gain: 0.08 })
      break
    case 'star':
      ;[C6, E6, G6, C6 * 2].forEach((f, i) => tone(f, i * 0.07, 0.3, { type: 'sine', gain: 0.18 }))
      break
    case 'pop':
      noise(0, 0.12, { freq: 1200, q: 0.8, gain: 0.5 })
      tone(500, 0, 0.08, { type: 'sine', gain: 0.2, to: 120 })
      break
    case 'splash':
      noise(0, 0.35, { freq: 900, q: 0.5, gain: 0.3, type: 'lowpass' })
      break
    case 'whoosh':
      noise(0, 0.35, { freq: 700, q: 2, gain: 0.25 })
      break
    case 'eat':
      ;[0, 0.12, 0.24].forEach((t) => noise(t, 0.07, { freq: 2500, q: 1.5, gain: 0.25 }))
      tone(400, 0.36, 0.2, { type: 'triangle', gain: 0.15, to: 700 })
      break
    case 'unlock':
      ;[G5, C6, E6].forEach((f, i) => tone(f, i * 0.1, 0.4, { type: 'triangle', gain: 0.22 }))
      break
    case 'win':
      ;[C5, E5, G5, C6, G5, C6].forEach((f, i) =>
        tone(f, i * 0.11, i === 5 ? 0.6 : 0.16, { type: 'triangle', gain: 0.25 }),
      )
      break
    case 'levelup':
      ;[C5, E5, G5, C6, E6, G6].forEach((f, i) => tone(f, i * 0.07, 0.3, { type: 'square', gain: 0.06 }))
      tone(C6 * 2, 0.45, 0.6, { type: 'sine', gain: 0.15 })
      break
  }
}
