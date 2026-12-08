import { useUi } from '../store/ui'

/** Tours and how-to cards stay out of the e2e suite unless a test opts in. */
export const toursOff = (): boolean => !!window.__E2E__ && !window.__E2E_TOURS__

/** Another layer owns the screen (celebration, modal, eye break, hidden tab): wait or pause. */
export function screenBusy(): boolean {
  const ui = useUi.getState()
  if (ui.queue.length > 0 && !ui.busy) return true
  if (document.visibilityState === 'hidden') return true
  return !!document.querySelector('.modal-back, .overlay')
}

export const reducedMotion = (): boolean => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
