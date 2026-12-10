/**
 * Speech playback.
 *
 * Markup (see speech.ts): `[b]` letter sound · `{ba1}` syllable recording ·
 * `{w:ping2_guo3}` word · anything else is narration, played from clips made by
 * `npm run voice`. A sentence without a clip falls back to the device's Chinese
 * voice (the game never depends on it: everything spoken is also shown on screen).
 *
 * Recordings carry ~0.3 s of silence on each side, which we trim so blending
 * (b — ā — bā) sounds connected; the trim keeps the quiet hiss of f, h, s, x
 * and of aspiration. The 'ong' sound is taken from hong1 with the aspirated h
 * cut off at the voicing onset. Clips in audio/s-edit are fixed copies: o1–o4
 * slid into u and sounded like "ou" (scripts/remake-o.py); 76 had the wrong
 * puff of air (chi1 sounded like zhi1, te4 like de4, jiu4 like qiu4) and got
 * the consonant of another tone by the same speaker (scripts/fix-aspiration.py).
 * Narration clips come pre-trimmed.
 *
 * iPad/iPhone Safari can silently lose audio mid-game (screen lock, another app,
 * the microphone); "context & unlocking" below brings it back on the next tap.
 */
import { LETTER_MAP } from '../data/letters'
import voiceManifest from '../data/voiceManifest.json'
import { SYLLABLE_SET, WORD_AUDIO_SET } from './items'
import { baseOf, makeId, toneOf, type Tone } from './pinyin'
import { isNarratedWord, splitMarkup, voiceKey } from './speech'

const BASE = import.meta.env.BASE_URL
// A new folder rather than overwriting, so players don't keep the cached originals.
const EDITED: ReadonlySet<string> = new Set(
  `o1 o2 o3 o4
   pa1 pa2 pai1 pang1 pang3 pao1 pen2 peng1 peng4 piao1 pin1 ping1 pou2
   ta2 te4 ti4 tian2 tiao1 tiao4 tie2 tie3 tong1 tuan3 tun4
   ka1 ka3 kai1 kai2 kan1 kang1 kang4 kao1 kong1 kou2 kou4 kua4 kuai2 kuang1 kuang4 kuo4
   qia1 qiang2 qiang3 qiao2 qiao3 qin1 qiong2 qiong3 qu3 quan1 quan2 quan3 que1 qun1
   chai3 che3 che4 chi1 chi4 chong1 chong3 chou1 chuan2 chun3
   can1 cao2 ceng1 ceng2 ceng3 ceng4 cui2 cun3
   gao3 jiong1 jiu4 zhan4`.split(/\s+/),
)
export const syllableUrl = (id: string) => `${BASE}audio/${EDITED.has(id) ? 's-edit' : 's'}/${id}.mp3`
export const wordUrl = (id: string) => `${BASE}audio/w/${id}.mp3`
export const narrationUrl = (key: string) => `${BASE}audio/v/${key}.mp3`
export const narratedWordUrl = (id: string) => `${BASE}audio/vw/${id}.mp3`

const NARRATION: ReadonlySet<string> = new Set(voiceManifest.v)
const NARRATED_WORDS: ReadonlySet<string> = new Set(voiceManifest.w)

interface Clip {
  buf: AudioBuffer
  start: number
  end: number
  fadeIn: number
}

interface ClipSeg {
  t: 'clip'
  url: string
  onset?: boolean
  /** Play as is (narration clips are trimmed when generated). */
  whole?: boolean
  gain?: number
  /** Fraction of the clip to keep (used for neutral-tone stand-ins). */
  keep?: number
  gap: number
}
interface TextSeg {
  t: 'tts'
  text: string
  gap: number
}
type Seg = ClipSeg | TextSeg

const prefs = { tts: true, rate: 0.85, volume: 1 }

export function setVoicePrefs(p: Partial<typeof prefs>) {
  Object.assign(prefs, p)
}

// ── context & unlocking ────────────────────────────────────────────────────
//
// iPad/iPhone Safari can lose sound mid-game without any error: after the
// screen locks, another app takes the speaker or the microphone was used, the
// AudioContext is left 'interrupted', or it says 'running' while its clock
// stands still and everything "plays" in silence. So we keep an eye on that
// clock. The next tap wakes a stalled context (suspend → resume) and, if it
// still won't run, swaps in a new one. Decoded clips work in any context.

type AudioCtor = typeof AudioContext

let ctx: AudioContext | null = null
let master: GainNode | null = null

function audioCtor(): AudioCtor | undefined {
  if (typeof window === 'undefined') return undefined
  const w = window as unknown as { AudioContext?: AudioCtor; webkitAudioContext?: AudioCtor }
  return w.AudioContext ?? w.webkitAudioContext
}

/**
 * iOS 16.4+: play as media, so the audio session doesn't change under us (and isn't muted by
 * the silent switch); while the microphone records, iOS has to choose ('auto').
 */
function setAudioSession(type: 'auto' | 'playback') {
  const s = (navigator as unknown as { audioSession?: { type: string } }).audioSession
  if (!s || s.type === type) return
  try {
    s.type = type
  } catch {
    // not supported
  }
}

export function audioContext(): AudioContext | null {
  if (ctx && ctx.state !== 'closed') return ctx
  const AC = audioCtor()
  if (!AC) return null
  setAudioSession(mic ? 'auto' : 'playback')
  const c = new AC()
  c.addEventListener('statechange', () => {
    if (c === ctx) seen = null
  })
  ctx = c
  master = null
  return c
}

function voiceOut(): AudioNode | null {
  const c = audioContext()
  if (!c) return null
  if (!master) {
    master = c.createGain()
    master.connect(c.destination)
  }
  return master
}

/** The context clock when last checked; a clock that stood still while 'running' is `stalled`. */
let seen: { wall: number; t: number } | null = null
let stalled = false
/** We were hidden (screen locked, another app): wake the context on the next tap to be safe. */
let suspect = false
/** A wake-up was tried and the clock hasn't been seen moving since. */
let woke = false
/** Replace the context on the next tap (waking didn't help, or the microphone was used). */
let renew = false
/** The recorder has the microphone: leave the audio session alone. */
let mic = false
let fixing: Promise<void> | null = null
let lastFix = -Infinity
let ttsPrimed = false

/** Waits for `p` (settled either way) but no longer than `ms`: WebKit sometimes never settles them. */
const within = (p: Promise<unknown> | undefined, ms: number): Promise<void> =>
  new Promise((resolve) => {
    const timer = setTimeout(resolve, ms)
    void Promise.resolve(p)
      .catch(() => {})
      .then(() => {
        clearTimeout(timer)
        resolve()
      })
  })

function check(c: AudioContext) {
  const wall = performance.now()
  // A wake-up in progress: judge the clock only once it's done.
  if (c.state !== 'running' || document.hidden || fixing) {
    seen = null
    return
  }
  if (!seen) {
    seen = { wall, t: c.currentTime }
    return
  }
  if (wall - seen.wall < 300) return
  // A working clock keeps pace with the wall clock; a stalled one doesn't move at all.
  const moving = c.currentTime - seen.t > ((wall - seen.wall) / 1000) * 0.5
  seen = { wall, t: c.currentTime }
  stalled = !moving
  if (moving) suspect = woke = false
  else if (woke) renew = true
}

/** Suspend, then resume: wakes iOS contexts left 'running' with a stalled clock. */
function wake(c: AudioContext): Promise<void> {
  if (fixing) return fixing
  const now = performance.now()
  if (now - lastFix < 2000) return Promise.resolve()
  lastFix = now
  woke = true
  stalled = suspect = false
  fixing = (async () => {
    await within(c.suspend(), 1000)
    await within(c.resume(), 1500)
    seen = null
  })().finally(() => {
    fixing = null
  })
  return fixing
}

function resume(c: AudioContext): Promise<void> {
  suspect = false
  return within(c.resume(), 1500).then(() => {
    // Still not running (iOS: "interrupted"): start over with a new context on the next tap.
    if (c === ctx && c.state !== 'running' && !document.hidden && !mic) renew = true
  })
}

/** A silent sound started inside a tap unlocks playback on iOS. */
function prime(c: AudioContext) {
  try {
    const src = c.createBufferSource()
    src.buffer = c.createBuffer(1, 1, 22050)
    src.connect(c.destination)
    src.start()
  } catch {
    // closed meanwhile
  }
}

/** Swap in a new context; only inside a tap, where it may start right away. Speech carries on in it. */
function replaceContext() {
  renew = stalled = suspect = woke = false
  seen = null
  const old = ctx
  ctx = null
  master = null
  try {
    void old?.close().catch(() => {})
  } catch {
    // never mind
  }
  const c = audioContext()
  if (!c) return
  void resume(c)
  prime(c)
}

function onTap(e: Event) {
  if (mic) return
  const c = audioContext()
  if (!c) return
  check(c)
  // Audio may only start when a touch ends (or on a click or key), not when it begins.
  if (e.type === 'pointerdown' && (e as PointerEvent).pointerType !== 'mouse') return
  if (renew) replaceContext()
  else if (c.state !== 'running') {
    void resume(c)
    prime(c)
  } else if (stalled || suspect) void wake(c)
  if (ttsPrimed || !('speechSynthesis' in window)) return
  ttsPrimed = true
  const u = new SpeechSynthesisUtterance(' ')
  u.volume = 0
  speechSynthesis.speak(u)
  pickVoice()
}

/** Browsers only start audio inside a user gesture, and iOS may lose it later; call once at startup. */
export function installAudioUnlock() {
  for (const ev of ['pointerdown', 'touchend', 'click', 'keydown']) {
    window.addEventListener(ev, onTap, { capture: true, passive: true })
  }
  const away = () => {
    suspect = true
    seen = null
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) away()
    else seen = null
  })
  window.addEventListener('pagehide', away)
  window.addEventListener('pageshow', (e) => {
    seen = null
    if ((e as PageTransitionEvent).persisted) suspect = true
  })
  setInterval(() => {
    if (ctx && !mic) check(ctx)
  }, 1000)
}

/** The recorder is about to open the microphone. */
export function micStarting() {
  mic = true
  setAudioSession('auto')
}

/** The microphone is released: playback again, on a fresh context from the next tap (iOS keeps it quiet otherwise). */
export function micStopped() {
  if (!mic) return
  mic = false
  setAudioSession('playback')
  renew = true
}

/** Before speech: get the context running. Away from a tap iOS may refuse; the next tap retries. */
function ready(): Promise<void> {
  const c = audioContext()
  if (!c || mic) return Promise.resolve()
  if (fixing) return within(fixing, 2500)
  if (c.state !== 'running') return within(c.resume(), 1500)
  check(c)
  return stalled ? within(wake(c), 2500) : Promise.resolve()
}

// ── loading & trimming ─────────────────────────────────────────────────────

/** Decoded clips by key, least recently used first. Kept to ~40 MB: iPads give a tab little memory. */
const clips = new Map<string, { p: Promise<Clip | null>; bytes: number }>()
const CACHE_BYTES = 40e6
let cachedBytes = 0

async function decode(url: string): Promise<AudioBuffer | null> {
  if (!audioContext()) return null
  // A download or decode that stalls would otherwise hold up this clip for good.
  const abort = new AbortController()
  const timer = setTimeout(() => abort.abort(), 15000)
  try {
    const res = await fetch(url, { signal: abort.signal })
    if (!res.ok) return null
    const data = await res.arrayBuffer()
    const c = audioContext()
    if (!c) return null
    // Callback form for older Safari.
    return await new Promise<AudioBuffer>((resolve, reject) => {
      abort.signal.addEventListener('abort', reject)
      const p = c.decodeAudioData(data, resolve, reject)
      if (p && typeof p.catch === 'function') p.catch(reject)
    })
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Quiet hiss (f, h, s, x, the puff after p/t/k/q/c/ch) can stay under the loudness threshold
 * yet be the consonant itself. Walk back from the first loud frame `a` while the high-frequency
 * energy `hf` stays above 4× the floor of the leading silence (two quiet frames in a row end it).
 */
function hissStart(hf: Float32Array, a: number): number {
  if (a < 6) return a
  const lead = Array.from(hf.subarray(3, a)).sort((p, q) => p - q)
  const lim = 4 * lead[Math.floor(0.2 * lead.length)]
  let start = a
  for (let i = a - 1, quiet = 0; i >= 0 && a - i <= 30; i--) {
    if (hf[i] > lim) {
      start = i
      quiet = 0
    } else if (++quiet >= 2) break
  }
  return start
}

/** Find speech bounds (and, for `onset`, where voicing starts) in 10 ms frames. */
export function speechBounds(data: Float32Array, rate: number, onset: boolean): { start: number; end: number } {
  const frame = Math.max(1, Math.round(rate * 0.01))
  const n = Math.floor(data.length / frame)
  if (n < 3) return { start: 0, end: data.length / rate }
  const rms = new Float32Array(n)
  const zcr = new Float32Array(n)
  const hf = new Float32Array(n)
  let peak = 0
  for (let f = 0; f < n; f++) {
    const o = f * frame
    let sum = 0
    let diff = 0
    let cross = 0
    let prev = data[o] >= 0
    for (let i = 0; i < frame; i++) {
      const v = data[o + i]
      sum += v * v
      const d = o + i > 0 ? v - data[o + i - 1] : 0
      diff += d * d
      const pos = v >= 0
      if (pos !== prev) cross++
      prev = pos
    }
    rms[f] = Math.sqrt(sum / frame)
    hf[f] = Math.sqrt(diff / frame)
    zcr[f] = cross / frame
    if (rms[f] > peak) peak = rms[f]
  }
  const thr = Math.max(peak * 0.04, 0.002)
  let a = 0
  while (a < n - 1 && rms[a] < thr) a++
  let b = n - 1
  while (b > a && rms[b] < thr) b--
  if (onset) {
    let v = a
    while (v < b && !(zcr[v] < 0.05 && rms[v] > peak * 0.25)) v++
    if (v < b) a = v
  } else {
    a = Math.max(0, hissStart(hf, a) - 2)
  }
  return { start: (a * frame) / rate, end: Math.min(data.length, (b + 5) * frame) / rate }
}

function loadClip(url: string, onset = false, whole = false): Promise<Clip | null> {
  const key = onset ? `${url}#onset` : url
  const hit = clips.get(key)
  if (hit) {
    clips.delete(key)
    clips.set(key, hit)
    return hit.p
  }
  const p = decode(url).then((buf) => {
    if (!buf) return null
    if (whole) return { buf, start: 0, end: buf.duration, fadeIn: 0.004 }
    const { start, end } = speechBounds(buf.getChannelData(0), buf.sampleRate, onset)
    return { buf, start, end, fadeIn: onset ? 0.015 : 0.004 }
  })
  const entry = { p, bytes: 0 }
  clips.set(key, entry)
  void p.then((r) => {
    if (clips.get(key) !== entry) return
    if (!r) {
      clips.delete(key)
      return
    }
    entry.bytes = r.buf.length * r.buf.numberOfChannels * 4
    cachedBytes += entry.bytes
    for (const [k, e] of clips) {
      if (cachedBytes <= CACHE_BYTES) break
      if (k === key || !e.bytes) continue
      clips.delete(k)
      cachedBytes -= e.bytes
    }
  })
  return p
}

// ── markup ─────────────────────────────────────────────────────────────────

/** Neutral-tone syllables often have no recording: borrow a short, quiet tone. */
function neutralStandIn(id: string, prevTone: Tone | null): ClipSeg | null {
  const base = baseOf(id)
  for (const t of prevTone === 3 ? [1, 2, 4] : [4, 1, 2]) {
    const alt = makeId(base, t as Tone)
    if (SYLLABLE_SET.has(alt)) return { t: 'clip', url: syllableUrl(alt), gain: 0.6, keep: 0.7, gap: 0 }
  }
  return null
}

function syllableSeg(id: string, prevTone: Tone | null): ClipSeg | null {
  if (SYLLABLE_SET.has(id)) return { t: 'clip', url: syllableUrl(id), gap: 0 }
  if (toneOf(id) === 5) return neutralStandIn(id, prevTone)
  return null
}

function wordSegs(wordId: string): ClipSeg[] {
  if (isNarratedWord(wordId) && NARRATED_WORDS.has(wordId)) return [{ t: 'clip', url: narratedWordUrl(wordId), whole: true, gap: 0 }]
  if (WORD_AUDIO_SET.has(wordId)) return [{ t: 'clip', url: wordUrl(wordId), gap: 0 }]
  const ids = wordId.split('_')
  const out: ClipSeg[] = []
  let prev: Tone | null = null
  ids.forEach((id, i) => {
    let use = id
    // 3rd-tone sandhi: nǐ hǎo is said ní hǎo.
    const next = ids[i + 1]
    if (toneOf(id) === 3 && next && toneOf(next) === 3) {
      const alt = makeId(baseOf(id), 2)
      if (SYLLABLE_SET.has(alt)) use = alt
    }
    const seg = syllableSeg(use, prev)
    if (seg) out.push({ ...seg, gap: 0.02 })
    prev = toneOf(id)
  })
  return out
}

/** Narration sentences with no clip, collected in dev and e2e runs. */
function noteMissing(text: string) {
  if (!import.meta.env.DEV && !window.__E2E__) return
  const list = (window.__voiceMissing ??= [])
  if (list.includes(text)) return
  list.push(text)
  console.warn(`[voice] no narration clip for: ${text} (run npm run voice)`)
}

export function parseSpeech(markup: string): Seg[] {
  const segs: Seg[] = []
  for (const p of splitMarkup(markup)) {
    if (p.t === 'text') {
      if (!prefs.tts) continue
      const key = voiceKey(p.text)
      if (NARRATION.has(key)) segs.push({ t: 'clip', url: narrationUrl(key), whole: true, gap: 0.18 })
      else {
        noteMissing(p.text)
        segs.push({ t: 'tts', text: p.text, gap: 0.08 })
      }
    } else if (p.t === 'letter') {
      const l = LETTER_MAP[p.id]
      if (l && SYLLABLE_SET.has(l.sound)) segs.push({ t: 'clip', url: syllableUrl(l.sound), onset: l.trim, gap: 0.3 })
    } else if (p.t === 'word') {
      const ws = wordSegs(p.id)
      if (ws.length) {
        ws[ws.length - 1].gap = 0.3
        segs.push(...ws)
      }
    } else {
      const seg = syllableSeg(p.id, null)
      if (seg) segs.push({ ...seg, gap: 0.25 })
    }
  }
  return segs
}

// ── speech synthesis (instructions only) ───────────────────────────────────

let voice: SpeechSynthesisVoice | null = null

function pickVoice() {
  if (!('speechSynthesis' in window)) return
  const vs = speechSynthesis.getVoices().filter((v) => /^(zh|cmn)/i.test(v.lang) && !/HK|TW|yue/i.test(v.lang))
  const score = (v: SpeechSynthesisVoice) =>
    (/CN|Hans/i.test(v.lang) ? 4 : 0) +
    (/Xiaoxiao|Tingting|Ting-Ting|Yaoyao|Huihui|Lili|Meijia|普通话|Mandarin/i.test(v.name) ? 2 : 0) +
    (v.localService ? 1 : 0)
  voice = vs.sort((a, b) => score(b) - score(a))[0] ?? null
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  pickVoice()
  speechSynthesis.addEventListener?.('voiceschanged', pickVoice)
}

export function hasChineseVoice(): boolean {
  return !!voice
}

let lastCancel = 0

function speakText(text: string, my: number): Promise<void> {
  if (!prefs.tts || !('speechSynthesis' in window)) return Promise.resolve()
  return new Promise((resolve) => {
    let done = false
    const finish = () => {
      if (done) return
      done = true
      clearTimeout(timer)
      resolve()
    }
    const timer = setTimeout(finish, 1500 + (text.length * 380) / prefs.rate)
    const go = () => {
      if (my !== token) return finish()
      const u = new SpeechSynthesisUtterance(text)
      u.lang = 'zh-CN'
      if (voice) u.voice = voice
      u.rate = prefs.rate
      u.pitch = 1.08
      u.volume = prefs.volume
      u.onend = finish
      u.onerror = finish
      speechSynthesis.speak(u)
    }
    // Chrome drops utterances queued right after cancel().
    const wait = 60 - (Date.now() - lastCancel)
    if (wait > 0) setTimeout(go, wait)
    else go()
  })
}

// ── playback ───────────────────────────────────────────────────────────────

let token = 0
let active: AudioBufferSourceNode[] = []
const listeners = new Set<(speaking: boolean) => void>()
let speaking = false

function setSpeaking(v: boolean) {
  if (v === speaking) return
  speaking = v
  listeners.forEach((f) => f(v))
}

export function onSpeaking(f: (speaking: boolean) => void): () => void {
  listeners.add(f)
  return () => listeners.delete(f)
}

export const isSpeaking = () => speaking

export function stopSpeech() {
  token++
  for (const s of active) {
    try {
      s.stop()
    } catch {
      // already stopped
    }
  }
  active = []
  if ('speechSynthesis' in window && (speechSynthesis.speaking || speechSynthesis.pending)) {
    speechSynthesis.cancel()
    lastCancel = Date.now()
  }
  setSpeaking(false)
}

const sleep = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000))

function playClip(clip: Clip, seg: ClipSeg): Promise<void> {
  const c = audioContext()
  const out = voiceOut()
  const dur = Math.max(0.05, (clip.end - clip.start) * (seg.keep ?? 1))
  // Nothing can be heard now, and queued sounds would all burst out once it runs again: just keep the pace.
  if (!c || !out || c.state !== 'running') return sleep(dur)
  return new Promise((resolve) => {
    const src = c.createBufferSource()
    src.buffer = clip.buf
    const g = c.createGain()
    const vol = (seg.gain ?? 1) * prefs.volume
    const t0 = c.currentTime + 0.02
    g.gain.setValueAtTime(0, t0)
    g.gain.linearRampToValueAtTime(vol, t0 + clip.fadeIn)
    g.gain.setValueAtTime(vol, t0 + Math.max(clip.fadeIn, dur - 0.03))
    g.gain.linearRampToValueAtTime(0, t0 + dur)
    src.connect(g)
    g.connect(out)
    active.push(src)
    let done = false
    const finish = () => {
      if (done) return
      done = true
      clearTimeout(timer)
      active = active.filter((x) => x !== src)
      resolve()
    }
    src.onended = finish
    let last = c.currentTime
    const watch = (s: number) =>
      setTimeout(() => {
        const now = c.currentTime
        // Started late but playing: let it finish.
        if (c.state === 'running' && now - last > 0.1 && now < t0 + dur) {
          last = now
          timer = watch(t0 + dur - now + 0.25)
          return
        }
        // The clock stood still: don't let it play later, over other sounds.
        try {
          src.stop()
        } catch {
          // not started
        }
        finish()
      }, s * 1000)
    let timer = watch(dur + 0.4)
    src.start(t0, clip.start, dur)
  })
}

/**
 * Speak markup, interrupting anything already playing.
 * Resolves true when finished, false when interrupted.
 */
export async function speak(markup: string): Promise<boolean> {
  stopSpeech()
  const my = token
  const segs = parseSpeech(markup)
  if (!segs.length) return true
  setSpeaking(true)
  const loads = segs.map((s) => (s.t === 'clip' ? loadClip(s.url, s.onset, s.whole) : null))
  if (loads.some(Boolean)) await ready()
  if (my !== token) return false
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i]
    if (s.t === 'clip') {
      const clip = await loads[i]
      // A tap may be waking the audio right now.
      if (fixing) await within(fixing, 2500)
      if (my !== token) return false
      if (clip) await playClip(clip, s)
    } else {
      await speakText(s.text, my)
    }
    if (my !== token) return false
    if (i < segs.length - 1 && s.gap) await sleep(s.gap)
    if (my !== token) return false
  }
  setSpeaking(false)
  return true
}

/** Warm the cache for upcoming speech (e.g. the next question). */
export function preload(markup: string) {
  if (!audioContext()) return
  for (const s of parseSpeech(markup)) if (s.t === 'clip') void loadClip(s.url, s.onset, s.whole)
}
