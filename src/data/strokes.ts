/**
 * Stroke-order glyphs for writing pinyin in 四线三格.
 *
 * Grid units: the four lines sit at y = 0, 1, 2, 3; the middle zone is 1–2.
 * Each glyph lists its strokes in textbook order as SVG path data. Every
 * stroke is drawn in the writing direction, so the path start is where the
 * pen goes down. Very short strokes are dots (tap to complete).
 */

export interface Glyph {
  w: number
  strokes: string[]
}

const dot = (x: number, y: number) => `M${x} ${y - 0.05} L${x} ${y + 0.05}`

const LEFT_BOWL = 'M0.8 1.2 C0.66 1.02 0.5 1 0.44 1 C0.2 1 0.06 1.22 0.06 1.5 C0.06 1.78 0.2 2 0.44 2 C0.5 2 0.66 1.98 0.8 1.8'
const RIGHT_BOWL = 'M0.1 1.2 C0.24 1.02 0.4 1 0.46 1 C0.7 1 0.84 1.22 0.84 1.5 C0.84 1.78 0.7 2 0.46 2 C0.4 2 0.24 1.98 0.1 1.8'
const ARCH = (x0: number, x1: number) => {
  const mid = (x0 + x1) / 2
  return `M${x0} 1.35 C${x0 + 0.08} 1.1 ${mid - 0.12} 1 ${mid + 0.02} 1 C${x1 - 0.12} 1 ${x1} 1.12 ${x1} 1.4 L${x1} 2`
}
const U_CUP = 'M0.1 1 L0.1 1.6 C0.1 1.86 0.26 2 0.44 2 C0.62 2 0.78 1.86 0.78 1.6'

export const GLYPHS: Record<string, Glyph> = {
  a: { w: 1, strokes: [LEFT_BOWL, 'M0.84 1 L0.84 1.82 C0.84 1.95 0.9 2 0.98 1.97'] },
  b: { w: 0.92, strokes: ['M0.1 0 L0.1 2', RIGHT_BOWL] },
  c: { w: 0.86, strokes: ['M0.78 1.22 C0.66 1.06 0.54 1 0.44 1 C0.2 1 0.06 1.22 0.06 1.5 C0.06 1.78 0.2 2 0.44 2 C0.54 2 0.66 1.94 0.78 1.78'] },
  d: { w: 0.92, strokes: [LEFT_BOWL, 'M0.84 0 L0.84 2'] },
  e: { w: 0.9, strokes: ['M0.08 1.5 L0.82 1.5 C0.82 1.22 0.66 1 0.44 1 C0.2 1 0.06 1.22 0.06 1.5 C0.06 1.78 0.2 2 0.44 2 C0.58 2 0.7 1.94 0.8 1.82'] },
  f: { w: 0.85, strokes: ['M0.82 0.16 C0.74 0.04 0.64 0 0.56 0 C0.42 0 0.34 0.1 0.34 0.3 L0.34 2', 'M0.06 1 L0.72 1'] },
  g: { w: 0.92, strokes: [LEFT_BOWL, 'M0.84 1 L0.84 2.62 C0.84 2.9 0.66 3 0.44 3 C0.3 3 0.16 2.94 0.08 2.84'] },
  h: { w: 0.9, strokes: ['M0.1 0 L0.1 2', ARCH(0.1, 0.8)] },
  i: { w: 0.4, strokes: ['M0.2 1 L0.2 2', dot(0.2, 0.55)] },
  j: { w: 0.6, strokes: ['M0.5 1 L0.5 2.62 C0.5 2.9 0.38 3 0.24 3 C0.14 3 0.06 2.96 0.02 2.9', dot(0.5, 0.55)] },
  k: { w: 0.88, strokes: ['M0.1 0 L0.1 2', 'M0.74 1 L0.1 1.6', 'M0.33 1.39 L0.8 2'] },
  l: { w: 0.3, strokes: ['M0.15 0 L0.15 2'] },
  m: { w: 1.28, strokes: ['M0.1 1 L0.1 2', ARCH(0.1, 0.64), ARCH(0.64, 1.18)] },
  n: { w: 0.9, strokes: ['M0.1 1 L0.1 2', ARCH(0.1, 0.8)] },
  o: { w: 0.88, strokes: ['M0.44 1 C0.2 1 0.06 1.22 0.06 1.5 C0.06 1.78 0.2 2 0.44 2 C0.68 2 0.82 1.78 0.82 1.5 C0.82 1.22 0.68 1 0.44 1'] },
  p: { w: 0.92, strokes: ['M0.1 1 L0.1 3', RIGHT_BOWL] },
  q: { w: 0.92, strokes: [LEFT_BOWL, 'M0.84 1 L0.84 3'] },
  r: { w: 0.72, strokes: ['M0.1 1 L0.1 2', 'M0.1 1.38 C0.18 1.12 0.32 1 0.48 1 C0.56 1 0.62 1.02 0.68 1.05'] },
  s: { w: 0.84, strokes: ['M0.72 1.16 C0.64 1.04 0.52 1 0.42 1 C0.24 1 0.12 1.1 0.12 1.25 C0.12 1.42 0.3 1.46 0.44 1.5 C0.6 1.54 0.76 1.6 0.76 1.76 C0.76 1.92 0.6 2 0.42 2 C0.28 2 0.14 1.94 0.06 1.82'] },
  t: { w: 0.76, strokes: ['M0.32 0.5 L0.32 1.84 C0.32 1.96 0.42 2 0.52 2 C0.6 2 0.66 1.97 0.7 1.93', 'M0.06 1 L0.66 1'] },
  u: { w: 0.9, strokes: [U_CUP, 'M0.8 1 L0.8 2'] },
  ü: { w: 0.9, strokes: [U_CUP, 'M0.8 1 L0.8 2', dot(0.26, 0.55), dot(0.64, 0.55)] },
  w: { w: 1.22, strokes: ['M0.02 1 L0.3 2', 'M0.6 1 L0.3 2', 'M0.6 1 L0.9 2', 'M1.18 1 L0.9 2'] },
  x: { w: 0.86, strokes: ['M0.08 1 L0.78 2', 'M0.78 1 L0.08 2'] },
  y: { w: 0.92, strokes: ['M0.06 1 L0.52 1.96', 'M0.86 1 L0.16 3'] },
  z: { w: 0.9, strokes: ['M0.1 1 L0.78 1 L0.08 2 L0.82 2'] },
}

export const GAP = 0.12

export interface PlacedStroke {
  d: string
  /** Index of the glyph the stroke belongs to. */
  glyph: number
  dx: number
}

export interface Layout {
  width: number
  strokes: PlacedStroke[]
}

/** Lay out a multi-letter item (zh, ang, yuan …) as one row of glyphs. */
export function layoutText(text: string): Layout {
  let x = 0
  const strokes: PlacedStroke[] = []
  ;[...text].forEach((ch, gi) => {
    const g = GLYPHS[ch]
    if (!g) throw new Error(`no glyph for ${ch}`)
    if (gi > 0) x += GAP
    for (const d of g.strokes) strokes.push({ d, glyph: gi, dx: x })
    x += g.w
  })
  return { width: x, strokes }
}

export function hasGlyphs(text: string): boolean {
  return [...text].every((ch) => ch in GLYPHS)
}

/** Which zones (0 upper, 1 middle, 2 lower) a letter occupies — for teaching. */
export function zonesOf(ch: string): number[] {
  if ('bdfhkl'.includes(ch)) return [0, 1]
  if ('t'.includes(ch)) return [0, 1]
  if ('gpqy'.includes(ch)) return [1, 2]
  if (ch === 'j') return [0, 1, 2]
  if ('iü'.includes(ch)) return [0, 1]
  return [1]
}
