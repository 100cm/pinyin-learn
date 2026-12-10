/**
 * Gentle generative background music (pentatonic, music-box timbre).
 * Plays only on relaxed screens (map, pet home, shop) and ducks under speech.
 */
import { audioContext, onSpeaking } from './audio'

const SCALE = [0, 2, 4, 7, 9] // major pentatonic
const ROOT = 60 // C4
const BPM = 92
const STEP = 60 / BPM / 2 // eighth notes

let enabled = true
let wanted = false
let volume = 0.35
let out: GainNode | null = null
let timer: ReturnType<typeof setInterval> | null = null
let nextTime = 0
let step = 0
let motif: number[] = []
let ducked = false

const midi = (m: number) => 440 * Math.pow(2, (m - 69) / 12)
const note = (degree: number, octave = 0) => {
  const o = Math.floor(degree / 5)
  return ROOT + 12 * (o + octave) + SCALE[((degree % 5) + 5) % 5]
}

function newMotif() {
  let d = 5 + Math.floor(Math.random() * 3)
  motif = Array.from({ length: 8 }, (_, i) => {
    if (i % 4 === 3 && Math.random() < 0.5) return -1
    d += [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)]
    d = Math.max(2, Math.min(10, d))
    return d
  })
}

function level() {
  return volume * 0.09 * (ducked ? 0.25 : 1)
}

/** The music's own gain on context `c`; iOS may have handed us a new context (see audio.ts). */
function busFor(c: AudioContext): GainNode {
  if (out?.context !== c) {
    out = c.createGain()
    out.gain.value = 0.0001
    out.connect(c.destination)
    nextTime = 0
  }
  return out
}

function play(o: GainNode, freq: number, t: number, dur: number, gain: number, type: OscillatorType) {
  const c = o.context
  const osc = c.createOscillator()
  const g = c.createGain()
  osc.type = type
  osc.frequency.value = freq
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(gain, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  osc.connect(g)
  g.connect(o)
  osc.start(t)
  osc.stop(t + dur + 0.05)
}

function schedule() {
  const c = audioContext()
  if (!c || !out || c.state !== 'running') return
  const moved = out.context !== c
  const o = busFor(c)
  if (moved) o.gain.setTargetAtTime(level() || 0.0001, c.currentTime, 0.3)
  if (nextTime < c.currentTime) nextTime = c.currentTime + 0.05
  while (nextTime < c.currentTime + 0.4) {
    const bar = Math.floor(step / 8)
    const i = step % 8
    if (i === 0 && bar % 4 === 0) newMotif()
    const shift = [0, 0, 2, -1][bar % 4]
    const m = motif[i]
    if (m >= 0) play(o, midi(note(m + shift)), nextTime, STEP * 1.8, 0.5, 'sine')
    if (i === 0 || i === 4) {
      const bass = [0, 0, 3, 2][bar % 4]
      play(o, midi(note(bass, -1)), nextTime, STEP * 3.5, 0.35, 'triangle')
    }
    nextTime += STEP
    step++
  }
}

function start() {
  const c = audioContext()
  if (!c || timer) return
  const o = busFor(c)
  o.gain.setValueAtTime(0.0001, c.currentTime)
  o.gain.exponentialRampToValueAtTime(level() || 0.0001, c.currentTime + 1.5)
  step = 0
  nextTime = 0
  timer = setInterval(schedule, 120)
}

/** Glide the music's gain to `v`, on whichever context it lives in. */
function glide(v: number, tau: number, cancel = false) {
  if (!out) return
  const t = out.context.currentTime
  if (cancel) out.gain.cancelScheduledValues(t)
  out.gain.setTargetAtTime(v, t, tau)
}

function stopMusic() {
  if (timer) clearInterval(timer)
  timer = null
  glide(0.0001, 0.2, true)
}

function sync() {
  if (enabled && wanted && volume > 0) start()
  else stopMusic()
}

onSpeaking((s) => {
  ducked = s
  if (timer) glide(level() || 0.0001, 0.15)
})

/** Whether the current screen wants background music. */
export function setMusicWanted(v: boolean) {
  wanted = v
  sync()
}

export function setMusicPrefs(p: { enabled?: boolean; volume?: number }) {
  if (p.enabled !== undefined) enabled = p.enabled
  if (p.volume !== undefined) volume = p.volume
  if (timer) glide(level() || 0.0001, 0.2)
  sync()
}

if (typeof window !== 'undefined') {
  // Audio only runs after a gesture; retry once the context is unlocked.
  window.addEventListener(
    'pointerdown',
    () => {
      if (enabled && wanted && !timer) setTimeout(sync, 50)
    },
    { capture: true, passive: true },
  )
  // Played as media on iOS (see audio.ts), it could otherwise go on behind the lock screen.
  document.addEventListener('visibilitychange', () => (document.hidden ? stopMusic() : sync()))
}
