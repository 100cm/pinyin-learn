import { useEffect, useState, type CSSProperties } from 'react'
import { Icon, Pic, Tile } from '../components/art'
import { Btn, Page, Speaker } from '../components/ui'
import { INTRO_IDS, INTRO_META, isIntroId } from '../data/intro'
import { speak } from '../lib/audio'
import { go } from '../lib/router'
import { sfx } from '../lib/sfx'
import { useProfile } from '../store/game'
import { toast, useUi } from '../store/ui'
import { LIST_SAY } from './content'
import { Markup } from './kit'
import { LessonPlayer } from './player'
import { lessonOpen } from './util'

/** 认识拼音: lesson list (`/intro`) and a single lesson (`/intro/<id>`). */
export function Intro({ lesson }: { lesson?: string }) {
  return lesson === undefined ? <LessonList /> : <LessonRoute id={lesson} />
}

function LessonRoute({ id }: { id: string }) {
  const p = useProfile()
  const ok = isIntroId(id) && lessonOpen(p.intro, p.settings.unlockAll, INTRO_IDS, INTRO_IDS.indexOf(id))
  useEffect(() => {
    if (!ok) go('/intro', true)
  }, [ok])
  return ok ? <LessonPlayer id={id} /> : null
}

function LessonList() {
  const p = useProfile()
  const unlockAll = p.settings.unlockAll
  const done = INTRO_IDS.filter((id) => p.intro.includes(id)).length
  const all = done === INTRO_IDS.length
  const nextK = INTRO_IDS.findIndex((id) => !p.intro.includes(id))
  const next = nextK >= 0 ? INTRO_META[nextK] : null
  const hello = done === 0 ? LIST_SAY.sayHello : all ? LIST_SAY.sayAll : LIST_SAY.sayBack
  // an achievement celebration is about to speak: let it
  const [auto] = useState(() => useUi.getState().queue.length === 0)
  const [wiggle, setWiggle] = useState<{ k: number; n: number } | null>(null)

  return (
    <Page title="认识拼音" emoji="🔑">
      <section className="ix-hero">
        <span className="ix-hero-panda" aria-hidden="true">
          <Pic e="🐼" />
        </span>
        <div className="ix-hero-main">
          <p className="ix-hero-say">
            <span>
              <Markup text={hello} chunk />
            </span>
            <Speaker say={hello} autoPlay={auto} label="再听一遍" className="ix-hero-speaker" />
          </p>
          <div className="ix-hero-line">
            <span className="ix-dots" aria-hidden="true">
              {INTRO_META.map((m) => (
                <span key={m.id} className={p.intro.includes(m.id) ? 'on' : m.id === next?.id ? 'next' : ''} style={{ '--c': m.color } as CSSProperties} />
              ))}
            </span>
            <b className="ix-count">
              已学 {done}/{INTRO_IDS.length}
            </b>
          </div>
          {next ? (
            <Btn size="lg" color={next.color} sound="nav" className="ix-hero-go" onClick={() => go(`/intro/${next.id}`)}>
              <Pic e={next.emoji} />
              {done === 0 ? '开始第一课' : '继续学习'}
            </Btn>
          ) : (
            <span className="ix-hero-done">
              <Pic e="🎓" />
              全部学完啦！
            </span>
          )}
        </div>
      </section>

      <ol className="ix-lessons">
        {INTRO_META.map((m, k) => {
          const isDone = p.intro.includes(m.id)
          const open = lessonOpen(p.intro, unlockAll, INTRO_IDS, k)
          const state = isDone ? 'done' : m.id === next?.id ? 'next' : open ? 'open' : 'locked'
          const label = `第${k + 1}课 ${m.title}${isDone ? '，已学完' : open ? '' : '，还没解锁'}`
          const shaking = wiggle?.k === k
          return (
            <li key={m.id} className={state}>
              <button
                key={shaking ? wiggle.n : 0}
                type="button"
                className={`ix-lesson ${state} ${shaking ? 'wiggle' : ''}`}
                style={{ '--c': m.color, '--i': k } as CSSProperties}
                aria-label={label}
                data-sfx={open ? 'nav' : 'none'}
                onClick={() => {
                  if (open) return go(`/intro/${m.id}`)
                  sfx('bonk')
                  setWiggle((w) => ({ k, n: (w?.n ?? 0) + 1 }))
                  toast('先学完前面的课')
                  void speak(LIST_SAY.sayLocked)
                }}
              >
                <span className="ix-lesson-num" aria-hidden="true">
                  {k + 1}
                </span>
                <Tile tone={open ? m.tone : 'plain'} className="ix-lesson-tile">
                  <Pic e={m.emoji} />
                </Tile>
                <span className="ix-lesson-text">
                  <span className="ix-lesson-title">{m.title}</span>
                  <span className="ix-lesson-desc">{m.desc}</span>
                </span>
                <span className="ix-lesson-state" aria-hidden="true">
                  {isDone ? <Icon name="check-circle-fill" /> : open ? <Icon name="play-fill" /> : <Icon name="lock-simple-fill" />}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </Page>
  )
}
