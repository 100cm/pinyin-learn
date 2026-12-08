import { useId, type ReactNode } from 'react'
import type { Species, Stage } from '../data/pets'
import { SHOP_MAP } from '../data/shop'
import { picUrl } from '../lib/pic'
import type { PetFeeling } from '../store/selectors'

const OUT = '#4a3a33'

const PAL: Record<Species, { body: string; dark: string; belly: string; inner: string }> = {
  dragon: { body: '#5ccf8f', dark: '#33a565', belly: '#e2f8b9', inner: '#ffcf4d' },
  panda: { body: '#ffffff', dark: '#3b3b46', belly: '#ffffff', inner: '#ffc2cf' },
  cat: { body: '#ffb35c', dark: '#e8862a', belly: '#fff0d9', inner: '#ffc6d3' },
  bunny: { body: '#ffe0ec', dark: '#ff9ec4', belly: '#fff6fa', inner: '#ff9ec4' },
}

const SCALE: Record<Stage, number> = { egg: 1, baby: 0.7, kid: 0.82, teen: 0.92, master: 1 }

export type PetAction = 'eat' | 'play' | 'happy' | null

/** Where a worn picture sits on the pet: centre and size in viewBox units, optional tilt. */
interface Spot {
  x: number
  y: number
  s: number
  r?: number
}

const WEAR_SPOT: Record<string, Spot> = {
  'hat-bow': { x: 131, y: 45, s: 46, r: 16 },
  'hat-flower': { x: 69, y: 47, s: 42, r: -14 },
  'hat-cap': { x: 100, y: 30, s: 62 },
  'hat-tiger': { x: 100, y: 31, s: 64 },
  'hat-tophat': { x: 100, y: 23, s: 56 },
  'hat-crown': { x: 100, y: 25, s: 54 },
  'hat-doctor': { x: 100, y: 28, s: 62 },
  'face-glasses': { x: 100, y: 86.5, s: 82 },
  'face-sun': { x: 100, y: 86.5, s: 82 },
  'neck-scarf': { x: 106, y: 146, s: 44 },
  'neck-bell': { x: 100, y: 144, s: 28 },
  'neck-medal': { x: 100, y: 150, s: 44 },
}

const SLOT_SPOT: Record<'hat' | 'face' | 'neck', Spot> = {
  hat: { x: 100, y: 28, s: 58 },
  face: { x: 100, y: 86.5, s: 82 },
  neck: { x: 100, y: 146, s: 40 },
}

function Worn({ id, slot }: { id?: string; slot: 'hat' | 'face' | 'neck' }) {
  const item = id ? SHOP_MAP[id] : undefined
  if (!item) return null
  const { x, y, s, r } = WEAR_SPOT[item.id] ?? SLOT_SPOT[slot]
  return (
    <image
      className={`worn worn-${slot}`}
      href={picUrl(item.emoji)}
      x={x - s / 2}
      y={y - s / 2}
      width={s}
      height={s}
      transform={r ? `rotate(${r} ${x} ${y})` : undefined}
    />
  )
}

export function PetArt({
  species,
  stage,
  progress = 0,
  wear,
  feeling = 'ok',
  action = null,
  className = '',
  title,
}: {
  species: Species
  stage: Stage
  /** Hatching progress for eggs (0–1). */
  progress?: number
  wear?: { hat?: string; face?: string; neck?: string }
  feeling?: PetFeeling
  action?: PetAction
  className?: string
  title?: string
}) {
  const uid = useId().replace(/[^\w-]/g, '')
  const c = PAL[species]
  if (stage === 'egg') {
    return (
      <svg viewBox="0 0 200 200" className={`pet-art egg ${progress >= 0.6 ? 'wobble' : ''} ${className}`} role="img" aria-label={title ?? '宠物蛋'}>
        <ellipse cx="100" cy="192" rx="46" ry="7" fill="rgba(0,0,0,.12)" />
        <g className="pet-body">
          <ellipse cx="100" cy="122" rx="54" ry="68" fill="#fffaf0" stroke={OUT} strokeWidth="4" />
          <circle cx="78" cy="104" r="11" fill={c.dark} opacity=".55" />
          <circle cx="122" cy="138" r="14" fill={c.dark} opacity=".55" />
          <circle cx="108" cy="82" r="7" fill={c.dark} opacity=".55" />
          <circle cx="80" cy="152" r="8" fill={c.dark} opacity=".55" />
          <ellipse cx="80" cy="84" rx="9" ry="14" fill="#fff" opacity=".8" transform="rotate(25 80 84)" />
          {progress >= 0.3 && <path d="M58 112 L70 118 L64 126 L76 132" fill="none" stroke={OUT} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
          {progress >= 0.6 && <path d="M144 98 L132 106 L142 113 L130 121" fill="none" stroke={OUT} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
          {progress >= 0.85 && <path d="M88 60 L96 70 L102 60 L110 70 L116 61" fill="none" stroke={OUT} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
        </g>
      </svg>
    )
  }

  const s = SCALE[stage]
  const eye = species === 'panda' ? '#fff' : OUT
  const neck = wear?.neck && SHOP_MAP[wear.neck] ? wear.neck : undefined
  const mood = action === 'happy' || action === 'play' ? 'happy' : feeling
  const eyes: ReactNode =
    mood === 'happy' ? (
      <>
        <path d="M74 88 Q82 76 90 88" fill="none" stroke={eye} strokeWidth="4.5" strokeLinecap="round" />
        <path d="M110 88 Q118 76 126 88" fill="none" stroke={eye} strokeWidth="4.5" strokeLinecap="round" />
      </>
    ) : mood === 'bored' ? (
      <>
        <path d="M74 86 L90 86" stroke={eye} strokeWidth="4.5" strokeLinecap="round" />
        <path d="M110 86 L126 86" stroke={eye} strokeWidth="4.5" strokeLinecap="round" />
        <circle cx="82" cy="90" r="4" fill={eye} />
        <circle cx="118" cy="90" r="4" fill={eye} />
      </>
    ) : (
      <g className="eyes">
        <circle cx="82" cy="85" r={mood === 'hungry' ? 8.5 : 7} fill={species === 'panda' ? '#fff' : OUT} />
        <circle cx="118" cy="85" r={mood === 'hungry' ? 8.5 : 7} fill={species === 'panda' ? '#fff' : OUT} />
        {species === 'panda' && (
          <>
            <circle cx="82" cy="86" r="4.2" fill="#222" />
            <circle cx="118" cy="86" r="4.2" fill="#222" />
          </>
        )}
        <circle cx="84.5" cy="82" r="2.4" fill="#fff" />
        <circle cx="120.5" cy="82" r="2.4" fill="#fff" />
      </g>
    )

  return (
    <svg viewBox="0 0 200 200" className={`pet-art ${species} ${action ?? ''} ${className}`} role="img" aria-label={title ?? species}>
      {stage === 'master' && (
        <>
          <defs>
            <radialGradient id={`aura-${uid}`}>
              <stop offset="0" stopColor="#fff4b0" stopOpacity=".95" />
              <stop offset="1" stopColor="#ffd54f" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle className="aura" cx="100" cy="112" r="96" fill={`url(#aura-${uid})`} />
        </>
      )}
      <ellipse cx="100" cy="192" rx={48 * s} ry="7" fill="rgba(0,0,0,.12)" />
      <g transform={`translate(100 190) scale(${s}) translate(-100 -190)`}>
        <g className="pet-body">
          {/* behind the body */}
          {species === 'dragon' && (
            <>
              <path d="M66 136 Q24 104 30 150 Q46 140 60 160 Z" fill={c.dark} stroke={OUT} strokeWidth="3.5" strokeLinejoin="round" />
              <path d="M134 136 Q176 104 170 150 Q154 140 140 160 Z" fill={c.dark} stroke={OUT} strokeWidth="3.5" strokeLinejoin="round" />
              <path d="M128 172 Q172 182 172 146 Q160 168 126 160 Z" fill={c.body} stroke={OUT} strokeWidth="3.5" strokeLinejoin="round" />
            </>
          )}
          {species === 'cat' && <path d="M132 170 Q178 168 164 122" fill="none" stroke={OUT} strokeWidth="14" strokeLinecap="round" />}
          {species === 'cat' && <path d="M132 170 Q178 168 164 122" fill="none" stroke={c.body} strokeWidth="8" strokeLinecap="round" />}
          {species === 'bunny' && <circle cx="138" cy="170" r="11" fill="#fff" stroke={OUT} strokeWidth="3.5" />}

          {/* body */}
          <ellipse cx="100" cy="150" rx="42" ry="37" fill={c.body} stroke={OUT} strokeWidth="4" />
          <ellipse cx="100" cy="156" rx="26" ry="24" fill={c.belly} />
          {neck === 'neck-tie' && (
            <>
              <clipPath id={`shirt-${uid}`}>
                <ellipse cx="100" cy="150" rx="40" ry="35" />
              </clipPath>
              <image className="worn worn-neck" href={picUrl(SHOP_MAP[neck].emoji)} x="56" y="106" width="88" height="88" clipPath={`url(#shirt-${uid})`} />
            </>
          )}
          <ellipse cx="62" cy="148" rx="11" ry="15" fill={species === 'panda' ? c.dark : c.body} stroke={OUT} strokeWidth="3.5" transform="rotate(25 62 148)" />
          <ellipse cx="138" cy="148" rx="11" ry="15" fill={species === 'panda' ? c.dark : c.body} stroke={OUT} strokeWidth="3.5" transform="rotate(-25 138 148)" />
          <ellipse cx="80" cy="184" rx="14" ry="8" fill={species === 'panda' ? c.dark : c.body} stroke={OUT} strokeWidth="3.5" />
          <ellipse cx="120" cy="184" rx="14" ry="8" fill={species === 'panda' ? c.dark : c.body} stroke={OUT} strokeWidth="3.5" />
          {stage === 'teen' && <image className="teen-star" href={picUrl('⭐')} x="89" y="149" width="22" height="22" />}

          {/* ears and horns */}
          {species === 'cat' && (
            <>
              <path d="M60 66 L64 22 L96 44 Z" fill={c.body} stroke={OUT} strokeWidth="4" strokeLinejoin="round" />
              <path d="M140 66 L136 22 L104 44 Z" fill={c.body} stroke={OUT} strokeWidth="4" strokeLinejoin="round" />
              <path d="M68 56 L70 34 L86 46 Z" fill={c.inner} />
              <path d="M132 56 L130 34 L114 46 Z" fill={c.inner} />
            </>
          )}
          {species === 'bunny' && (
            <>
              <ellipse cx="80" cy="30" rx="13" ry="34" fill={c.body} stroke={OUT} strokeWidth="4" transform="rotate(-12 80 30)" />
              <ellipse cx="120" cy="30" rx="13" ry="34" fill={c.body} stroke={OUT} strokeWidth="4" transform="rotate(12 120 30)" />
              <ellipse cx="80" cy="32" rx="6" ry="24" fill={c.inner} transform="rotate(-12 80 32)" />
              <ellipse cx="120" cy="32" rx="6" ry="24" fill={c.inner} transform="rotate(12 120 32)" />
            </>
          )}
          {species === 'panda' && (
            <>
              <circle cx="62" cy="48" r="17" fill={c.dark} stroke={OUT} strokeWidth="3.5" />
              <circle cx="138" cy="48" r="17" fill={c.dark} stroke={OUT} strokeWidth="3.5" />
            </>
          )}
          {species === 'dragon' && (
            <>
              <path d="M72 50 L62 16 L90 42 Z" fill={c.inner} stroke={OUT} strokeWidth="3.5" strokeLinejoin="round" />
              <path d="M128 50 L138 16 L110 42 Z" fill={c.inner} stroke={OUT} strokeWidth="3.5" strokeLinejoin="round" />
            </>
          )}

          {/* head */}
          <circle cx="100" cy="85" r="48" fill={c.body} stroke={OUT} strokeWidth="4" />
          {species === 'dragon' && <ellipse cx="100" cy="104" rx="26" ry="16" fill={c.belly} />}
          {species === 'cat' && (
            <path d="M86 40 Q90 50 88 58 M100 38 L100 56 M114 40 Q110 50 112 58" fill="none" stroke={c.dark} strokeWidth="4" strokeLinecap="round" />
          )}
          {species === 'panda' && (
            <>
              <ellipse cx="80" cy="86" rx="13" ry="16" fill={c.dark} transform="rotate(-25 80 86)" />
              <ellipse cx="120" cy="86" rx="13" ry="16" fill={c.dark} transform="rotate(25 120 86)" />
            </>
          )}

          {/* eyes */}
          {eyes}

          {/* cheeks, nose, mouth */}
          <circle cx="68" cy="102" r="7.5" fill="#ff8fa3" opacity=".5" />
          <circle cx="132" cy="102" r="7.5" fill="#ff8fa3" opacity=".5" />
          {species === 'dragon' ? (
            <>
              <circle cx="94" cy="98" r="2" fill={OUT} />
              <circle cx="106" cy="98" r="2" fill={OUT} />
            </>
          ) : (
            <path d="M95 96 L105 96 L100 102 Z" fill={species === 'panda' ? '#222' : '#ff7a94'} stroke={OUT} strokeWidth="1.5" strokeLinejoin="round" />
          )}
          {mood === 'happy' ? (
            <path d="M88 105 Q100 122 112 105 Z" fill="#ff6b81" stroke={OUT} strokeWidth="3" strokeLinejoin="round" />
          ) : mood === 'hungry' ? (
            <ellipse cx="100" cy="110" rx="5" ry="6.5" fill="#c94a5f" stroke={OUT} strokeWidth="2.5" />
          ) : mood === 'bored' ? (
            <path d="M92 110 Q96 107 100 110 Q104 113 108 110" fill="none" stroke={OUT} strokeWidth="3" strokeLinecap="round" />
          ) : (
            <path d="M91 106 Q100 114 109 106" fill="none" stroke={OUT} strokeWidth="3" strokeLinecap="round" />
          )}
          {species === 'cat' && (
            <path d="M66 98 L44 92 M66 104 L44 106 M134 98 L156 92 M134 104 L156 106" stroke={OUT} strokeWidth="2.5" strokeLinecap="round" />
          )}

          {/* clothes */}
          {(neck === 'neck-scarf' || neck === 'neck-bell') && (
            <path
              d="M62 116 Q100 150 138 116"
              fill="none"
              stroke={neck === 'neck-scarf' ? '#f0465f' : '#e53935'}
              strokeWidth={neck === 'neck-scarf' ? 12 : 6}
              strokeLinecap="round"
            />
          )}
          {neck !== 'neck-tie' && <Worn id={neck} slot="neck" />}
          <Worn id={wear?.face} slot="face" />
          {wear?.face === 'face-glasses' && eyes}
          <Worn id={wear?.hat} slot="hat" />
        </g>
      </g>
    </svg>
  )
}
