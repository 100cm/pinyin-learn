import { useState } from 'react'
import { Pic } from '../../components/art'
import { sylText } from '../../lib/items'
import { ToneCheck } from '../common'
import { TONES } from '../content'
import { Hand, Road, Syl, Tap, ToneMark, Trace } from '../kit'
import type { StepApi } from '../types'

type P = { api: StepApi }
type T4 = 1 | 2 | 3 | 4

const introSeg = (api: StepApi) => (api.now?.tag === 'intro' ? api.now.seg : -1)

/** Taps on a set of cards; `done` once every card was tapped. */
function useSeen(api: StepApi, total: number) {
  const [seen, setSeen] = useState<string[]>([])
  const see = (k: string) => {
    const now = seen.includes(k) ? seen : [...seen, k]
    setSeen(now)
    if (now.length >= total) api.done()
  }
  return { seen, see }
}

export function Hats({ api }: P) {
  const { marks } = TONES.hats
  const { seen, see } = useSeen(api, marks.length)
  const seg = introSeg(api)
  return (
    <div className={seg === 1 ? 'ix-cards n4 ix-tonetiles lit' : 'ix-cards n4 ix-tonetiles'}>
      {marks.map((m, k) => (
        <Tap
          key={m.tone}
          className={`ix-card ix-tonetile ${api.now?.tag === m.id ? 'on' : ''} ${seen.includes(m.id) ? 'seen' : ''}`}
          label={m.name}
          onTap={() => {
            see(m.id)
            void api.say(m.say, m.id)
          }}
        >
          <ToneMark tone={m.tone} className="ix-tonetile-mark" />
          <span className="ix-tonetile-name">{m.name}</span>
          <Syl id={m.id} />
          {k === 0 && !seen.length && (api.reached >= 1 || api.nudge > 0) && <Hand className="at-top" />}
        </Tap>
      ))}
    </div>
  )
}

export function Mama({ api }: P) {
  const { words } = TONES.mama
  const { seen, see } = useSeen(api, words.length)
  return (
    <div className="ix-cards n4 ix-mama">
      {words.map((w, k) => (
        <Tap
          key={w.id}
          className={`ix-card ${api.now?.tag === w.id ? 'on' : ''} ${seen.includes(w.id) ? 'seen' : ''}`}
          label={`${sylText(w.id)} ${w.hz}`}
          onTap={() => {
            see(w.id)
            void api.say(w.say, w.id)
          }}
        >
          <span className="ix-card-pic on" aria-hidden="true">
            <Pic e={w.pic ?? ''} />
          </span>
          <Syl id={w.id} />
          <span className="ix-hz">{w.hz}</span>
          {k === 0 && !seen.length && (api.reached >= 1 || api.nudge > 0) && <Hand className="at-top" />}
        </Tap>
      ))}
    </div>
  )
}

export function Roads({ api }: P) {
  const { roads } = TONES.roads
  const { seen, see } = useSeen(api, roads.length)
  const [runs, setRuns] = useState([0, 0, 0, 0])
  return (
    <div className="ix-cards n4 ix-roads">
      {roads.map((r, k) => {
        const id = `r${r.tone}`
        return (
          <Tap
            key={id}
            className={`ix-card ix-roadcard ${api.now?.tag === id ? 'on' : ''} ${seen.includes(id) ? 'seen' : ''}`}
            label={r.name}
            onTap={() => {
              see(id)
              setRuns((xs) => xs.map((x, i) => (i === k ? x + 1 : x)))
              void api.say(r.say, id)
            }}
          >
            <Road tone={r.tone as T4} run={runs[k]} />
            <span className="ix-roadcard-name">{r.name}</span>
            {k === 0 && !seen.length && (api.reached >= 1 || api.nudge > 0) && <Hand className="at-center" />}
          </Tap>
        )
      })}
    </div>
  )
}

export function Rhyme({ api }: P) {
  const r = TONES.rhyme
  const seg = introSeg(api)
  return (
    <div className="ix-cards n4 ix-rhyme">
      {r.words.map((w, k) => {
        const tag = `y${k}`
        const on = seg === k + 1 || api.now?.tag === tag
        return (
          <Tap key={w} className={on ? 'ix-card ix-rhymecard on' : 'ix-card ix-rhymecard'} label={w} onTap={() => void api.say(r.say[k + 1], tag)}>
            <Trace tone={(k + 1) as T4} on={on} />
            <span className="ix-rhymecard-text">{w}</span>
          </Tap>
        )
      })}
    </div>
  )
}

export function Check1({ api }: P) {
  const c = TONES.check1
  return <ToneCheck api={api} word={c.word} tone={c.tone} sayRight={c.sayRight} sayWrong={c.sayWrong} />
}

export function Check2({ api }: P) {
  const c = TONES.check2
  return <ToneCheck api={api} word={c.word} tone={c.tone} sayRight={c.sayRight} sayWrong={c.sayWrong} />
}

export function Light({ api }: P) {
  const { words } = TONES.light
  const seg = introSeg(api)
  return (
    <div className="ix-cards n2 ix-light">
      {words.map((w, k) => {
        const [a, b] = w.id.split('_')
        return (
          <Tap
            key={w.id}
            className={api.now?.tag === w.id || (seg === 1 && k === 0) ? 'ix-card on' : 'ix-card'}
            label={w.hz ?? ''}
            onTap={() => void api.say(w.say, w.id)}
          >
            <span className="ix-card-pic on" aria-hidden="true">
              <Pic e={w.pic ?? ''} />
            </span>
            <span className="ix-light-py">
              <Syl id={a} />
              <Syl id={b} className="ix-light-syl" />
            </span>
            <span className="ix-hz">{w.hz}</span>
          </Tap>
        )
      })}
    </div>
  )
}

export function Bye({ api }: P) {
  const { marks } = TONES.hats
  return (
    <div className="ix-cards n4 ix-tonetiles ix-tonebye">
      {marks.map((m) => (
        <Tap key={m.tone} className={api.now?.tag === m.id ? 'ix-card ix-tonetile on' : 'ix-card ix-tonetile'} label={m.name} onTap={() => void api.say(m.say, m.id)}>
          <ToneMark tone={m.tone} className="ix-tonetile-mark" />
          <span className="ix-tonetile-name">{m.name}</span>
        </Tap>
      ))}
    </div>
  )
}
