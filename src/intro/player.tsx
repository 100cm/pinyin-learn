import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Activity } from '../components/Activity'
import { Icon, Pic, Tile } from '../components/art'
import { Btn, Coins, Stars } from '../components/ui'
import { INTRO_IDS, INTRO_META, type IntroId } from '../data/intro'
import { speak, stopSpeech } from '../lib/audio'
import { go } from '../lib/router'
import { sfx } from '../lib/sfx'
import { splitMarkup } from '../lib/speech'
import { act } from '../store/game'
import { completeIntro } from '../store/logic'
import { FINISH_SAY, QUIZ, type Line } from './content'
import { Markup } from './kit'
import { LESSONS } from './lessons'
import type { Saying, StepApi, StepDef } from './types'
import { E2E, lineParts } from './util'

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const hasText = (markup: string) => splitMarkup(markup).some((p) => p.t === 'text')

interface Result {
  coins: number
  all: boolean
  stars: number
}

/** One lesson of the starter course, step by step, then a little finish card. */
export function LessonPlayer({ id }: { id: IntroId }) {
  const steps = LESSONS[id]
  const meta = INTRO_META.find((m) => m.id === id)!
  const [i, setI] = useState(0)
  const [result, setResult] = useState<Result | null>(null)
  const score = useRef({ right: 0, asked: 0 })

  const next = () => {
    if (i < steps.length - 1) return setI(i + 1)
    const r = act((p, fx) => ({ coins: completeIntro(p, fx, id), all: INTRO_IDS.every((x) => p.intro.includes(x)) }))
    const { right, asked } = score.current
    const stars = id === 'quiz' ? (right >= asked ? 3 : right >= asked - 2 ? 2 : 1) : 3
    setResult({ ...r, stars })
  }

  return (
    <Activity
      title={meta.title}
      emoji={meta.emoji}
      value={result ? steps.length : i}
      max={steps.length}
      onExit={() => go('/intro')}
      confirmExit={false}
      className={`ix-play ix-l-${id}`}
      bg={`linear-gradient(180deg, color-mix(in srgb, ${meta.color} 12%, #fffaf1) 0%, #fffaf1 55%)`}
    >
      {result ? (
        <Finish id={id} result={result} />
      ) : (
        <Step
          key={i}
          def={steps[i]}
          color={meta.color}
          onNext={next}
          onAnswer={(right) => {
            score.current.asked++
            if (right) score.current.right++
          }}
        />
      )}
    </Activity>
  )
}

function Step({ def, color, onNext, onAnswer }: { def: StepDef; color: string; onNext: () => void; onAnswer: (right: boolean) => void }) {
  const kind = def.kind ?? 'read'
  const introLen = lineParts(def.say).length
  const [now, setNow] = useState<Saying | null>(null)
  const [bubble, setBubble] = useState<{ line: Line; tag: string }>({ line: def.say, tag: 'intro' })
  const [reached, setReached] = useState(-1)
  const [heard, setHeard] = useState(false)
  const [isDone, setDone] = useState(false)
  const [timeOk, setTimeOk] = useState(false)
  const [nudge, setNudge] = useState(0)
  const run = useRef(0)
  const cur = useRef<string | null>(null)
  const answered = useRef(false)

  const introOver = useCallback(() => {
    setReached((r) => Math.max(r, introLen))
    setHeard(true)
  }, [introLen])

  const say = useCallback(
    async (line: Line, tag = 'say') => {
      // a tap that interrupts the step's own line counts as having listened
      if (cur.current === 'intro' && tag !== 'intro') introOver()
      const my = ++run.current
      cur.current = tag
      const parts = lineParts(line)
      if (parts.some(hasText)) setBubble({ line, tag })
      let ok = true
      for (let k = 0; k < parts.length && ok; k++) {
        setNow({ tag, seg: k })
        if (tag === 'intro') setReached((r) => Math.max(r, k))
        ok = await speak(parts[k])
        if (my !== run.current) return false
        if (ok && k < parts.length - 1) {
          await sleep(200)
          if (my !== run.current) return false
        }
      }
      cur.current = null
      setNow(null)
      if (tag === 'intro') introOver()
      return ok
    },
    [introOver],
  )

  useEffect(() => {
    const t = setTimeout(() => void say(def.say, 'intro'), 350)
    const runs = run
    return () => {
      clearTimeout(t)
      runs.current++
      stopSpeech()
    }
  }, [say, def.say])

  // never trap a child: plain steps open after a while even without listening
  const fast = E2E()
  useEffect(() => {
    if (kind === 'check') return
    const t = setTimeout(() => setTimeOk(true), fast ? 300 : kind === 'read' ? 4000 : 12000)
    return () => clearTimeout(t)
  }, [kind, fast])
  useEffect(() => {
    if (kind !== 'do' || !heard) return
    const t = setTimeout(() => setTimeOk(true), fast ? 300 : 4000)
    return () => clearTimeout(t)
  }, [kind, heard, fast])
  const ready = isDone || (kind !== 'check' && (timeOk || (kind === 'read' && heard)))

  const api: StepApi = {
    say,
    done: () => setDone(true),
    answer: (right) => {
      if (answered.current) return
      answered.current = true
      onAnswer(right)
    },
    now,
    reached,
    isDone,
    nudge,
  }

  const parts = lineParts(bubble.line)
  const secret = !!def.secret && !isDone
  const View = def.View

  // the bubble may grow with a longer answer line but never shrinks back, so the stage doesn't bounce
  const bubbleRef = useRef<HTMLParagraphElement>(null)
  const tallest = useRef(0)
  useLayoutEffect(() => {
    const el = bubbleRef.current
    if (!el) return
    tallest.current = Math.max(tallest.current, el.offsetHeight)
    el.style.minHeight = `${tallest.current}px`
  }, [bubble])
  useEffect(() => {
    const reset = () => {
      tallest.current = 0
      if (bubbleRef.current) bubbleRef.current.style.minHeight = ''
    }
    addEventListener('resize', reset)
    return () => removeEventListener('resize', reset)
  }, [])

  return (
    <div className={`ix-step ix-s-${def.id} ix-k-${kind}`}>
      <div className="ix-guide">
        <span className={now ? 'ix-panda talking' : 'ix-panda'} aria-hidden="true">
          <Pic e="🐼" />
        </span>
        <p className="ix-bubble" aria-live="polite" ref={bubbleRef}>
          <span className="ix-says">
            {parts.map((t, k) => (
              <span key={`${bubble.tag}${k}`} className={now && now.tag === bubble.tag && now.seg === k ? 'ix-say now' : 'ix-say'}>
                {k > 0 && ' '}
                <Markup text={t} secret={secret} chunk />
              </span>
            ))}
          </span>
        </p>
        <button
          type="button"
          className={`speaker speaker-md ix-replay ${now?.tag === 'intro' ? 'playing' : ''}`}
          aria-label="再听一遍"
          title="再听一遍"
          data-sfx="none"
          onClick={() => void say(def.say, 'intro')}
        >
          <span className="speaker-icon">
            <Icon name="speaker-high-fill" />
          </span>
        </button>
      </div>
      <div className="ix-stage">
        <View api={api} />
      </div>
      <div className="ix-foot">
        <Btn
          size="lg"
          color={ready ? color : '#c9bba6'}
          className={ready ? 'ix-next ready' : 'ix-next wait'}
          sound={ready ? 'tick' : null}
          aria-disabled={ready ? undefined : true}
          onClick={() => {
            if (ready) return onNext()
            setNudge((n) => n + 1)
            void say(def.say, 'intro')
          }}
        >
          继续
          <Icon name="arrow-right-bold" />
        </Btn>
      </div>
    </div>
  )
}

function Finish({ id, result }: { id: IntroId; result: Result }) {
  const k = INTRO_IDS.indexOf(id)
  const meta = INTRO_META[k]
  const next = INTRO_META[k + 1]
  const quiz = id === 'quiz'
  const { coins, all, stars } = result
  useEffect(() => {
    sfx('win')
    const tc = coins ? setTimeout(() => sfx('coin'), 900) : undefined
    const lines = [
      quiz ? (stars >= 3 ? QUIZ.score.say3 : stars >= 2 ? QUIZ.score.say2 : QUIZ.score.say1) : FINISH_SAY.sayDone,
      coins ? FINISH_SAY.sayCoins : '',
      all ? FINISH_SAY.sayAll : '',
    ]
    const ts = setTimeout(() => void speak(lines.filter(Boolean).join(' ')), 600)
    return () => {
      clearTimeout(tc)
      clearTimeout(ts)
      stopSpeech()
    }
  }, [coins, all, stars, quiz])
  return (
    <div className="ix-finish">
      <div className="ix-finish-art" aria-hidden="true">
        <span className="ix-finish-ray" />
        <Tile tone={meta.tone} className="ix-finish-tile">
          <Pic e={meta.emoji} />
        </Tile>
        <Pic e="🐼" className="ix-finish-panda" />
      </div>
      <h2>{quiz ? '小测验完成！' : `第${k + 1}课 学完啦！`}</h2>
      <Stars n={stars} size="lg" />
      {all && (
        <p className="ix-finish-all">
          <Pic e="🎓" />
          你已经认识拼音啦！
        </p>
      )}
      {coins > 0 && (
        <div className="ix-earned">
          <span className="chip">
            <span className="ix-plus">+</span>
            <Coins n={coins} />
          </span>
          <span className="chip">
            <Pic e="🐾" />
            宠物经验 +3
          </span>
        </div>
      )}
      <div className="ix-finish-actions">
        {next && (
          <Btn size="lg" color={next.color} sound="nav" onClick={() => go(`/intro/${next.id}`)}>
            <Pic e={next.emoji} />
            下一课
          </Btn>
        )}
        <Btn size="lg" className={next ? 'ghost' : undefined} color={next ? undefined : meta.color} sound="nav" onClick={() => go('/intro')}>
          完成
        </Btn>
      </div>
    </div>
  )
}
