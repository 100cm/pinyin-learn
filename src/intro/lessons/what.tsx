import { useState } from 'react'
import { Icon, Pic } from '../../components/art'
import { sylText } from '../../lib/items'
import { sfx } from '../../lib/sfx'
import { WhichPinyin } from '../common'
import { WHAT } from '../content'
import { Block, Hand, Syl, Tap } from '../kit'
import type { StepApi } from '../types'

type P = { api: StepApi }

export function Hi({ api }: P) {
  const { sign } = WHAT.hi
  const lit = api.now?.tag === 'sign' || (api.now?.tag === 'intro' && api.now.seg === 1)
  return (
    <div className="ix-hi">
      <Tap className={lit ? 'ix-sign on' : 'ix-sign'} label="拼音" onTap={() => void api.say(sign.say, 'sign')}>
        <span className="ix-sign-py">
          {sign.ids.map((id) => (
            <Syl key={id} id={id} />
          ))}
        </span>
        <span className="ix-sign-hz">{sign.hz}</span>
      </Tap>
      <div className="ix-hi-scene" aria-hidden="true">
        <span className="ix-hi-panda">
          <Pic e="🐼" />
          <Pic e="👋" className="ix-hi-wave" />
        </span>
        <Pic e="🚇" className="ix-hi-train" />
      </div>
    </div>
  )
}

export function Mystery({ api }: P) {
  const m = WHAT.mystery
  const [taps, setTaps] = useState(0)
  return (
    <div className="ix-mystery">
      <Tap
        key={taps}
        className={taps ? 'ix-hz-card shake' : 'ix-hz-card'}
        label={m.hz}
        onTap={() => {
          sfx('bonk')
          setTaps((t) => t + 1)
          api.done()
          void api.say(m.sayTap, 'tap')
        }}
      >
        <span className="ix-hz ix-hz-big">{m.hz}</span>
        <span className="ix-hz-q" aria-hidden="true">
          <Pic e="❓" />
        </span>
        {taps > 0 && (
          <span className="ix-mute" aria-hidden="true">
            <Icon name="speaker-slash-fill" />
          </span>
        )}
        {!taps && (api.reached >= 1 || api.nudge > 0) && <Hand className="at-center" />}
      </Tap>
    </div>
  )
}

export function Magic({ api }: P) {
  const m = WHAT.magic
  const [open, setOpen] = useState(false)
  const lit = api.now?.tag === 'lu' && api.now.seg === 0
  return (
    <div className="ix-magic">
      <Tap
        className={open ? 'ix-hz-card with-py open' : 'ix-hz-card with-py'}
        label={sylText(m.word.id)}
        onTap={() => {
          setOpen(true)
          api.done()
          void api.say(m.sayAfter, 'lu')
        }}
      >
        <span className={lit ? 'ix-py-pop on' : 'ix-py-pop'}>
          <Syl id={m.word.id} />
          <span className="ix-horn" aria-hidden="true">
            <Icon name="speaker-high-fill" />
          </span>
        </span>
        <span className="ix-hz ix-hz-big">{m.word.hz}</span>
        {!open && (api.reached >= 1 || api.nudge > 0) && <Hand className="at-top" />}
      </Tap>
      <span className={open ? 'ix-reveal on' : 'ix-reveal'} aria-hidden="true">
        <Pic e="🦌" />
      </span>
    </div>
  )
}

export function Horn({ api }: P) {
  const { words } = WHAT.horn
  const [heard, setHeard] = useState<string[]>([])
  return (
    <div className="ix-cards n3">
      {words.map((w, k) => {
        const seen = heard.includes(w.id)
        return (
          <Tap
            key={w.id}
            className={`ix-card ${api.now?.tag === w.id ? 'on' : ''} ${seen ? 'seen' : ''}`}
            label={sylText(w.id)}
            onTap={() => {
              const now = seen ? heard : [...heard, w.id]
              setHeard(now)
              if (now.length >= words.length) api.done()
              void api.say(w.say, w.id)
            }}
          >
            <span className="ix-card-py">
              <Syl id={w.id} />
              <span className="ix-horn" aria-hidden="true">
                <Icon name="speaker-high-fill" />
              </span>
            </span>
            <span className="ix-hz">{w.hz}</span>
            <span className={seen ? 'ix-card-pic on' : 'ix-card-pic'} aria-hidden="true">
              <Pic e={w.pic ?? ''} />
            </span>
            {k === 0 && !heard.length && (api.reached >= 1 || api.nudge > 0) && <Hand className="at-top" />}
          </Tap>
        )
      })}
    </div>
  )
}

const READ_PICS = ['🐱', '❤️', '😋', '🐟']

export function Read({ api }: P) {
  const { words } = WHAT.read
  const seg = api.now?.tag === 'intro' ? api.now.seg : -1
  return (
    <div className="ix-read">
      {words.map((w, k) => (
        <Tap
          key={w.hz}
          className={seg === k + 1 || api.now?.tag === w.hz ? 'ix-word on' : 'ix-word'}
          label={`${sylText(w.id)} ${w.hz}`}
          onTap={() => void api.say(w.say, w.hz)}
        >
          <span className={api.reached > k ? 'ix-word-pic on' : 'ix-word-pic'} aria-hidden="true">
            <Pic e={READ_PICS[k]} />
          </span>
          <Syl id={w.id} />
          <span className="ix-hz">{w.hz}</span>
        </Tap>
      ))}
    </div>
  )
}

export function Check({ api }: P) {
  const c = WHAT.check
  return <WhichPinyin api={api} word={c.word} sayRight={c.sayRight} sayWrong={(k) => (k === 'hz' ? c.sayHanzi : c.sayPic)} />
}

export function Bye({ api }: P) {
  const split = api.reached >= 1
  return (
    <div className="ix-bye">
      <span className="ix-bye-key" aria-hidden="true">
        <Pic e="🔑" />
      </span>
      <div className={split ? 'ix-tease split' : 'ix-tease'} aria-hidden="true">
        <Block kind={split ? 'ini' : 'plain'}>
          <Syl text="m" ini={false} />
        </Block>
        <Block kind={split ? 'fin' : 'plain'}>
          <Syl text="āo" ini={false} />
        </Block>
      </div>
    </div>
  )
}
