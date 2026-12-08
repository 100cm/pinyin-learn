import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { speak, stopSpeech } from '../lib/audio'
import { keySay, keyText } from '../lib/items'
import { EMOJI_RE } from '../lib/pic'
import { sfx } from '../lib/sfx'
import { useProfile } from '../store/game'
import { petFeeling, petInfo, petNow } from '../store/selectors'
import { useUi } from '../store/ui'
import { PetArt } from '../pet/PetArt'
import { Icon, Pic } from './art'
import { Bar, Btn, Coins, IconBtn, Modal, Speaker, Stars } from './ui'
import { CHEERS, RESULT_HEADS } from '../voice/lines'

/** Marks the app busy (no celebrations / breaks) while mounted. */
export function useBusy(on = true) {
  const setBusy = useUi((s) => s.setBusy)
  useEffect(() => {
    setBusy(on)
    return () => setBusy(false)
  }, [on, setBusy])
}

const EMOJI_SPLIT = new RegExp(`(${EMOJI_RE.source})`, 'u')

/** A caller's label that may still carry emoji or an arrow: emoji become pictures, arrows go (buttons draw their own). */
function Label({ text }: { text: string }) {
  return (
    <>
      {text.split(EMOJI_SPLIT).map((x, i) => {
        if (i % 2) return <Pic key={i} e={x} />
        const t = x.replace(/[➜→]/gu, '').trim()
        return t ? <span key={i}>{t}</span> : null
      })}
    </>
  )
}

export function Activity({
  title,
  emoji,
  value,
  max,
  combo = 0,
  onExit,
  confirmExit = true,
  busy = true,
  bg,
  className = '',
  children,
}: {
  title: string
  emoji?: string
  value?: number
  max?: number
  combo?: number
  onExit: () => void
  confirmExit?: boolean
  busy?: boolean
  bg?: string
  className?: string
  children: ReactNode
}) {
  const [asking, setAsking] = useState(false)
  useBusy(busy)
  useEffect(() => () => stopSpeech(), [])
  return (
    <div className={`activity ${className}`} style={bg ? ({ '--act-bg': bg } as CSSProperties) : undefined}>
      <header className="act-head">
        <IconBtn label="退出" className="act-exit" data-sfx="back" onClick={() => (confirmExit ? setAsking(true) : onExit())}>
          <Icon name="x-bold" />
        </IconBtn>
        <div className="title">
          {emoji && <Pic e={emoji} className="act-pic" />}
          <span>{title}</span>
        </div>
        {max ? <Bar value={value ?? 0} max={max} label="进度" /> : <div className="grow" />}
        {combo >= 3 ? (
          <div key={combo} className="combo" aria-label={`连对 ${combo} 题`}>
            <Pic e="🔥" />
            <span>×{combo}</span>
          </div>
        ) : null}
      </header>
      <main className="act-body">{children}</main>
      {asking && (
        <Modal onClose={() => setAsking(false)} className="leave-modal">
          <div className="leave-pic" aria-hidden="true">
            <Pic e="🚪" />
          </div>
          <h2>要离开吗？</h2>
          <p className="muted">这一局还没玩完，离开就不算星星啦。</p>
          <div className="actions">
            <Btn color="#2fb85a" sound="close" onClick={() => setAsking(false)}>
              继续玩
            </Btn>
            <Btn className="ghost" sound="close" onClick={onExit}>
              离开
            </Btn>
          </div>
        </Modal>
      )}
    </div>
  )
}

export function Results({
  stars,
  coins,
  xp,
  title,
  text,
  best = false,
  missed = [],
  onAgain,
  onBack,
  onNext,
  nextLabel = '下一个',
  nextEmoji,
  backLabel = '返回车站',
  children,
}: {
  stars: number
  coins: number
  xp?: number
  title?: string
  text?: string
  /** A new personal best: shows a medal badge. */
  best?: boolean
  missed?: string[]
  onAgain?: () => void
  onBack: () => void
  onNext?: () => void
  nextLabel?: string
  /** Picture on the "next" button (the next game's emoji). */
  nextEmoji?: string
  backLabel?: string
  children?: ReactNode
}) {
  const p = useProfile()
  const pet = petNow(p.pet)
  const info = petInfo(pet)
  const [head] = useState(() => title ?? (stars >= 3 ? CHEERS[Math.floor(Math.random() * CHEERS.length)] : stars >= 2 ? RESULT_HEADS.good : stars >= 1 ? RESULT_HEADS.done : RESULT_HEADS.retry))
  useEffect(() => {
    sfx(stars >= 1 ? 'win' : 'bonk')
    const t = setTimeout(() => void speak(head), 400)
    return () => clearTimeout(t)
  }, [head, stars])
  const list = [...new Set(missed)].filter((k) => keyText(k)).slice(0, 10)
  return (
    <div className="results">
      <h2>{head}</h2>
      <Stars n={stars} size="lg" />
      {best && (
        <div className="new-best">
          <Pic e="🏅" />
          <span>新纪录！</span>
        </div>
      )}
      {text && (
        <p className="muted">
          <Label text={text} />
        </p>
      )}
      <div className="earned">
        <span className="chip">
          <Coins n={coins} />
        </span>
        {xp ? (
          <span className="chip">
            <Pic e="🐾" />
            宠物经验 +{xp}
          </span>
        ) : null}
      </div>
      <div className="row center">
        <PetArt className="pet-cheer" species={pet.species} stage={info.stage} progress={info.stage === 'egg' ? info.into / info.need : 0} wear={pet.wear} feeling={petFeeling(pet)} action="happy" />
        <div className="bubble">{stars >= 2 ? `${pet.name}：你真棒！` : `${pet.name}：加油，我陪你！`}</div>
      </div>
      {children}
      {list.length > 0 && (
        <div className="missed card tight">
          <h3 className="small muted" style={{ margin: '0 0 8px' }}>
            再听一听这些：
          </h3>
          <div className="missed-list">
            {list.map((k) => (
              <span key={k} className="missed-item">
                <span className="py">{keyText(k)}</span>
                <Speaker say={keySay(k)} size="sm" />
              </span>
            ))}
          </div>
        </div>
      )}
      <div className="actions">
        {onAgain && (
          <Btn color="#ff9d2e" onClick={onAgain}>
            <Icon name="arrow-counter-clockwise-bold" />
            再来一次
          </Btn>
        )}
        <Btn className="ghost" sound="back" onClick={onBack}>
          <Label text={backLabel} />
        </Btn>
        {onNext && (
          <Btn color="#2fb85a" sound="nav" onClick={onNext}>
            {nextEmoji && <Pic e={nextEmoji} className="next-pic" />}
            <Label text={nextLabel} />
            <Icon name="arrow-right-bold" />
          </Btn>
        )}
      </div>
    </div>
  )
}
