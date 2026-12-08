import type { CSSProperties, ReactNode } from 'react'
import { Pic } from '../components/art'
import { SHOP_MAP } from '../data/shop'

interface Spot {
  /** Percent from the left / bottom of the room. */
  x: number
  y: number
  /** Size relative to the room width (see .room-deco in pet.css). */
  s: number
}

/** Floor spots in placement order: the two back corners first, then the front. */
const FLOOR: Spot[] = [
  { x: 3, y: 5, s: 3.6 },
  { x: 79, y: 5, s: 3.6 },
  { x: 21, y: 1, s: 2.5 },
  { x: 63, y: 1, s: 2.5 },
]

/** Wall spots (things that hang or fly), also used when the floor is full. */
const WALL: Spot[] = [
  { x: 6, y: 52, s: 2.8 },
  { x: 80, y: 54, s: 2.8 },
]

/** Decorations that hang on the wall or fly instead of standing on the floor. */
const UP = new Set(['deco-kite', 'deco-lantern', 'deco-rocket'])

/** Sky decoration when the background's own picture is a square scene. */
const MARK: Record<string, string> = { 'bg-space': '🪐', 'bg-bund': '🌙' }

function place(deco: string[]): { id: string; spot: Spot; up: boolean }[] {
  const floor = [...FLOOR]
  const wall = [...WALL]
  return deco.flatMap((id) => {
    const up = UP.has(id)
    const spot = (up ? wall.shift() : floor.shift()) ?? (up ? floor.shift() : wall.shift())
    return spot ? [{ id, spot, up: up || WALL.includes(spot) }] : []
  })
}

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
export function Room({
  bg,
  deco,
  className = '',
  children,
  ...rest
}: {
  bg: string
  deco: string[]
  className?: string
  children?: ReactNode
  'data-tour'?: string
}) {
  const item = SHOP_MAP[bg] ?? SHOP_MAP['bg-home']
  const [top, bottom] = item?.sky ?? ['#fff3e0', '#ffe0b2']
  return (
    <div {...rest} className={`room ${isDark(top) ? 'dark' : ''} ${className}`} style={{ '--sky1': top, '--sky2': bottom } as CSSProperties}>
      {item && <Pic e={MARK[item.id] ?? item.emoji} className="room-mark" />}
      <div className="room-floor" />
      {place(deco).map(({ id, spot, up }) => {
        const d = SHOP_MAP[id]
        if (!d) return null
        return (
          <span
            key={id}
            className={`room-deco ${up ? 'up' : 'floor'}`}
            title={d.name}
            style={{ left: `${spot.x}%`, bottom: `${spot.y}%`, '--s': spot.s } as CSSProperties}
          >
            <Pic e={d.emoji} />
          </span>
        )
      })}
      <div className="room-stage">{children}</div>
    </div>
  )
}
