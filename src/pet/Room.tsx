import type { CSSProperties, ReactNode } from 'react'
import { SHOP_MAP } from '../data/shop'

/** Furniture spots in placement order (percent from the left / bottom, size in rem). */
const SPOTS = [
  { x: 4, y: 6, s: 3.4 },
  { x: 80, y: 6, s: 3.4 },
  { x: 8, y: 52, s: 2.6 },
  { x: 82, y: 54, s: 2.6 },
  { x: 24, y: 2, s: 2.3 },
  { x: 64, y: 2, s: 2.3 },
]

function isDark(hex: string): boolean {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex)
  if (!m) return false
  const v = parseInt(m[1], 16)
  const r = (v >> 16) & 255
  const g = (v >> 8) & 255
  const b = v & 255
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.45
}

/** The pet's room: background, furniture and whatever stands in the middle. */
export function Room({ bg, deco, className = '', children }: { bg: string; deco: string[]; className?: string; children?: ReactNode }) {
  const item = SHOP_MAP[bg] ?? SHOP_MAP['bg-home']
  const [top, bottom] = item?.sky ?? ['#fff3e0', '#ffe0b2']
  return (
    <div className={`room ${isDark(top) ? 'dark' : ''} ${className}`} style={{ '--sky1': top, '--sky2': bottom } as CSSProperties}>
      <span className="room-mark emoji" aria-hidden="true">
        {item?.emoji}
      </span>
      <div className="room-floor" />
      {deco.map((id, i) => {
        const d = SHOP_MAP[id]
        const spot = SPOTS[i % SPOTS.length]
        if (!d) return null
        return (
          <span key={id} className="room-deco emoji" title={d.name} style={{ left: `${spot.x}%`, bottom: `${spot.y}%`, fontSize: `${spot.s}rem` }}>
            {d.emoji}
          </span>
        )
      })}
      <div className="room-stage">{children}</div>
    </div>
  )
}
