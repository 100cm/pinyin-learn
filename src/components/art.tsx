import type { CSSProperties, ReactNode } from 'react'
import { EMOJI_RE, picUrl } from '../lib/pic'
import { ICONS } from './icons.gen'
import type { IconName } from './iconNames.gen'

export type { IconName }

/**
 * A vector UI icon (Phosphor, MIT). 'gear' is duotone, 'gear-fill' / 'gear-bold'
 * the other weights. Sized 1em and coloured with currentColor, like text.
 * After adding a new name run `npm run ui-icons` (build and dev do it too).
 */
export function Icon({ name, className = '', label, style }: { name: IconName; className?: string; label?: string; style?: CSSProperties }) {
  const body = ICONS[name]
  if (!body && import.meta.env.DEV) console.warn(`Icon "${name}" is not generated yet – run npm run ui-icons`)
  return (
    <svg
      className={`ico-svg ${className}`}
      viewBox="0 0 256 256"
      fill="currentColor"
      style={style}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      dangerouslySetInnerHTML={{ __html: body ?? '' }}
    />
  )
}

/**
 * A picture (Fluent Emoji 3D, MIT): objects, animals, food, rewards. The emoji
 * character is only the key; every device shows the same artwork. Sized 1em.
 * A key with several emoji ("🐱🐟") shows them side by side.
 */
export function Pic({ e, className = '', label, style }: { e: string; className?: string; label?: string; style?: CSSProperties }) {
  const parts = e.match(EMOJI_RE)
  if (parts && parts.length > 1)
    return (
      <span className={`pic-group ${className}`} style={style} role={label ? 'img' : undefined} aria-label={label}>
        {parts.map((p, i) => (
          <Pic key={i} e={p} />
        ))}
      </span>
    )
  return (
    <img
      className={`pic ${className}`}
      src={picUrl(e)}
      alt={label ?? ''}
      draggable={false}
      decoding="async"
      style={style}
      onError={(ev) => {
        ev.currentTarget.style.visibility = 'hidden'
      }}
    />
  )
}

export type Tone = 'red' | 'orange' | 'amber' | 'green' | 'teal' | 'blue' | 'purple' | 'pink' | 'plain'

/** A rounded gradient tile holding an icon or picture (feature entries, nav). */
export function Tile({ tone = 'blue', className = '', children, style }: { tone?: Tone; className?: string; children: ReactNode; style?: CSSProperties }) {
  return (
    <span className={`tile tile-${tone} ${className}`} style={style} aria-hidden="true">
      {children}
    </span>
  )
}
