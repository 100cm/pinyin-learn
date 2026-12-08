/** DOM helpers for the spotlight tour: find anchors, measure them, place the bubble. */

export const PAD = 8
const EDGE = 12
const GAP = 16

export interface Box {
  x: number
  y: number
  w: number
  h: number
  r: number
}

export type Side = 'below' | 'above' | 'over'

export interface Placement {
  left: number
  top: number
  side: Side
  /** Arrow x inside the bubble. */
  arrow: number
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

/** Rendered, not hidden and not zero-size. */
export function shown(el: Element | null): el is HTMLElement {
  if (!(el instanceof HTMLElement) || !el.isConnected || !el.getClientRects().length) return false
  const b = el.getBoundingClientRect()
  return b.width >= 2 && b.height >= 2 && getComputedStyle(el).visibility !== 'hidden'
}

export function findAnchor(id: string): HTMLElement | null {
  for (const el of document.querySelectorAll(`[data-tour="${id}"]`)) if (shown(el)) return el
  return null
}

/** Inside the fixed top bar / bottom nav (or any fixed/sticky box): never scroll for it. */
export function pinned(el: HTMLElement): boolean {
  for (let e: HTMLElement | null = el; e && e !== document.body; e = e.parentElement) {
    const pos = getComputedStyle(e).position
    if (pos === 'fixed' || pos === 'sticky') return true
  }
  return false
}

/** Visible viewport without a desktop scrollbar. */
export const viewport = () => ({ w: document.documentElement.clientWidth || window.innerWidth, h: window.innerHeight })

/** The part of the viewport not covered by the top bar and the bottom nav. */
export function band(): { top: number; bottom: number } {
  const vh = window.innerHeight
  const bar = document.querySelector('.topbar')?.getBoundingClientRect()
  const nav = document.querySelector('.bottomnav')?.getBoundingClientRect()
  const top = bar && bar.height && bar.bottom < vh / 2 ? bar.bottom : 0
  const bottom = nav && nav.height && nav.top > vh / 2 ? nav.top : vh
  return { top, bottom }
}

/**
 * Scroll the page so the target sits fully inside the free band with room for a
 * bubble of height bh under (or over) it. Pinned targets never scroll.
 */
export function bringIntoView(el: HTMLElement, bh: number, smooth: boolean) {
  if (pinned(el)) return
  const b = el.getBoundingClientRect()
  const { top, bottom } = band()
  const vh = window.innerHeight
  const inside = b.top >= top + PAD && b.bottom <= bottom - PAD
  const room = Math.max(vh - EDGE - (b.bottom + PAD + GAP), b.top - PAD - GAP - EDGE)
  if (inside && room >= bh) return
  const need = b.height + 2 * PAD + GAP + bh
  const free = bottom - top
  // target + bubble centred in the band, or the target at the top when both don't fit
  const want = top + PAD + Math.max(4, (free - need) / 2)
  window.scrollBy({ top: b.top - want, behavior: smooth ? 'smooth' : 'auto' })
}

/** The padded spotlight hole around an element, kept on screen, with a matching corner radius. */
export function measure(el: HTMLElement): Box {
  const b = el.getBoundingClientRect()
  const raw = getComputedStyle(el).borderTopLeftRadius
  let r = parseFloat(raw) || 0
  if (raw.endsWith('%')) r = (Math.min(b.width, b.height) * r) / 100
  const x0 = Math.max(b.left - PAD, 4)
  const y0 = Math.max(b.top - PAD, 4)
  const x1 = Math.min(b.right + PAD, viewport().w - 4)
  const y1 = Math.min(b.bottom + PAD, window.innerHeight - 4)
  const w = Math.max(0, x1 - x0)
  const h = Math.max(0, y1 - y0)
  return { x: x0, y: y0, w, h, r: Math.min(r + PAD, w / 2, h / 2) }
}

/** A target too tall to leave room for the bubble keeps only its top part lit, so the bubble fits under it. */
export function crop(box: Box, bh: number, vh: number): Box {
  const below = vh - EDGE - (box.y + box.h + GAP)
  const above = box.y - GAP - EDGE
  if (below >= bh || above >= bh) return box
  const h = Math.max(56, vh - EDGE - GAP - bh - box.y)
  return h < box.h ? { ...box, h, r: Math.min(box.r, h / 2) } : box
}

export const moved = (a: Box, b: Box) => Math.abs(a.x - b.x) > 0.5 || Math.abs(a.y - b.y) > 0.5 || Math.abs(a.w - b.w) > 0.5 || Math.abs(a.h - b.h) > 0.5

/** Below the hole if it fits, else above, else over the target's edge on the roomier side. */
export function place(hole: Box, bw: number, bh: number, vw: number, vh: number): Placement {
  const cx = hole.x + hole.w / 2
  const left = clamp(cx - bw / 2, EDGE, Math.max(EDGE, vw - EDGE - bw))
  const arrow = clamp(cx - left, 28, bw - 28)
  const below = vh - EDGE - (hole.y + hole.h + GAP)
  const above = hole.y - GAP - EDGE
  if (below >= bh) return { left, top: hole.y + hole.h + GAP, side: 'below', arrow }
  if (above >= bh) return { left, top: hole.y - GAP - bh, side: 'above', arrow }
  return { left, top: below >= above ? Math.max(EDGE, vh - EDGE - bh) : EDGE, side: 'over', arrow }
}
