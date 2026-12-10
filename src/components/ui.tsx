import { useEffect, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from 'react'
import { onSpeaking, speak, stopSpeech } from '../lib/audio'
import { sfx, type SfxName } from '../lib/sfx'
import { Icon, Pic } from './art'

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  color?: string
  size?: 'sm' | 'md' | 'lg'
  /** Sound on press (default: the soft tap from lib/feedback; null = silent). */
  sound?: SfxName | null
}

export function Btn({ color, size = 'md', sound, className = '', style, children, ...rest }: BtnProps) {
  return (
    <button
      type="button"
      data-sfx={sound === null ? 'none' : sound}
      {...rest}
      className={`btn btn-${size} ${className}`}
      style={{ ...(color ? ({ '--c': color } as CSSProperties) : null), ...style }}
    >
      {children}
    </button>
  )
}

export function IconBtn({ label, className = '', children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button type="button" aria-label={label} title={label} {...rest} className={`icon-btn ${className}`}>
      {children}
    </button>
  )
}

export function Stars({ n, max = 3, size = 'md' }: { n: number; max?: number; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <span className={`stars stars-${size}`} aria-label={`${n} 颗星`} role="img">
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={i < n ? 'star on' : 'star'}>
          <Icon name="star-fill" />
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

export function Modal({
  onClose,
  children,
  className = '',
  quiet = false,
}: {
  onClose?: () => void
  children: ReactNode
  className?: string
  /** No "open" chime (for overlays that play their own fanfare). */
  quiet?: boolean
}) {
  useEffect(() => {
    if (!quiet) sfx('open', { weak: true })
  }, [])
  useEffect(() => {
    if (!onClose) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      sfx('close', { weak: true })
      onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div
      className="modal-back"
      onClick={
        onClose &&
        (() => {
          sfx('close', { weak: true })
          onClose()
        })
      }
    >
      <div className={`modal ${className}`} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        {onClose && (
          <button type="button" className="modal-x" aria-label="关闭" onClick={onClose} data-sfx="close">
            <Icon name="x-bold" />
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
  onPlay,
}: {
  say: string
  size?: 'sm' | 'md' | 'lg'
  label?: string
  className?: string
  autoPlay?: boolean
  /** Called when the child taps it. */
  onPlay?: () => void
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
      data-sfx="none"
      onClick={(e) => {
        e.stopPropagation()
        onPlay?.()
        void play(say)
      }}
    >
      <span className="speaker-icon">
        <Icon name="speaker-high-fill" />
      </span>
    </button>
  )
}

export function Coins({ n, className = '' }: { n: number; className?: string }) {
  return (
    <span className={`coins ${className}`}>
      <Pic e="🪙" className="coin-icon" />
      {n}
    </span>
  )
}

export function Page({ title, emoji, children, actions }: { title: string; emoji?: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="page">
      <header className="page-head">
        <h1>
          {emoji && <Pic e={emoji} className="page-emoji" />}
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
          onClick={() => onChange(t.id)}
        >
          {t.label}
        </button>
      ))}
    </div>
  )
}
