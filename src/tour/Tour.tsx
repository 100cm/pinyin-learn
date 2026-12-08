import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '../components/art'
import { Speaker, useSpeakingAny } from '../components/ui'
import { isSpeaking, speak, stopSpeech } from '../lib/audio'
import { sfx } from '../lib/sfx'
import { markupText } from '../lib/text'
import { act, useMaybeProfile } from '../store/game'
import { markSeen } from '../store/logic'
import { tourFor, type Tour, type TourStep } from './content'
import { reducedMotion, screenBusy, toursOff } from './flags'
import { Mascot } from './Mascot'
import { Said } from './Said'
import { bringIntoView, crop, findAnchor, measure, moved, place, viewport, type Box, type Placement } from './spot'

/** Screens slide in and auto-scroll first. */
const SETTLE_MS = 700
/** Let the screen's own greeting finish, but not forever. */
const SPEECH_CAP_MS = 6000
/** Guess for the first scroll, before the bubble has been measured. */
const BUBBLE_GUESS = 190

const blocked = () => screenBusy() || !!document.querySelector('.howto')

/** Mounted once by App: shows the guided tour for the current screen the first time. */
export function TourLayer({ route }: { route: string }) {
  const p = useMaybeProfile()
  const tour = tourFor(route)
  if (!p || !tour || toursOff() || p.seen.includes(tour.id)) return null
  return <TourRunner key={`${p.id} ${route}`} tour={tour} />
}

function TourRunner({ tour }: { tour: Tour }) {
  const [steps, setSteps] = useState<TourStep[] | null>(null)
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [hole, setHole] = useState<Box | null>(null)
  const [ready, setReady] = useState(false)
  const [vp, setVp] = useState(viewport)
  const [size, setSize] = useState<{ w: number; h: number } | null>(null)
  const talking = useSpeakingAny()
  const textId = useId()

  const started = useRef(false)
  const reached = useRef(0)
  const total = useRef(0)
  const leavingRef = useRef(false)
  const pausedRef = useRef(false)
  const marked = useRef(false)
  const ours = useRef(0)
  const voiceSeq = useRef(0)
  const leaveTimer = useRef(0)
  const sizeRef = useRef<{ w: number; h: number } | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const posRef = useRef<HTMLDivElement>(null)
  const nextRef = useRef<HTMLButtonElement>(null)

  const mark = useCallback(() => {
    if (marked.current) return
    marked.current = true
    try {
      act((p) => markSeen(p, tour.id))
    } catch {
      // the child was signed out meanwhile
    }
  }, [tour.id])

  const close = useCallback(() => {
    if (leavingRef.current) return
    leavingRef.current = true
    stopSpeech()
    setLeaving(true)
    leaveTimer.current = window.setTimeout(mark, reducedMotion() ? 0 : 260)
  }, [mark])

  // Wait until the screen has settled and nothing else owns it, then keep the steps whose anchors are there.
  useEffect(() => {
    const t0 = Date.now()
    const timer = window.setInterval(() => {
      const waited = Date.now() - t0
      if (waited < SETTLE_MS || blocked()) return
      if (isSpeaking() && waited < SETTLE_MS + SPEECH_CAP_MS) return
      window.clearInterval(timer)
      const list = tour.steps.filter((s) => !s.at || findAnchor(s.at))
      // nothing to point at (anchors not there yet): try again on the next visit
      if (!list.some((s) => s.at) && tour.steps.some((s) => s.at)) return
      total.current = list.length
      started.current = true
      setSteps(list)
    }, 150)
    return () => window.clearInterval(timer)
  }, [tour])

  // A celebration, modal or break may appear mid-tour: step aside until it is gone.
  useEffect(() => {
    if (!steps) return
    const t = window.setInterval(() => {
      pausedRef.current = blocked()
      setPaused(pausedRef.current)
      // measure afresh when it comes back
      if (pausedRef.current) setReady(false)
    }, 250)
    return () => window.clearInterval(t)
  }, [steps])

  useEffect(() => {
    const on = () => setVp(viewport())
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])

  // Leaving the screen mid-tour: it comes back next time, unless most of it was seen.
  useEffect(
    () => () => {
      window.clearTimeout(leaveTimer.current)
      if (!started.current) return
      // our narration (or its replay) must not run on into the next screen
      if (!leavingRef.current && !pausedRef.current) stopSpeech()
      if (leavingRef.current || reached.current * 2 >= total.current) mark()
    },
    [mark],
  )

  useEffect(() => {
    if (steps && i >= steps.length) close()
  }, [steps, i, close])

  const step = steps && !paused && !leaving ? steps[i] : undefined

  // Per step: scroll the target in, follow it every frame, show the bubble once it holds still, then narrate.
  useEffect(() => {
    if (!step) return
    const at = step.at
    let el: HTMLElement | null = null
    const t0 = performance.now()
    let last: Box | null = null
    let since = t0
    let shown = false
    let raf = 0
    let voice = 0
    const frame = (now: number) => {
      if (at && (!el || !el.isConnected)) {
        const found = findAnchor(at)
        if (!el) {
          // the target has gone from the screen: on to the next step
          if (!found) {
            setI((k) => k + 1)
            return
          }
          bringIntoView(found, sizeRef.current?.h ?? BUBBLE_GUESS, !reducedMotion())
        }
        el = found ?? el
      }
      const v = viewport()
      const box = el ? crop(measure(el), sizeRef.current?.h ?? BUBBLE_GUESS, v.h) : { x: v.w / 2, y: v.h / 2, w: 0, h: 0, r: 0 }
      if (!last || moved(last, box)) {
        last = box
        since = now
        setHole(box)
      }
      if (!shown && (now - since > 140 || now - t0 > 1500)) {
        shown = true
        reached.current = Math.max(reached.current, i + 1)
        setReady(true)
        voice = window.setTimeout(() => {
          const my = ++voiceSeq.current
          ours.current = my
          void speak(step.say).finally(() => {
            if (ours.current === my) ours.current = 0
          })
        }, 120)
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(voice)
      if (ours.current) {
        ours.current = 0
        stopSpeech()
      }
    }
  }, [step, i])

  // Bubble size for placement.
  useLayoutEffect(() => {
    const el = posRef.current
    if (!el) return
    const read = () => {
      const s = { w: el.offsetWidth, h: el.offsetHeight }
      const old = sizeRef.current
      if (old && Math.abs(old.w - s.w) < 0.5 && Math.abs(old.h - s.h) < 0.5) return
      sizeRef.current = s
      setSize(s)
    }
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [step])

  useEffect(() => {
    if (ready) nextRef.current?.focus({ preventScroll: true })
  }, [ready, i])

  const next = () => {
    if (!ready || leavingRef.current || !steps) return
    if (i + 1 >= steps.length) return close()
    setReady(false)
    setI((k) => k + 1)
  }

  const skip = () => close()

  // Keys: Escape skips, Tab stays inside the bubble, the page underneath doesn't scroll.
  useEffect(() => {
    if (!step) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        sfx('close', { weak: true })
        close()
        return
      }
      if (e.key === 'Tab') {
        const items = [...(posRef.current?.querySelectorAll<HTMLElement>('button') ?? [])]
        if (!items.length) return
        const k = items.indexOf(document.activeElement as HTMLElement)
        const to = e.shiftKey ? (k <= 0 ? items.length - 1 : k - 1) : k < 0 || k === items.length - 1 ? 0 : k + 1
        e.preventDefault()
        items[to].focus({ preventScroll: true })
        return
      }
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(e.key)) e.preventDefault()
      else if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [step, close])

  // Wheel and touch scrolling would drag the page out from under the spotlight.
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const stop = (e: Event) => e.preventDefault()
    root.addEventListener('wheel', stop, { passive: false })
    root.addEventListener('touchmove', stop, { passive: false })
    return () => {
      root.removeEventListener('wheel', stop)
      root.removeEventListener('touchmove', stop)
    }
  }, [steps, paused])

  /** Taps outside the bubble don't reach the page; the button wiggles to show the way on. */
  const poke = () => {
    const b = nextRef.current
    if (!b || !ready || reducedMotion()) return
    b.animate(
      [
        { transform: 'none' },
        { transform: 'scale(1.1) rotate(-5deg)' },
        { transform: 'scale(1.1) rotate(5deg)' },
        { transform: 'scale(1.05) rotate(-3deg)' },
        { transform: 'none' },
      ],
      { duration: 520, easing: 'ease-in-out' },
    )
  }

  if (!steps || paused) return null
  const cur = steps[Math.min(i, steps.length - 1)]
  const centred = !cur.at
  const last = i >= steps.length - 1
  let pos: Placement | null = null
  if (hole && size) {
    pos = centred
      ? { left: Math.max(12, (vp.w - size.w) / 2), top: Math.max(12, (vp.h - size.h) / 2), side: 'over', arrow: size.w / 2 }
      : place(hole, size.w, size.h, vp.w, vp.h)
  }
  const on = ready && !!pos

  return createPortal(
    <div ref={rootRef} className={`tour${leaving ? ' leaving' : ''}`} role="dialog" aria-modal="true" aria-labelledby={textId}>
      <div className="tour-block" onClick={poke} />
      {hole && (
        <div
          className={`tour-hole${centred ? ' none' : ''}`}
          style={{ transform: `translate(${hole.x}px, ${hole.y}px)`, width: hole.w, height: hole.h, borderRadius: hole.r }}
          aria-hidden="true"
        >
          <span className="tour-ring" />
        </div>
      )}
      <div
        ref={posRef}
        className={`tour-pos ${pos?.side ?? ''}${centred ? ' centre' : ''}${on ? ' on' : ''}`}
        style={pos ? { transform: `translate(${Math.round(pos.left)}px, ${Math.round(pos.top)}px)` } : undefined}
      >
        <div key={i} className="tour-card" style={{ '--ax': `${Math.round(pos?.arrow ?? 0)}px` } as CSSProperties}>
          {!centred && <span className="tour-arrow" aria-hidden="true" />}
          <Mascot big={centred} talking={talking && on} />
          <div className="tour-body">
            <span className="tour-name">熊猫站长</span>
            <p id={textId} className="tour-text">
              <Said text={markupText(cur.say)} />
            </p>
          </div>
          <Speaker say={cur.say} size="sm" label="再听一遍" className="tour-say" />
          <div className="tour-foot">
            <button type="button" className="tour-skip" data-sfx="close" onClick={skip}>
              跳过
            </button>
            <span className="tour-dots" role="img" aria-label={`第 ${i + 1} 步，共 ${steps.length} 步`}>
              {steps.map((_, k) => (
                <i key={k} className={k === i ? 'on' : k < i ? 'done' : undefined} />
              ))}
            </span>
            <button
              ref={nextRef}
              type="button"
              className="btn btn-md tour-next"
              style={{ '--c': '#2fb85a' } as CSSProperties}
              data-sfx="tick"
              onClick={next}
            >
              {last ? '知道啦' : '下一步'}
              <Icon name={last ? 'check-bold' : 'arrow-right-bold'} />
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
