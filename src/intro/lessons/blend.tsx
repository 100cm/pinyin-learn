import { useState } from 'react'
import { Pic } from '../../components/art'
import { sylText } from '../../lib/items'
import { sfx } from '../../lib/sfx'
import { BlendCheck } from '../common'
import { BLEND, type Parted } from '../content'
import { Block, Hand, Syl, Tap } from '../kit'
import type { StepApi } from '../types'
import { partsOf } from '../util'

type P = { api: StepApi }
/** 0 apart, 1 声母 sounding, 2 韵母 sounding, 3 bumped into one syllable. */
type Stage = 0 | 1 | 2 | 3

const introSeg = (api: StepApi) => (api.now?.tag === 'intro' ? api.now.seg : -1)
const pairLine = (w: Parted) => [w.sayIni, w.sayFin, `{${w.id}}`]

/** A blue 声母 card and a red 韵母 card that slide together and bump into a syllable. */
function Pair({
  word,
  stage,
  labels,
  armed = false,
  onIni,
  onFin,
  finKey,
  hand,
  showPic = false,
}: {
  word: Parted
  stage: Stage
  labels?: [string, string]
  armed?: boolean
  onIni?: () => void
  onFin?: () => void
  finKey?: number
  hand?: 'ini' | 'fin'
  showPic?: boolean
}) {
  const { ini, fin } = partsOf(word)
  const iniBlock = (
    <Block kind="ini" label={labels?.[0]} className="ix-xl">
      <Syl text={ini} ini={false} />
    </Block>
  )
  const finBlock = (
    <Block kind="fin" label={labels?.[1]} className="ix-xl">
      <Syl text={fin} ini={false} />
    </Block>
  )
  const iniCls = `ix-b-ini ${stage === 1 ? 'lit' : ''} ${armed ? 'armed' : ''}`
  const finCls = `ix-b-fin ${stage === 2 ? 'lit' : ''}`
  return (
    <div className={`ix-blend s${stage}`}>
      <div className="ix-blend-row">
        {onIni ? (
          <Tap className={iniCls} label={`声母 ${ini}`} onTap={onIni}>
            {iniBlock}
            {hand === 'ini' && <Hand className="at-center" />}
          </Tap>
        ) : (
          <span className={iniCls}>{iniBlock}</span>
        )}
        <span className="ix-boom" aria-hidden="true">
          <Pic e="💥" />
        </span>
        {onFin ? (
          <Tap key={finKey} className={finKey ? `${finCls} shake` : finCls} label={`韵母 ${fin}`} onTap={onFin}>
            {finBlock}
            {hand === 'fin' && <Hand className="at-center" />}
          </Tap>
        ) : (
          <span className={finCls}>{finBlock}</span>
        )}
      </div>
      <div className="ix-blend-out" aria-hidden={stage < 3}>
        {showPic && word.pic && <Pic e={word.pic} className="ix-blend-pic" />}
        <Syl id={word.id} color className="ix-xl" />
      </div>
    </div>
  )
}

export function Rhyme({ api }: P) {
  const word = BLEND.demo1.word
  const n = api.now
  const seg = introSeg(api)
  const stage: Stage = n?.tag === 'pair' ? ((n.seg + 1) as Stage) : seg === 2 || (seg < 0 && api.reached >= 2) ? 3 : 0
  const weigh = seg >= 1 || api.reached >= 2
  return (
    <Tap className={weigh ? 'ix-pairtap weigh' : 'ix-pairtap'} label={sylText(word.id)} onTap={() => void api.say(pairLine(word), 'pair')}>
      <Pair word={word} stage={stage} labels={weigh ? ['轻短', '重'] : undefined} />
    </Tap>
  )
}

function Demo({ api, word }: { api: StepApi; word: Parted }) {
  const n = api.now
  const seg = n?.tag === 'intro' ? n.seg : n?.tag === 'pair' ? n.seg + 1 : -1
  const stage: Stage = seg >= 1 ? (Math.min(seg, 3) as Stage) : seg < 0 && api.reached >= 3 ? 3 : 0
  return (
    <Tap className="ix-pairtap" label={sylText(word.id)} onTap={() => void api.say(pairLine(word), 'pair')}>
      <Pair word={word} stage={stage} labels={['声母', '韵母']} />
    </Tap>
  )
}

export function Demo1({ api }: P) {
  return <Demo api={api} word={BLEND.demo1.word} />
}

export function Demo2({ api }: P) {
  return <Demo api={api} word={BLEND.demo2.word} />
}

function You({ api, data }: { api: StepApi; data: typeof BLEND.you1 }) {
  const w = data.word
  const [step, setStep] = useState(0)
  const [miss, setMiss] = useState(0)
  const n = api.now
  let stage: Stage = 0
  if (step === 2) stage = n?.tag === 'blend' && n.seg === 0 ? 2 : n?.tag === 'pair' ? ((n.seg + 1) as Stage) : 3
  else if (n?.tag === 'ini') stage = 1
  const replay = () => void api.say(pairLine(w), 'pair')
  const showHand = api.reached >= 1 || api.nudge > 0
  return (
    <Pair
      word={w}
      stage={stage}
      labels={['声母', '韵母']}
      armed={step === 1}
      showPic
      finKey={miss}
      hand={step === 0 && showHand ? 'ini' : step === 1 ? 'fin' : undefined}
      onIni={() => {
        if (step === 2) return replay()
        if (step === 0) setStep(1)
        void api.say(w.sayIni, 'ini')
      }}
      onFin={() => {
        if (step === 2) return replay()
        if (step === 0) {
          sfx('bonk')
          setMiss((m) => m + 1)
          void api.say(data.sayOrder, 'order')
          return
        }
        setStep(2)
        api.done()
        void api.say([w.sayFin, data.sayAfter], 'blend')
      }}
    />
  )
}

export function You1({ api }: P) {
  return <You api={api} data={BLEND.you1} />
}

export function You2({ api }: P) {
  return <You api={api} data={BLEND.you2} />
}

export function Check1({ api }: P) {
  const c = BLEND.check1
  return <BlendCheck api={api} ini={c.ini} fin={c.fin} answer={c.answer} options={c.options} sayRight={c.sayRight} sayWrong={c.sayWrong} />
}

export function Check2({ api }: P) {
  const c = BLEND.check2
  return <BlendCheck api={api} ini={c.ini} fin={c.fin} answer={c.answer} options={c.options} sayRight={c.sayRight} sayWrong={c.sayWrong} />
}

export function Bye({ api }: P) {
  const { words } = BLEND.bye
  return (
    <div className="ix-train">
      <span className="ix-train-head" aria-hidden="true">
        <Pic e="🚂" />
      </span>
      {words.map((id) => (
        <Tap key={id} className={api.now?.tag === id ? 'ix-wagon on' : 'ix-wagon'} label={sylText(id)} onTap={() => void api.say(`{${id}}`, id)}>
          <Syl id={id} color />
        </Tap>
      ))}
    </div>
  )
}
