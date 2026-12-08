import { useEffect, useId, type CSSProperties } from 'react'
import { useBusy } from '../components/Activity'
import { Icon, Pic } from '../components/art'
import { IconBtn, Speaker, useSpeakingAny } from '../components/ui'
import { GAMES } from '../data/games'
import type { GameId } from '../data/stations'
import { stopSpeech } from '../lib/audio'
import { go } from '../lib/router'
import { markupText } from '../lib/text'
import { HOWTO } from './content'
import { Demo } from './demos'
import { Mascot } from './Mascot'
import { Said } from './Said'

/** First play of a game: 熊猫站长 shows and tells how it works, then 开始玩 starts it. */
export function HowTo({ n, id, onStart }: { n: number; id: GameId; onStart: () => void }) {
  useBusy()
  const g = GAMES[id]
  const h = HOWTO[id]
  const talking = useSpeakingAny()
  const titleId = useId()
  useEffect(() => () => stopSpeech(), [])
  const start = () => {
    stopSpeech()
    onStart()
  }
  return (
    <section className="howto" style={{ '--gc': g.color } as CSSProperties} aria-labelledby={titleId}>
      <IconBtn label="返回" className="howto-back" data-sfx="back" onClick={() => go(`/station/${n}`)}>
        <Icon name="arrow-left-bold" />
      </IconBtn>
      <header className="howto-hero">
        <span className="howto-pic">
          <Pic e={g.emoji} />
        </span>
        <h1 id={titleId}>{g.name}</h1>
        <span className="howto-tag">第一次玩？看看怎么玩</span>
      </header>
      <div className="howto-demo">
        <Demo id={id} />
      </div>
      <div className="howto-talk">
        <Mascot talking={talking} />
        <div className="howto-bubble">
          <p>
            <Said text={h.text ?? markupText(h.say)} />
          </p>
          <Speaker say={h.say} size="sm" label="再听一遍" autoPlay />
        </div>
      </div>
      <button type="button" className="btn btn-lg howto-go" style={{ '--c': '#2fb85a' } as CSSProperties} data-sfx="nav" onClick={start}>
        <Icon name="play-fill" />
        开始玩
      </button>
    </section>
  )
}
