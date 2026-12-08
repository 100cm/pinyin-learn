import { useEffect, type CSSProperties } from 'react'
import { zonesOf } from '../data/strokes'
import { sentenceTokens } from '../data/vocab'
import { speak } from '../lib/audio'
import { toneOf } from '../lib/pinyin'
import type { Opt, Question } from '../lib/questions'
import type { Session } from '../lib/session'
import { FourLine } from './FourLine'
import { Btn, Speaker } from './ui'

export type Variant = 'balloon' | 'fish' | 'mole' | 'tone' | 'blend' | 'picture' | 'read' | 'sort' | 'split' | 'grid' | 'story' | 'plain'

const BALLOON = ['#ff6b8b', '#4fb3ff', '#ffc93c', '#7ed957', '#b48cff']

const TRACK: Record<number, string> = {
  1: 'M8 14 L92 14',
  2: 'M8 44 L92 10',
  3: 'M8 18 Q30 52 50 44 Q70 36 92 8',
  4: 'M8 8 L92 44',
}

function ToneTrack({ tone, ride }: { tone: number; ride: boolean }) {
  const d = TRACK[tone]
  return (
    <svg className="tone-track" viewBox="0 0 100 52" aria-hidden="true">
      {d ? (
        <>
          <path d={d} className="rail" />
          <path d={d} className="rail-top" />
          {ride && (
            <text fontSize="20" textAnchor="middle" dominantBaseline="central">
              🚃
              <animateMotion dur="0.9s" fill="freeze" path={d} rotate="auto" />
            </text>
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
          <div className="qv-pic emoji">{q.show.emoji}</div>
          <div className="qv-hint zh">{q.show.hint}</div>
          <Speaker say={q.say} size="sm" />
        </div>
      )
    case 'word-pic':
      return (
        <div className="qv-stim">
          <div className="qv-big py">{q.show.text}</div>
          {answered ? (
            <div className="qv-reveal zh">{q.show.reveal}</div>
          ) : (
            <span className="small muted">{s.wrong.length ? '听一听提示再找找' : '自己拼一拼，读一读'}</span>
          )}
          {(s.wrong.length > 0 || answered) && <Speaker say={`{w:${q.answer}}`} size="sm" label="听提示" />}
        </div>
      )
    case 'blend':
    case 'u-rule':
      return (
        <div className={`qv-stim${answered ? ' joined' : ''}`}>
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
            <span className="cut">✂️</span>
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
          <div className="qv-big py sort-item">{q.show.text}</div>
          <Speaker say={q.say} size="sm" />
        </div>
      )
    case 'grid':
      return (
        <div className="qv-stim">
          <div className="qv-big py">{q.show.text}</div>
          {answered ? <div className="qv-reveal">{q.show.reveal}</div> : <span className="small muted">看清它的个子：高的、矮的、还是长尾巴？</span>}
          <Speaker say={q.say} size="sm" />
        </div>
      )
    case 'story':
      return (
        <div className="qv-stim story">
          <p className="story-line">
            {sentenceTokens(q.show.text ?? '').map((t, i) => (
              <span key={i} className="story-tok-wrap">
                <button type="button" className="story-tok py" onClick={() => void speak(`{${t.id}}`)}>
                  {t.text}
                </button>
                {t.punct && <span className="punct">{t.punct}</span>}
              </span>
            ))}
          </p>
          {answered ? <div className="qv-reveal zh">{q.show.reveal}</div> : <span className="small muted">自己读一读；不会的音节，点一下听一听</span>}
          {(s.wrong.length > 0 || answered) && <Speaker say={q.say} size="sm" label="听句子" />}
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
  return (
    <button
      type="button"
      className={`opt opt-${i} ${state}`}
      style={{ '--i': i, '--bc': BALLOON[i % BALLOON.length] } as CSSProperties}
      disabled={s.phase !== 'ask' || crossed}
      onClick={() => s.pick(o.key)}
      aria-label={label}
      data-ok={window.__E2E__ && isAns ? '1' : undefined}
    >
      {variant === 'mole' && (
        <span className="mole" aria-hidden="true">
          🐹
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
      {o.emoji && <span className="opt-emoji emoji">{o.emoji}</span>}
      {o.text && <span className="opt-text py">{o.text}</span>}
      {o.sub && <span className="opt-sub">{o.sub}</span>}
      {state === 'right' && (
        <span className="burst" aria-hidden="true">
          {variant === 'balloon' ? '💥' : '✨'}
        </span>
      )}
    </button>
  )
}

export function QuestionView({ s, variant = 'plain' }: { s: Session; variant?: Variant }) {
  const q = s.q
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!q || e.altKey || e.ctrlKey || e.metaKey) return
      const n = Number(e.key)
      if (n >= 1 && n <= q.options.length) s.pick(q.options[n - 1].key)
      else if (e.key === ' ' || e.key === 'r') {
        e.preventDefault()
        s.replay()
      } else if (e.key === 'Enter' && s.phase === 'reveal') s.next()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [q, s])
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
          <Btn color="#2fb85a" size="lg" onClick={s.next} autoFocus>
            下一题 ➜
          </Btn>
        )}
        {s.phase === 'right' && <div className="qv-good">{s.combo >= 3 ? `连对 ${s.combo} 题！` : '答对啦！'}</div>}
      </div>
    </div>
  )
}
