import { useEffect, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from 'react'
import { onSpeaking, speak, stopSpeech } from '../lib/audio'
import { sfx } from '../lib/sfx'

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  color?: string
  size?: 'sm' | 'md' | 'lg'
  /** Sound on press (default: tap). */
  sound?: Parameters<typeof sfx>[0] | null
}

export function Btn({ color, size = 'md', sound = 'tap', className = '', style, onClick, children, ...rest }: BtnProps) {
  return (
    <button
      type="button"
      {...rest}
      className={`btn btn-${size} ${className}`}
      style={{ ...(color ? ({ '--c': color } as CSSProperties) : null), ...style }}
      onClick={(e) => {
        if (sound) sfx(sound)
        onClick?.(e)
      }}
    >
      {children}
    </button>
  )
}

export function IconBtn({ label, className = '', onClick, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...rest}
      className={`icon-btn ${className}`}
      onClick={(e) => {
        sfx('tap')
        onClick?.(e)
      }}
    >
      {children}
    </button>
  )
}

export function Stars({ n, max = 3, size = 'md' }: { n: number; max?: number; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <span className={`stars stars-${size}`} aria-label={`${n} 颗星`}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={i < n ? 'star on' : 'star'}>
          ★
        </span>
      ))}
    </span>
  )
}

export function Bar({ value, max, color, label }: { value: number; max: number; color?: string; label?: string }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0
  return (
    <div className="bar" role="progressbar" aria-valuenow={Math.round(value)} aria-valuemax={max} aria-label={label}>
      <div className="bar-fill" style={{ width: `${pct}%`, background: color }} />
    </div>
  )
}

export function Modal({ onClose, children, className = '' }: { onClose?: () => void; children: ReactNode; className?: string }) {
  useEffect(() => {
    if (!onClose) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="modal-back" onClick={onClose}>
      <div className={`modal ${className}`} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        {onClose && (
          <button type="button" className="modal-x" aria-label="关闭" onClick={onClose}>
            ✕
          </button>
        )}
        {children}
      </div>
    </div>
  )
}

/** True while this component's speech is playing. */
export function useSpeakingAny(): boolean {
  const [on, setOn] = useState(false)
  useEffect(() => onSpeaking(setOn), [])
  return on
}

/** Speak and remember that *we* started it, so only this button animates. */
export function useSpeaker() {
  const [playing, setPlaying] = useState(false)
  useEffect(() => () => setPlaying(false), [])
  const play = async (markup: string) => {
    setPlaying(true)
    const done = await speak(markup)
    setPlaying(false)
    return done
  }
  return { playing, play }
}

export function Speaker({
  say,
  size = 'md',
  label = '听一听',
  className = '',
  autoPlay = false,
}: {
  say: string
  size?: 'sm' | 'md' | 'lg'
  label?: string
  className?: string
  autoPlay?: boolean
}) {
  const { playing, play } = useSpeaker()
  useEffect(() => {
    if (!autoPlay) return
    const t = setTimeout(() => void play(say), 250)
    return () => {
      clearTimeout(t)
      stopSpeech()
    }
  }, [say, autoPlay])
  return (
    <button
      type="button"
      className={`speaker speaker-${size} ${playing ? 'playing' : ''} ${className}`}
      aria-label={label}
      title={label}
      onClick={(e) => {
        e.stopPropagation()
        void play(say)
      }}
    >
      <span className="speaker-icon">🔊</span>
    </button>
  )
}

export function Coins({ n, className = '' }: { n: number; className?: string }) {
  return (
    <span className={`coins ${className}`}>
      <span className="coin-icon">🪙</span>
      {n}
    </span>
  )
}

export function Page({ title, emoji, children, actions }: { title: string; emoji?: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="page">
      <header className="page-head">
        <h1>
          {emoji && <span className="page-emoji">{emoji}</span>}
          {title}
        </h1>
        {actions && <div className="page-actions">{actions}</div>}
      </header>
      {children}
    </div>
  )
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: ReactNode }[]; value: T; onChange: (id: T) => void }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={t.id === value}
          className={t.id === value ? 'tab on' : 'tab'}
          onClick={() => {
            sfx('tap')
            onChange(t.id)
          }}
        >
          {t.label}
        </button>
      ))}
    </div>
  )
}
