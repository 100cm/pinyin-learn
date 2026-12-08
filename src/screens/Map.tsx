import { useEffect, useRef } from 'react'
import { Bar, Btn, Stars } from '../components/ui'
import { SHOP_MAP } from '../data/shop'
import { STATIONS } from '../data/stations'
import { go } from '../lib/router'
import { LINE_COLORS } from '../lib/theme'
import { sfx } from '../lib/sfx'
import { act, useProfile } from '../store/game'
import { claimChest, questsToday } from '../store/logic'
import { currentStation, isPassed, reviewDue, station, stationUnlocked, today } from '../store/selectors'
import { toast, useUi } from '../store/ui'

const ROW = 132
const TOP = 78
const xOf = (i: number) => 50 + 30 * Math.sin(i * 0.9)
const yOf = (i: number) => TOP + i * ROW

function greeting() {
  const h = new Date().getHours()
  return h < 11 ? '早上好' : h < 14 ? '中午好' : h < 18 ? '下午好' : '晚上好'
}

function Quests() {
  const p = useProfile()
  const q = questsToday(p, today())
  const celebrate = useUi((s) => s.celebrate)
  const open = () => {
    const r = act((pp, fx) => claimChest(pp, fx))
    if (!r) return
    const food = SHOP_MAP[r.food]
    celebrate([{ id: `chest-${Date.now()}`, kind: 'chest', emoji: '🎁', title: '打开宝箱！', text: `得到 ${r.coins} 个金币，还有一份${food?.name ?? '小吃'}！`, coins: r.coins }])
  }
  return (
    <section className="card quests">
      <div className="row between middle">
        <h2>📋 今日任务</h2>
        {q.claimed ? (
          <span className="chip ok">宝箱已打开 ✓</span>
        ) : (
          <Btn color={q.ready ? '#ff9d2e' : '#bbb'} size="sm" sound={q.ready ? 'coin' : 'bonk'} className={q.ready ? 'chest ready' : 'chest'} onClick={() => (q.ready ? open() : toast('完成三个任务就能打开宝箱哦', '🎁'))}>
            🎁 {q.ready ? '打开宝箱' : '宝箱'}
          </Btn>
        )}
      </div>
      <ul className="quest-list">
        {q.items.map(({ quest, progress, done }) => (
          <li key={quest.id} className={done ? 'done' : ''}>
            <span className="emoji">{done ? '✅' : quest.emoji}</span>
            <span className="grow">{quest.title}</span>
            <span className="small muted">
              {progress}/{quest.target}
            </span>
            <Bar value={progress} max={quest.target} color={done ? 'var(--ok)' : undefined} />
          </li>
        ))}
      </ul>
    </section>
  )
}

export function MapScreen() {
  const p = useProfile()
  const cur = currentStation(p)
  const due = reviewDue(p)
  const curRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const t = setTimeout(() => curRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 300)
    return () => clearTimeout(t)
  }, [])
  const height = yOf(STATIONS.length - 1) + 150

  return (
    <div className="page map-page">
      <header className="map-head">
        <h1>
          {greeting()}，{p.name}！
        </h1>
        <p className="muted">今天坐拼音地铁去哪一站？</p>
      </header>
      {due > 0 && (
        <button type="button" className="card review-nudge" onClick={() => go('/review')}>
          <span className="emoji">🔁</span>
          <span className="grow">
            有 <strong>{due}</strong> 张卡片该复习啦，复习能让记忆更牢固！
          </span>
          <span className="chip new">去复习</span>
        </button>
      )}
      <Quests />
      <div className="metro" style={{ height }}>
        <svg className="metro-track" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden="true">
          {STATIONS.slice(0, -1).map((s, i) => {
            const x0 = xOf(i)
            const y0 = yOf(i)
            const x1 = xOf(i + 1)
            const y1 = yOf(i + 1)
            const done = isPassed(p, s.n)
            return (
              <path
                key={s.n}
                d={`M${x0} ${y0} C${x0} ${y0 + ROW / 2} ${x1} ${y1 - ROW / 2} ${x1} ${y1}`}
                className={done ? 'seg done' : 'seg'}
                style={{ stroke: done ? LINE_COLORS[i] : undefined }}
                vectorEffect="non-scaling-stroke"
              />
            )
          })}
        </svg>
        {STATIONS.map((s, i) => {
          const open = stationUnlocked(p, s.n)
          const passed = isPassed(p, s.n)
          const here = s.n === cur
          const stars = station(p, s.n).quiz
          return (
            <button
              key={s.n}
              ref={here ? curRef : undefined}
              type="button"
              className={`stop ${s.kind}${passed ? ' passed' : ''}${open ? '' : ' locked'}${here ? ' here' : ''}`}
              style={{ left: `${xOf(i)}%`, top: yOf(i), ['--line' as string]: LINE_COLORS[i] }}
              onClick={() => {
                if (!open) {
                  sfx('bonk')
                  toast('先通过前面的车站，才能到这里哦', '🔒')
                  return
                }
                sfx('whoosh')
                go(`/station/${s.n}`)
              }}
              aria-label={`第 ${s.n} 站 ${s.name}${open ? '' : '，还没开通'}`}
            >
              <span className="dot emoji">{open ? s.emoji : '🔒'}</span>
              <span className="label">
                <span className="num">{s.n}</span>
                {s.name}
              </span>
              {passed && <Stars n={stars} size="sm" />}
              {here && (
                <span className="train emoji" aria-hidden="true">
                  🚇
                </span>
              )}
            </button>
          )
        })}
      </div>
      <div className="map-end card">
        {p.graduated ? (
          <>
            <div className="emoji big">🎓</div>
            <h2>你已经是拼音小博士啦！</h2>
            <Btn color="#ff9d2e" onClick={() => go('/certificate')}>
              📜 看我的毕业证书
            </Btn>
          </>
        ) : (
          <>
            <div className="emoji big">🎓</div>
            <p>终点站：通过全部 18 站，拿到“拼音小博士”毕业证书！</p>
          </>
        )}
      </div>
    </div>
  )
}
