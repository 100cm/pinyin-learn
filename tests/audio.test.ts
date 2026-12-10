import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/** An AudioContext whose clock can stand still, like iOS Safari's after the screen was locked. */
class FakeContext extends EventTarget {
  static all: FakeContext[] = []
  state: string = 'running'
  frozen = false
  /** resume() leaves it 'interrupted' (iOS) instead of running. */
  stuck = false
  private t = 0
  private wall = performance.now()
  destination = {}
  suspend = vi.fn(async () => this.set('suspended'))
  resume = vi.fn(async () => this.set(this.stuck ? 'interrupted' : 'running'))
  close = vi.fn(async () => this.set('closed'))
  constructor() {
    super()
    FakeContext.all.push(this)
  }
  get currentTime() {
    const now = performance.now()
    if (this.state === 'running' && !this.frozen) this.t += (now - this.wall) / 1000
    this.wall = now
    return this.t
  }
  set(state: string) {
    void this.currentTime
    this.state = state
    this.dispatchEvent(new Event('statechange'))
  }
  createGain() {
    return { gain: { value: 1 }, connect() {} }
  }
  createBuffer() {
    return {}
  }
  createBufferSource() {
    return { connect() {}, start() {}, stop() {} }
  }
}

let win: EventTarget
let doc: EventTarget & { hidden: boolean }
let session: { type: string }

const tap = async (type = 'touchend') => {
  win.dispatchEvent(new Event(type))
  await vi.advanceTimersByTimeAsync(10)
}

async function load() {
  const audio = await import('../src/lib/audio')
  audio.installAudioUnlock()
  const c = audio.audioContext() as unknown as FakeContext
  return { audio, c }
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance', 'Date'] })
  vi.resetModules()
  FakeContext.all = []
  win = Object.assign(new EventTarget(), { AudioContext: FakeContext })
  doc = Object.assign(new EventTarget(), { hidden: false })
  session = { type: 'auto' }
  vi.stubGlobal('window', win)
  vi.stubGlobal('document', doc)
  vi.stubGlobal('navigator', { audioSession: session })
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('audio self-healing (iOS)', () => {
  it('leaves a working context alone and plays as media', async () => {
    const { c } = await load()
    expect(session.type).toBe('playback')
    await vi.advanceTimersByTimeAsync(3000)
    await tap()
    expect(c.suspend).not.toHaveBeenCalled()
    expect(FakeContext.all).toHaveLength(1)
  })

  it('wakes a context whose clock stands still on the next tap', async () => {
    const { audio, c } = await load()
    c.frozen = true
    await vi.advanceTimersByTimeAsync(2100)
    await tap()
    expect(c.suspend).toHaveBeenCalledTimes(1)
    expect(c.resume).toHaveBeenCalledTimes(1)
    expect(c.suspend.mock.invocationCallOrder[0]).toBeLessThan(c.resume.mock.invocationCallOrder[0])
    // Still frozen after waking: the next tap starts over with a new context.
    await vi.advanceTimersByTimeAsync(2100)
    await tap()
    expect(FakeContext.all).toHaveLength(2)
    expect(c.close).toHaveBeenCalled()
    expect(audio.audioContext()).toBe(FakeContext.all[1])
    expect(FakeContext.all[1].resume).toHaveBeenCalled()
  })

  it('does not replace a context that the wake-up fixed', async () => {
    const { c } = await load()
    c.frozen = true
    await vi.advanceTimersByTimeAsync(2100)
    await tap()
    c.frozen = false
    await vi.advanceTimersByTimeAsync(5000)
    await tap()
    expect(FakeContext.all).toHaveLength(1)
    expect(c.suspend).toHaveBeenCalledTimes(1)
  })

  it('does not give up on a wake-up still in progress (the click after a touch)', async () => {
    const { c } = await load()
    c.frozen = true
    // WebKit sometimes never settles these.
    c.suspend = vi.fn(() => new Promise<void>(() => {}))
    await vi.advanceTimersByTimeAsync(2100)
    await tap()
    await vi.advanceTimersByTimeAsync(400)
    await tap('click')
    await vi.advanceTimersByTimeAsync(530)
    await tap('click')
    expect(FakeContext.all).toHaveLength(1)
    c.frozen = false
    await vi.advanceTimersByTimeAsync(3000)
    await tap()
    expect(FakeContext.all).toHaveLength(1)
    expect(c.suspend).toHaveBeenCalledTimes(1)
    expect(c.resume).toHaveBeenCalledTimes(1)
  })

  it('only acts when a touch ends, not when it starts', async () => {
    const { c } = await load()
    c.frozen = true
    await vi.advanceTimersByTimeAsync(2100)
    win.dispatchEvent(Object.assign(new Event('pointerdown'), { pointerType: 'touch' }))
    await vi.advanceTimersByTimeAsync(10)
    expect(c.suspend).not.toHaveBeenCalled()
    await tap()
    expect(c.suspend).toHaveBeenCalledTimes(1)
  })

  it('wakes the context after the page was hidden (screen lock, app switch)', async () => {
    const { c } = await load()
    doc.hidden = true
    doc.dispatchEvent(new Event('visibilitychange'))
    await vi.advanceTimersByTimeAsync(60_000)
    doc.hidden = false
    doc.dispatchEvent(new Event('visibilitychange'))
    await tap()
    expect(c.suspend).toHaveBeenCalledTimes(1)
    expect(c.resume).toHaveBeenCalledTimes(1)
  })

  it('resumes an interrupted context, and replaces it if it stays interrupted', async () => {
    const { audio, c } = await load()
    c.stuck = true
    c.set('interrupted')
    await tap()
    expect(c.resume).toHaveBeenCalledTimes(1)
    expect(FakeContext.all).toHaveLength(1)
    await tap()
    expect(FakeContext.all).toHaveLength(2)
    expect(audio.audioContext()).toBe(FakeContext.all[1])
    expect(audio.audioContext()?.state).toBe('running')
  })

  it('leaves the audio alone while recording, then starts a fresh context', async () => {
    const { audio, c } = await load()
    audio.micStarting()
    expect(session.type).toBe('auto')
    c.frozen = true
    await vi.advanceTimersByTimeAsync(3000)
    await tap()
    expect(c.suspend).not.toHaveBeenCalled()
    expect(FakeContext.all).toHaveLength(1)
    audio.micStopped()
    expect(session.type).toBe('playback')
    await tap()
    expect(FakeContext.all).toHaveLength(2)
    expect(c.close).toHaveBeenCalled()
  })
})
