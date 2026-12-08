import { useEffect, useState } from 'react'
import { Activity, Results } from '../components/Activity'
import { QuestionRun } from '../components/QuestionRun'
import { Icon, Pic } from '../components/art'
import { Btn, Page, Speaker } from '../components/ui'
import { TIPS, stationOf } from '../data/stations'
import { DRILLS, DRILL_MAP, drillQuestions, type Drill as DrillMeta, type Question } from '../lib/questions'
import { makeRng } from '../lib/rng'
import { go } from '../lib/router'
import { gameStars } from '../lib/score'
import type { SessionResult } from '../lib/session'
import { sfx } from '../lib/sfx'
import { act, useProfile } from '../store/game'
import { applyDrill } from '../store/logic'
import { isPassed, reachStation } from '../store/selectors'
import type { Profile } from '../store/types'
import { toast } from '../store/ui'
import { RESULT_HEADS } from '../voice/lines'

const DRILL_LENGTH = 10

const drillOpen = (p: Profile, d: DrillMeta) => p.settings.unlockAll || isPassed(p, d.after)

/** Restart the "still locked" wiggle, even on repeated taps. */
function nope(el: HTMLElement) {
  el.classList.remove('nope')
  el.getBoundingClientRect()
  el.classList.add('nope')
}

export function Camp() {
  const p = useProfile()
  return (
    <Page title="特训营" emoji="🎯">
      <p className="camp-intro muted">上海小朋友说普通话，最容易把翘舌说成平舌、把后鼻音说成前鼻音。特训营专门练这些难点，练熟了就不怕啦！</p>
      <div className="drill-grid">
        {DRILLS.map((d) => {
          const open = drillOpen(p, d)
          const best = p.stats.drills[d.id]
          return (
            <button
              key={d.id}
              type="button"
              className={open ? 'drill-card card' : 'drill-card card locked'}
              data-sfx={open ? 'nav' : undefined}
              onClick={(e) => {
                if (open) return go(`/camp/${d.id}`)
                sfx('bonk')
                nope(e.currentTarget)
                toast(`通过第 ${d.after} 站「${stationOf(d.after).name}」就能解锁`, '🔒')
              }}
            >
              <span className="drill-emoji">
                <Pic e={d.emoji} />
                {!open && (
                  <span className="drill-lock">
                    <Icon name="lock-simple-fill" />
                  </span>
                )}
              </span>
              <strong>{d.name}</strong>
              <span className="small muted">{d.desc}</span>
              {best !== undefined ? (
                best >= 100 ? (
                  <span className="chip ok">
                    <Pic e="💯" /> 全对过
                  </span>
                ) : (
                  <span className="chip">最好 {best}%</span>
                )
              ) : open ? (
                <span className="chip new">
                  <Icon name="sparkle-fill" /> 去挑战
                </span>
              ) : (
                <span className="chip">
                  <Icon name="lock-simple-fill" /> 第 {d.after} 站后开放
                </span>
              )}
            </button>
          )
        })}
      </div>
    </Page>
  )
}

interface DrillResult {
  stars: number
  coins: number
  xp: number
  pct: number
  right: number
  total: number
  missed: string[]
}

export function Drill({ id }: { id: string }) {
  const p = useProfile()
  const d = DRILL_MAP[id]
  const open = !!d && drillOpen(p, d)
  const [run, setRun] = useState<{ id: number; qs: Question[] } | null>(null)
  const [res, setRes] = useState<DrillResult | null>(null)
  const back = () => go('/camp')

  useEffect(() => {
    if (!open) go('/camp', true)
  }, [open])
  if (!open || !d) return null

  const tip = TIPS[d.tip]

  const start = () => {
    setRes(null)
    const ctx = { n: Math.max(reachStation(p), d.after), rng: makeRng(), srs: p.srs }
    setRun((r) => ({ id: (r?.id ?? 0) + 1, qs: drillQuestions(d.id, ctx, DRILL_LENGTH) }))
  }

  const done = (r: SessionResult) => {
    const x = act((pp, fx) => applyDrill(pp, fx, d.id, r.firstRight, r.total))
    setRes({ stars: gameStars(r.firstRight, r.total), coins: r.coins + x.coins, xp: r.xp + 5, pct: x.pct, right: r.firstRight, total: r.total, missed: r.missed })
  }

  if (res) {
    return (
      <Activity title={d.name} emoji={d.emoji} confirmExit={false} onExit={back}>
        <Results
          stars={res.stars}
          coins={res.coins}
          xp={res.xp}
          title={res.pct >= 100 ? RESULT_HEADS.drillPerfect : undefined}
          text={`第一次就答对 ${res.right}/${res.total} 题（${res.pct}%）。`}
          missed={res.missed}
          onAgain={start}
          onBack={back}
          backLabel="返回特训营"
        />
      </Activity>
    )
  }

  if (run) {
    if (!run.qs.length) {
      return (
        <Activity title={d.name} emoji={d.emoji} confirmExit={false} onExit={back}>
          <div className="card center-text">
            <p>这个特训的题目还没准备好，先去学习新的拼音吧！</p>
            <Btn sound="back" onClick={back}>
              返回特训营
            </Btn>
          </div>
        </Activity>
      )
    }
    return <QuestionRun key={run.id} questions={run.qs} mode="game" title={d.name} emoji={d.emoji} onExit={back} onDone={done} />
  }

  return (
    <Activity title={d.name} emoji={d.emoji} confirmExit={false} onExit={back}>
      <div className="drill-intro card">
        <Pic e={d.emoji} className="m-big-pic drill-intro-pic" />
        <h2>{d.name}</h2>
        <p className="muted">{d.desc}</p>
        {tip && (
          <div className="tip-box">
            <h3>
              <Pic e={tip.emoji} className="m-h-pic" /> {tip.title}
            </h3>
            <ul className="tip-lines">
              {tip.lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <Speaker say={tip.say} label="听口诀" autoPlay />
          </div>
        )}
        <Btn color="#ff6900" size="lg" sound="whoosh" onClick={start}>
          <Pic e="🎯" className="m-pic-lg" /> 开始特训（{DRILL_LENGTH} 题）
        </Btn>
      </div>
    </Activity>
  )
}
