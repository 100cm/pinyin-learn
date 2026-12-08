/**
 * App-wide tap feedback: every button, tab, link or other clickable thing gets
 * a soft sound and a little sparkle where the finger landed.
 *
 * - The sound is "weak": if the click itself plays a real sound (coin, right,
 *   eat …) that one wins, so nothing doubles up.
 * - Choose the sound with data-sfx on the element or an ancestor:
 *   data-sfx="nav" | "tick" | "open" | "close" | "back" | "select" | "toggle" | any SfxName,
 *   or data-sfx="none" for silence (e.g. when speech starts immediately).
 */
import { sfx, type SfxName } from './sfx'

const CLICKABLE =
  'button, [role="button"], [role="tab"], [role="switch"], [role="checkbox"], [role="radio"], [role="option"], a[href], summary, input[type="checkbox"], input[type="radio"]'

const COLORS = ['#ffc93c', '#ff7aa2', '#5ec8ff', '#7ddc8a', '#b48cff', '#ff9d2e']

function clickable(target: EventTarget | null): Element | null {
  if (!(target instanceof Element)) return null
  const hit = target.closest(CLICKABLE)
  if (hit) return hit
  // div-based click targets: anything that shows a pointer cursor
  let el: Element | null = target
  for (let i = 0; el && i < 6; i++, el = el.parentElement) {
    if (getComputedStyle(el).cursor === 'pointer') return el
  }
  return null
}

function soundFor(el: Element): SfxName | null {
  const tag = el.closest('[data-sfx]')?.getAttribute('data-sfx')
  if (tag === 'none') return null
  if (tag) return tag as SfxName
  const role = el.getAttribute('role')
  if (role === 'tab') return 'tick'
  if (role === 'switch' || role === 'checkbox' || role === 'radio') return 'toggle'
  if (el instanceof HTMLInputElement) return 'toggle'
  return 'tap'
}

const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

function burst(x: number, y: number) {
  const d = document.createElement('div')
  d.className = 'tap-burst'
  d.style.left = `${x}px`
  d.style.top = `${y}px`
  d.style.setProperty('--burst', COLORS[Math.floor(Math.random() * COLORS.length)])
  document.body.appendChild(d)
  setTimeout(() => d.remove(), 600)
}

let installed = false

export function installClickFeedback() {
  if (installed) return
  installed = true
  document.addEventListener(
    'click',
    (e) => {
      const el = clickable(e.target)
      if (!el || (el as HTMLButtonElement).disabled || el.getAttribute('aria-disabled') === 'true') return
      const name = soundFor(el)
      if (name) sfx(name, { weak: true })
      // detail 0 = keyboard "click": no finger, no sparkle
      if (e.detail > 0 && !el.closest('[data-burst="none"]') && !reduceMotion()) burst(e.clientX, e.clientY)
    },
    { capture: true },
  )
}
