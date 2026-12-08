import { Pic, Tile, type Tone } from '../components/art'
import { Btn } from '../components/ui'
import { speak } from '../lib/audio'
import { go } from '../lib/router'
import { VOICE } from '../voice/lines'

const FEATURES: { pic: string; tone: Tone; text: string }[] = [
  { pic: '🚇', tone: 'red', text: '18 个上海地铁站，一站学一课' },
  { pic: '🎮', tone: 'blue', text: '14 种小游戏，边玩边学' },
  { pic: '🐲', tone: 'green', text: '孵化宠物，喂它、打扮它' },
  { pic: '🏆', tone: 'purple', text: '40 多个成就徽章等你拿' },
]

export function Welcome() {
  return (
    <div className="welcome">
      <div className="welcome-train" aria-hidden="true">
        <Pic e="🚈" className="car head" />
        <Pic e="🚋" className="car" />
        <Pic e="🚋" className="car" />
      </div>
      <h1 className="welcome-title">
        拼音地铁
        <small className="py">pīn yīn dì tiě</small>
      </h1>
      <p className="welcome-sub">坐上拼音地铁，从人民广场出发，一站一站学会全部拼音！</p>
      <ul className="welcome-features">
        {FEATURES.map((f) => (
          <li key={f.text} className="card tight">
            <Tile tone={f.tone} className="wf-tile">
              <Pic e={f.pic} />
            </Tile>
            {f.text}
          </li>
        ))}
      </ul>
      <Btn
        color="#e4002b"
        size="lg"
        sound="whoosh"
        className="welcome-go"
        onClick={() => {
          void speak(VOICE.welcome)
          go('/new')
        }}
      >
        <Pic e="🎫" className="ticket" />
        开始旅程
      </Btn>
      <button type="button" className="link small" data-sfx="nav" onClick={() => go('/about')}>
        给家长的说明
      </button>
    </div>
  )
}
