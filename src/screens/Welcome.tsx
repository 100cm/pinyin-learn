import { Btn } from '../components/ui'
import { speak } from '../lib/audio'
import { go } from '../lib/router'

const FEATURES = [
  { emoji: '🚇', text: '18 个上海地铁站，一站学一课' },
  { emoji: '🎮', text: '14 种小游戏，边玩边学' },
  { emoji: '🐲', text: '孵化宠物，喂它、打扮它' },
  { emoji: '🏆', text: '40 多个成就徽章等你拿' },
]

export function Welcome() {
  return (
    <div className="welcome">
      <div className="welcome-train" aria-hidden="true">
        <span className="emoji">🚇</span>
        <span className="emoji">🚃</span>
        <span className="emoji">🚃</span>
      </div>
      <h1 className="welcome-title">
        拼音地铁
        <small className="py">pīn yīn dì tiě</small>
      </h1>
      <p className="welcome-sub">坐上拼音地铁，从人民广场出发，一站一站学会全部拼音！</p>
      <ul className="welcome-features">
        {FEATURES.map((f) => (
          <li key={f.text} className="card tight">
            <span className="emoji">{f.emoji}</span>
            {f.text}
          </li>
        ))}
      </ul>
      <Btn
        color="#e4002b"
        size="lg"
        sound="whoosh"
        onClick={() => {
          void speak('欢迎来到拼音地铁！')
          go('/new')
        }}
      >
        🎫 开始旅程
      </Btn>
      <button type="button" className="link small" onClick={() => go('/about')}>
        给家长的说明
      </button>
    </div>
  )
}
