import { useState } from 'react'
import { Pic } from '../../components/art'
import { sylText } from '../../lib/items'
import { sfx } from '../../lib/sfx'
import { BlockCheck } from '../common'
import { PARTS } from '../content'
import { Block, Hand, Syl, Tap, ToneMark } from '../kit'
import type { StepApi } from '../types'
import { partsOf, TONE_NAME } from '../util'

type P = { api: StepApi }

const introSeg = (api: StepApi) => (api.now?.tag === 'intro' ? api.now.seg : -1)

export function SylStep({ api }: P) {
  const { word } = PARTS.syl
  const seg = introSeg(api)
  return (
    <div className="ix-sylstep">
      <span className="ix-big-pic" aria-hidden="true">
        <Pic e={word.pic ?? ''} />
      </span>
      <Tap className={seg === 1 || api.now?.tag === 'syl' ? 'ix-sylcard on' : 'ix-sylcard'} label={sylText(word.id)} onTap={() => void api.say(word.say, 'syl')}>
        <Syl id={word.id} className="ix-xl" />
        <span className="ix-hz">{word.hz}</span>
      </Tap>
      <span className={api.reached >= 0 ? 'ix-tag syl on' : 'ix-tag syl'}>音节</span>
    </div>
  )
}

export function Split({ api }: P) {
  const s = PARTS.split
  const w = s.word
  const { ini, fin } = partsOf(w)
  const [open, setOpen] = useState(false)
  const [told, setTold] = useState(false)
  const seg = api.now?.tag === 'split' ? api.now.seg : -1
  if (!open) {
    return (
      <div className="ix-split">
        <Tap
          className="ix-split-whole"
          label={sylText(w.id)}
          onTap={() => {
            sfx('pop')
            setOpen(true)
            api.done()
            void api.say(s.sayAfter, 'split').then(() => setTold(true))
          }}
        >
          <Block kind="plain">
            <Syl id={w.id} className="ix-xl" />
          </Block>
          {(api.reached >= 1 || api.nudge > 0) && <Hand className="at-center" />}
        </Tap>
      </div>
    )
  }
  return (
    <div className="ix-split open">
      <Tap className={seg === 0 || api.now?.tag === 'ini' ? 'ix-part lit' : 'ix-part'} label={`声母 ${ini}`} onTap={() => void api.say(w.sayIni, 'ini')}>
        <Block kind="ini" label="声母" className="ix-xl">
          <Syl text={ini} ini={false} />
        </Block>
      </Tap>
      <Tap className={seg === 1 || api.now?.tag === 'fin' ? 'ix-part lit' : 'ix-part'} label={`韵母 ${fin}`} onTap={() => void api.say(w.sayFin, 'fin')}>
        <Block kind="fin" label={told || seg >= 1 ? '韵母' : undefined} className="ix-xl">
          <Syl text={fin} ini={false} />
        </Block>
      </Tap>
    </div>
  )
}

export function Hat({ api }: P) {
  const h = PARTS.hat
  const [tone, setTone] = useState(1)
  const [taps, setTaps] = useState(0)
  const seg = introSeg(api)
  const pick = (t: number) => {
    setTone(t)
    setTaps((n) => n + 1)
    api.done()
    const word = h.tones[t - 1]
    void api.say(taps ? word.say : [word.say, h.sayAfter], 'hat')
  }
  return (
    <div className="ix-hatstep">
      <Tap className={seg === 0 ? 'ix-hat-big fin-on' : 'ix-hat-big'} label={sylText(h.tones[tone - 1].id)} onTap={() => pick((tone % 4) + 1)}>
        <Syl key={tone} id={h.tones[tone - 1].id} color className="ix-xl" hatTag="声调" hatLit={seg >= 1 || taps > 0} />
        {!taps && (api.reached >= 2 || api.nudge > 0) && <Hand className="at-hat" />}
      </Tap>
      <div className="ix-hatrow">
        {([1, 2, 3, 4] as const).map((t) => (
          <button
            key={t}
            type="button"
            className={t === tone ? 'ix-hatbtn on' : 'ix-hatbtn'}
            aria-label={TONE_NAME[t]}
            aria-pressed={t === tone}
            data-sfx="none"
            onClick={() => pick(t)}
          >
            <ToneMark tone={t} />
          </button>
        ))}
      </div>
    </div>
  )
}

export function More({ api }: P) {
  const { words } = PARTS.more
  const [open, setOpen] = useState<string[]>([])
  return (
    <div className="ix-cards n3 ix-more">
      {words.map((w, k) => {
        const isOpen = open.includes(w.id)
        const seg = api.now?.tag === w.id ? api.now.seg : -1
        const { ini, fin } = partsOf(w)
        return (
          <Tap
            key={w.id}
            className={`ix-card ${seg >= 0 ? 'on' : ''} ${isOpen ? 'seen' : ''}`}
            label={sylText(w.id)}
            onTap={() => {
              if (!isOpen) {
                sfx('pop')
                const now = [...open, w.id]
                setOpen(now)
                if (now.length >= words.length) api.done()
              }
              void api.say([w.sayIni, w.sayFin, `{${w.id}}`], w.id)
            }}
          >
            <span className="ix-card-pic on" aria-hidden="true">
              <Pic e={w.pic ?? ''} />
            </span>
            {isOpen ? (
              <span className="ix-duo">
                <Block kind="ini" className={seg === 0 ? 'lit' : ''}>
                  <Syl text={ini} ini={false} />
                </Block>
                <Block kind="fin" className={seg === 1 ? 'lit' : ''}>
                  <Syl text={fin} ini={false} />
                </Block>
              </span>
            ) : (
              <Block kind="plain">
                <Syl id={w.id} />
              </Block>
            )}
            <span className="ix-hz">{w.hz}</span>
            {k === 0 && !open.length && (api.reached >= 1 || api.nudge > 0) && <Hand className="at-top" />}
          </Tap>
        )
      })}
    </div>
  )
}

export function Check1({ api }: P) {
  const c = PARTS.check1
  return <BlockCheck api={api} word={c.word} want="ini" sayRight={c.sayRight} sayWrong={c.sayWrong} />
}

export function Check2({ api }: P) {
  const c = PARTS.check2
  return <BlockCheck api={api} word={c.word} want="fin" sayRight={c.sayRight} sayWrong={c.sayWrong} />
}

export function Peek({ api }: P) {
  const p = PARTS.peek
  const seg = introSeg(api)
  const panels = [
    { kind: 'ini', name: '声母', items: p.initials, on: seg === 0 },
    { kind: 'fin', name: '韵母', items: p.finals, on: seg === 1 },
  ] as const
  return (
    <div className="ix-peek">
      {panels.map((x) => (
        <div key={x.kind} className={`ix-panel ${x.kind} ${x.on ? 'on' : ''}`}>
          <span className="ix-panel-head">
            {x.name}
            <b>{x.items.length}</b>
          </span>
          <span className="ix-chips">
            {x.items.map((l) => (
              <Tap key={l.id} className={api.now?.tag === `${x.kind}-${l.id}` ? 'ix-chip on' : 'ix-chip'} label={l.id} onTap={() => void api.say(l.say, `${x.kind}-${l.id}`)}>
                <span className="py">{l.id}</span>
              </Tap>
            ))}
          </span>
        </div>
      ))}
    </div>
  )
}

export function Whole({ api }: P) {
  const { words } = PARTS.whole
  return (
    <div className="ix-whole">
      <span className={api.reached >= 1 ? 'ix-tag whole on' : 'ix-tag whole'}>整体认读音节</span>
      <div className="ix-whole-row">
        {words.map((x) => (
          <Tap key={x.id} className={api.now?.tag === x.id ? 'ix-part lit' : 'ix-part'} label={sylText(x.id)} onTap={() => void api.say(x.say, x.id)}>
            <Block kind="whole">
              <Syl id={x.id} />
            </Block>
          </Tap>
        ))}
      </div>
    </div>
  )
}

export function Bye({ api }: P) {
  const { word } = PARTS.bye
  const { ini, fin } = partsOf(word)
  const seg = introSeg(api)
  return (
    <Tap className="ix-anatomy" label={sylText(word.id)} onTap={() => void api.say(word.say, 'word')}>
      <Block kind="ini" label="声母" className={seg === 0 ? 'ix-xl lit' : 'ix-xl'}>
        <Syl text={ini} ini={false} />
      </Block>
      <Block kind="fin" label="韵母" className={seg === 0 ? 'ix-xl lit' : 'ix-xl'}>
        <Syl text={fin} ini={false} hatTag="声调" hatLit={seg === 1} />
      </Block>
    </Tap>
  )
}
