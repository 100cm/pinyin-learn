import { useEffect, type CSSProperties } from 'react'
import { zonesOf } from '../data/strokes'
import { sentenceTokens } from '../data/vocab'
import { speak } from '../lib/audio'
import { EMOJI_RE, picUrl } from '../lib/pic'
import { toneOf } from '../lib/pinyin'
import type { Opt, Question } from '../lib/questions'
import type { Session } from '../lib/session'
import { sfx, type SfxName } from '../lib/sfx'
import { Icon, Pic } from './art'
import { FourLine } from './FourLine'
import { Btn, Speaker } from './ui'

export type Variant = 'balloon' | 'fish' | 'mole' | 'tone' | 'blend' | 'picture' | 'read' | 'sort' | 'split' | 'grid' | 'story' | 'plain'

const BALLOON = ['#ff6b8b', '#4fb3ff', '#ffc93c', '#7ed957', '#b48cff']

/** The arcade games' own sound when the right target is hit (layered on the session's chime). */
const HIT: Partial<Record<Variant, SfxName>> = { balloon: 'pop', fish: 'splash', mole: 'bonk' }

/** What bursts out of the right option. */
const BURST: Partial<Record<Variant, string>> = { balloon: '💥', fish: '💦' }

/** Games whose targets show a wrong pick themselves (grey balloon, fish, mole ducking). */
const OWN_MISS: Variant[] = ['balloon', 'fish', 'mole']

/** A sticker on the question card so the games look different from each other. */
const DECO: Partial<Record<Question['kind'], string>> = {
  blend: '🪄',
  'u-rule': '🪄',
  'word-pic': '📖',
  sort: '🧺',
  grid: '📏',
  story: '📜',
}

const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

function Deco({ kind }: { kind: Question['kind'] }) {
  const e = DECO[kind]
  return e ? <Pic e={e} className="qv-deco" /> : null
}

/** A data picture. Story scenes hold several emoji ("🐶💨"): one picture each, side by side. */
function Scene({ e, className = '' }: { e: string; className?: string }) {
  const parts = e.match(EMOJI_RE) ?? []
  if (parts.length < 2) return <Pic e={e} className={className} />
  return (
    <span className={`${className} scene n${Math.min(parts.length, 3)}`}>
      {parts.map((p, i) => (
        <Pic key={i} e={p} />
      ))}
    </span>
  )
}

function choose(s: Session, q: Question, variant: Variant, key: string) {
  const hit = HIT[variant]
  if (hit && key === q.answer && s.phase === 'ask' && !s.wrong.includes(key)) sfx(hit)
  s.pick(key)
}

const TRACK: Record<number, string> = {
  1: 'M8 14 L92 14',
  2: 'M8 44 L92 10',
  3: 'M8 18 Q30 52 50 44 Q70 36 92 8',
  4: 'M8 8 L92 44',
}

function ToneTrack({ tone, ride }: { tone: number; ride: boolean }) {
  const d = TRACK[tone]
  // a new key remounts the SVG so the ride starts on a fresh animation timeline
  return (
    <svg key={ride ? 'ride' : 'idle'} className="tone-track" viewBox="0 0 100 52" aria-hidden="true">
      {d ? (
        <>
          <path d={d} className="rail" />
          <path d={d} className="rail-top" />
          {ride && (
            <g className="car">
              <animateMotion dur={reducedMotion() ? '0.01s' : '0.9s'} fill="freeze" path={d} rotate="auto" />
              <image href={picUrl('🚃')} x="-13" y="-22" width="26" height="26" />
            </g>
          )}
        </>
      ) : (
        <circle cx="50" cy="26" r="8" className="rail-dot" />
      )}
    </svg>
  )
}

function Stimulus({ q, s }: { q: Question; s: Session }) {
  const answered = s.phase === 'right' || s.phase === 'reveal'
  switch (q.kind) {
    case 'listen-letter':
    case 'listen-syllable':
    case 'listen-tone':
      return (
        <div className="qv-stim listen">
          <Speaker say={q.say} size="lg" label="再听一遍" />
          <span className="small muted">听不清？点喇叭再听</span>
        </div>
      )
    case 'letter-pic':
      return (
        <div className="qv-stim">
          <div className="qv-big py">{q.show.text}</div>
          <Speaker say={q.say} size="sm" />
        </div>
      )
    case 'pic-word':
      return (
        <div className="qv-stim">
          {q.show.emoji && (
            <div className="qv-pic">
              <Scene e={q.show.emoji} />
            </div>
          )}
          <div className="qv-hint zh">{q.show.hint}</div>
          <Speaker say={q.say} size="sm" />
        </div>
      )
    case 'word-pic':
      return (
        <div className="qv-stim">
          <Deco kind={q.kind} />
          <div className="qv-big py">{q.show.text}</div>
          {answered ? (
            <div className="qv-reveal zh">{q.show.reveal}</div>
          ) : (
            <span className="small muted">{s.wrong.length || s.heard ? '听一听提示再找找' : '先自己拼一拼、读一读，不会再点喇叭'}</span>
          )}
          <Speaker say={`{w:${q.answer}}`} size="sm" label={s.wrong.length || answered ? '听提示' : '听一听'} onPlay={s.listen} />
        </div>
      )
    case 'blend':
    case 'u-rule':
      return (
        <div className={`qv-stim${answered ? ' joined' : ''}`}>
          <Deco kind={q.kind} />
          <div className="qv-parts">
            {(q.show.parts ?? []).map((t, i) => (
              <span key={i} className="part-wrap">
                {i > 0 && <span className="plus">+</span>}
                <span className={`part py p${i}`}>{t}</span>
              </span>
            ))}
            <span className="plus">=</span>
            <span className="part py ans">{answered ? q.options.find((o) => o.key === q.answer)?.text : '?'}</span>
          </div>
          <Speaker say={q.say} size="sm" />
        </div>
      )
    case 'split-initial':
    case 'split-final':
      return (
        <div className="qv-stim">
          <div className="qv-big py">
            <Pic e="✂️" className="cut" />
            {q.show.text}
          </div>
          <Speaker say={q.say} size="sm" />
        </div>
      )
    case 'tone-mark':
      return (
        <div className="qv-stim">
          <div className="qv-big py">{q.show.text}</div>
          <span className="chip">{q.show.hint}</span>
          <Speaker say={q.say} size="sm" />
        </div>
      )
    case 'sort':
      return (
        <div className="qv-stim">
          <Deco kind={q.kind} />
          <div className="qv-big py sort-item">{q.show.text}</div>
          <Speaker say={q.say} size="sm" />
        </div>
      )
    case 'grid':
      return (
        <div className="qv-stim">
          <Deco kind={q.kind} />
          <div className="qv-big py">{q.show.text}</div>
          {answered ? <div className="qv-reveal">{q.show.reveal}</div> : <span className="small muted">看清它的个子：高的、矮的、还是长尾巴？</span>}
          <Speaker say={q.say} size="sm" />
        </div>
      )
    case 'story':
      return (
        <div className="qv-stim story">
          <Deco kind={q.kind} />
          <p className="story-line">
            {sentenceTokens(q.show.text ?? '').map((t, i) => (
              <span key={i} className="story-tok-wrap">
                <button type="button" className="story-tok py" data-sfx="none" onClick={() => void speak(`{${t.id}}`)}>
                  {t.text}
                </button>
                {t.punct && <span className="punct">{t.punct}</span>}
              </span>
            ))}
          </p>
          {answered ? <div className="qv-reveal zh">{q.show.reveal}</div> : <span className="small muted">自己读一读；不会的音节，点一下听一听</span>}
          <Speaker say={q.say} size="sm" label="听句子" onPlay={s.listen} />
        </div>
      )
  }
}

function OptionButton({ o, i, q, s, variant }: { o: Opt; i: number; q: Question; s: Session; variant: Variant }) {
  const isAns = o.key === q.answer
  const crossed = s.wrong.includes(o.key) || (s.phase === 'reveal' && s.chosen === o.key)
  const answered = s.phase === 'right' || s.phase === 'reveal'
  const state = crossed ? 'wrong' : answered && isAns ? (s.chosen === o.key ? 'right' : 'reveal') : answered ? 'dim' : ''
  const label = [o.text, o.sub].filter(Boolean).join(' ') || undefined
  const burst = state === 'right' && (
    <span className="burst" aria-hidden="true">
      <Pic e={BURST[variant] ?? '✨'} />
    </span>
  )
  return (
    <button
      type="button"
      className={`opt opt-${i} ${state}`}
      style={{ '--i': i, '--bc': BALLOON[i % BALLOON.length] } as CSSProperties}
      disabled={s.phase !== 'ask' || crossed}
      onClick={() => choose(s, q, variant, o.key)}
      aria-label={label ?? `选项 ${i + 1}`}
      data-sfx="none"
      data-burst="none"
      data-ok={window.__E2E__ && isAns ? '1' : undefined}
    >
      {variant === 'balloon' && <span className="balloon-body" aria-hidden="true" />}
      {variant === 'mole' && (
        <span className="mole" aria-hidden="true">
          <Pic e="🐹" className="mole-face" />
          {state === 'right' && (
            <>
              <Pic e="🔨" className="hammer" />
              <Pic e="💫" className="dizzy" />
              {burst}
            </>
          )}
        </span>
      )}
      {variant === 'tone' && <ToneTrack tone={toneOf(o.key)} ride={state === 'right'} />}
      {q.kind === 'grid' && (
        <FourLine
          text={q.show.text ?? ''}
          dy={o.dy ?? 0}
          height={120}
          zones={isAns && answered ? [...(q.show.text ?? '')].flatMap(zonesOf) : undefined}
          label={`选项 ${i + 1}`}
        />
      )}
      {o.emoji && <Scene e={o.emoji} className="opt-pic" />}
      {o.text && <span className="opt-text py">{o.text}</span>}
      {o.sub && <span className="opt-sub">{o.sub}</span>}
      {state === 'wrong' && !OWN_MISS.includes(variant) && (
        <span className="opt-x" aria-hidden="true">
          <Icon name="x-bold" />
        </span>
      )}
      {variant !== 'mole' && burst}
    </button>
  )
}

export function QuestionView({ s, variant = 'plain' }: { s: Session; variant?: Variant }) {
  const q = s.q
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!q || e.altKey || e.ctrlKey || e.metaKey) return
      const n = Number(e.key)
      if (n >= 1 && n <= q.options.length) choose(s, q, variant, q.options[n - 1].key)
      else if (e.key === ' ' || e.key === 'r') {
        e.preventDefault()
        s.replay()
      } else if (e.key === 'Enter' && s.phase === 'reveal') s.next()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [q, s, variant])
  if (!q) return null
  return (
    <div className={`qv qv-${variant} kind-${q.kind}`}>
      <div className="qv-top">
        <p className="qv-prompt">{q.prompt}</p>
        {s.again && <span className="chip warn">再来一次</span>}
      </div>
      <Stimulus q={q} s={s} />
      <div className="qv-opts" data-n={q.options.length} key={q.uid}>
        {q.options.map((o, i) => (
          <OptionButton key={o.key} o={o} i={i} q={q} s={s} variant={variant} />
        ))}
      </div>
      <div className="qv-foot">
        {s.phase === 'reveal' && (
          <Btn color="#2fb85a" size="lg" sound="tick" onClick={s.next} autoFocus>
            下一题
            <Icon name="arrow-right-bold" />
          </Btn>
        )}
        {s.phase === 'right' && (
          <div className="qv-good">
            <Pic e="🎉" />
            <span>{s.combo >= 3 ? `连对 ${s.combo} 题！` : '答对啦！'}</span>
          </div>
        )}
      </div>
    </div>
  )
}
