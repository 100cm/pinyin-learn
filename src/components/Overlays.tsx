import confetti from 'canvas-confetti'
import { useEffect, useState } from 'react'
import { speak } from '../lib/audio'
import { go } from '../lib/router'
import { sfx } from '../lib/sfx'
import { act } from '../store/game'
import { grantTime } from '../store/logic'
import { useUi } from '../store/ui'
import { ParentGateBody } from './ParentGate'
import { Btn } from './ui'

const KIND_LABEL = { achievement: '获得成就', level: '宠物升级', hatch: '宠物出生', chest: '宝箱', station: '新车站' } as const

export function Celebration() {
  const item = useUi((s) => s.queue[0])
  const busy = useUi((s) => s.busy)
  const next = useUi((s) => s.nextCelebration)
  const show = item && !busy
  useEffect(() => {
    if (!show) return
    sfx(item.kind === 'achievement' ? 'levelup' : item.kind === 'chest' ? 'coin' : 'win')
    if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      void confetti({ particleCount: 110, spread: 75, origin: { y: 0.6 }, zIndex: 2000, disableForReducedMotion: true })
    }
    const t = setTimeout(() => void speak(`${item.title}。${item.text}`), 500)
    return () => clearTimeout(t)
  }, [show, item])
  if (!show) return null
  return (
    <div className="overlay celebrate-back" role="dialog" aria-modal="true" aria-label={item.title}>
      <div className="celebrate" key={item.id}>
        <div className="kind">{KIND_LABEL[item.kind]}</div>
        <div className="big emoji">{item.emoji}</div>
        <h2>{item.title}</h2>
        <p>{item.text}</p>
        {item.coins ? (
          <div className="reward">
            <span className="coin-icon">🪙</span> +{item.coins}
          </div>
        ) : null}
        <Btn color="#ff9d2e" size="lg" sound="pop" onClick={next} autoFocus>
          太好了！
        </Btn>
      </div>
    </div>
  )
}

function ToastItem({ id, text, emoji }: { id: number; text: string; emoji?: string }) {
  const drop = useUi((s) => s.dropToast)
  useEffect(() => {
    const t = setTimeout(() => drop(id), 2600)
    return () => clearTimeout(t)
  }, [id, drop])
  return (
    <div className="toast" role="status" onClick={() => drop(id)}>
      {emoji && <span className="emoji">{emoji}</span>}
      <span>{text}</span>
    </div>
  )
}

export function Toasts() {
  const toasts = useUi((s) => s.toasts)
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((t) => (
        <ToastItem key={t.id} {...t} />
      ))}
    </div>
  )
}

export function EyeBreak({ seconds = 20, onDone }: { seconds?: number; onDone: () => void }) {
  const [left, setLeft] = useState(seconds)
  useEffect(() => {
    void speak('休息一下，看看远处的绿树吧！')
  }, [])
  useEffect(() => {
    if (left <= 0) {
      sfx('pop')
      onDone()
      return
    }
    const t = setTimeout(() => setLeft((x) => x - 1), 1000)
    return () => clearTimeout(t)
  }, [left, onDone])
  return (
    <div className="overlay eyes" role="dialog" aria-modal="true" aria-label="护眼休息">
      <div className="inner">
        <div className="huge emoji">👀🌳</div>
        <h2>护眼小休息</h2>
        <p>看看远处的绿树，眨眨眼睛～</p>
        <div className="count">{left}</div>
      </div>
    </div>
  )
}

export function TimeUp() {
  const [gate, setGate] = useState(false)
  useEffect(() => {
    void speak('今天的学习时间到啦！明天再来吧。')
  }, [])
  return (
    <div className="overlay timeup" role="dialog" aria-modal="true" aria-label="时间到">
      <div className="inner">
        {gate ? (
          <ParentGateBody
            hint="家长可以再给 10 分钟"
            onCancel={() => setGate(false)}
            onPass={() => {
              act((p, fx) => grantTime(p, fx, 10))
              setGate(false)
            }}
          />
        ) : (
          <>
            <div className="huge emoji">🌙</div>
            <h2>今天的学习时间到啦</h2>
            <p>你今天真努力！让眼睛休息一下，明天再来坐拼音地铁吧。</p>
            <div className="row wrap center">
              <Btn color="#4f8cff" onClick={() => go('/profiles')}>
                换一个小朋友
              </Btn>
              <Btn className="ghost" onClick={() => setGate(true)}>
                家长：再玩 10 分钟
              </Btn>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export function TimeBanner({ minutes }: { minutes: number }) {
  return (
    <div className="time-banner" role="status">
      ⏰ 今天还可以玩 {Math.max(1, Math.ceil(minutes))} 分钟
    </div>
  )
}
