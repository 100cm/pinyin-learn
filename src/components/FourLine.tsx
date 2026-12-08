import { useMemo } from 'react'
import { hasGlyphs, layoutText } from '../data/strokes'

const TOP = -0.15
const HEIGHT = 3.3

export function FourLine({
  text,
  animate = false,
  dy = 0,
  zones,
  height = 160,
  minWidth = 1.4,
  replay = 0,
  className = '',
  label,
}: {
  text: string
  /** Draw stroke by stroke. */
  animate?: boolean
  /** Shift the letters up/down (used by the 四线三格 game for wrong placements). */
  dy?: number
  /** Highlight zones: 0 upper, 1 middle, 2 lower. */
  zones?: number[]
  /** Height in px. */
  height?: number
  minWidth?: number
  /** Change to restart the drawing animation. */
  replay?: number
  className?: string
  label?: string
}) {
  const layout = useMemo(() => (hasGlyphs(text) ? layoutText(text) : null), [text])
  if (!layout) {
    return (
      <div className={`fourline-fallback py ${className}`} style={{ fontSize: height * 0.4 }}>
        {text}
      </div>
    )
  }
  const w = Math.max(layout.width, minWidth)
  const x0 = (w - layout.width) / 2
  const vbX = -0.3
  const vbW = w + 0.6
  return (
    <svg
      className={`fourline ${className}`}
      viewBox={`${vbX} ${TOP} ${vbW} ${HEIGHT}`}
      style={{ height, width: (height * vbW) / HEIGHT, maxWidth: '100%' }}
      role="img"
      aria-label={label ?? text}
    >
      {zones &&
        [0, 1, 2].map((z) => (
          <rect key={z} className={zones.includes(z) ? 'zone on' : 'zone'} x={vbX} y={z} width={vbW} height={1} />
        ))}
      {[0, 1, 2, 3].map((y) => (
        <line key={y} className={y === 2 ? 'gl base' : 'gl'} x1={vbX} x2={vbX + vbW} y1={y} y2={y} />
      ))}
      <g key={replay} transform={`translate(${x0} ${dy})`}>
        {layout.strokes.map((s, i) => (
          <path
            key={i}
            d={s.d}
            transform={`translate(${s.dx} 0)`}
            className={animate ? 'ink draw' : 'ink'}
            pathLength={1}
            style={animate ? { animationDelay: `${i * 0.6}s` } : undefined}
          />
        ))}
      </g>
    </svg>
  )
}
