import { useState } from 'react'
import { Activity, Results } from '../components/Activity'
import { QuestionRun } from '../components/QuestionRun'
import { Icon, Pic } from '../components/art'
import { Bar, Btn, Page, Speaker } from '../components/ui'
import { keyEmoji, keySay, keyText } from '../lib/items'
import { buildQuiz, questionForKey, type Question } from '../lib/questions'
import { makeRng } from '../lib/rng'
import { go } from '../lib/router'
import { gameStars } from '../lib/score'
import type { SessionResult } from '../lib/session'
import { reviewQueue, weakItems } from '../lib/srs'
import { PetArt } from '../pet/PetArt'
import { act, useProfile } from '../store/game'
import { applyReview } from '../store/logic'
import { cardStats, dayLog, petFeeling, petInfo, petNow, reachStation, reviewDue, today } from '../store/selectors'
import type { Profile } from '../store/types'

const REVIEW_LENGTH = 12
const MIN_LENGTH = 8

/** Due and weak items first, topped up with a mixed set from stations the child has met. */
function buildReview(p: Profile): Question[] {
  const ctx = { n: reachStation(p), rng: makeRng(), srs: p.srs }
  const out: Question[] = []
  const seen = new Set<string>()
  const add = (q: Question | null) => {
    if (!q || out.length >= REVIEW_LENGTH) return
    const id = `${q.kind}|${q.answer}|${q.say}`
    if (seen.has(id)) return
    seen.add(id)
    out.push(q)
  }
  for (const k of reviewQueue(p.srs, today(), REVIEW_LENGTH)) add(questionForKey(k, ctx))
  if (out.length < MIN_LENGTH) for (const q of buildQuiz(ctx.n, REVIEW_LENGTH, ctx)) add(q)
  return out
}

export function Review() {
  const p = useProfile()
  const due = reviewDue(p)
  const done = dayLog(p).reviews
  const weak = weakItems(p.srs, 8)
  const cards = cardStats(p)
  const pet = petNow(p.pet)
  const info = petInfo(pet)
  const empty = Object.keys(p.srs).length === 0

  return (
    <Page title="每日复习" emoji="🔁">
      <section className="card review-hero">
        <div className="review-count">
          <span className="big-num">{due}</span>
          <span className="small muted">今天该复习</span>
        </div>
        <div className="grow">
          <p className="review-why">学过的拼音，隔几天再见一面，就会记得牢牢的！</p>
          {done > 0 ? (
            <span className="chip ok">
              <Icon name="check-circle-fill" /> 今天已经复习 {done} 次
            </span>
          ) : (
            <span className="chip gift-chip">
              <Pic e="🎁" /> 今天第一次复习：+15 金币
            </span>
          )}
        </div>
        {empty ? (
          <Btn color="#2fb85a" size="lg" sound="nav" onClick={() => go('/map')}>
            <Pic e="🚇" className="m-pic-lg" /> 先去学第一站
          </Btn>
        ) : (
          <Btn color="#0094d8" size="lg" sound="whoosh" onClick={() => go('/review/go')}>
            <Icon name="arrow-counter-clockwise-bold" /> {due > 0 ? '开始复习' : '再练一练'}
          </Btn>
        )}
      </section>

      <div className="row center pet-says">
        <PetArt species={pet.species} stage={info.stage} progress={info.stage === 'egg' ? info.into / info.need : 0} wear={pet.wear} feeling={petFeeling(pet)} className="mini" />
        <span className="bubble">
          {empty ? '学会第一个拼音，就可以来复习啦！' : due > 0 ? `有 ${due} 个拼音在等你，我们一起复习吧！` : '今天该复习的都记住啦！可以再练一练哦。'}
        </span>
      </div>

      <section className="card">
        <h2>
          <Pic e="🃏" className="m-h-pic" /> 卡片会升级
        </h2>
        <p className="small muted">答对一次得铜卡；隔几天还记得，就会变成银卡、金卡。每天复习，卡片升级最快！</p>
        <div className="tier-row">
          <span className="tier-pill bronze">
            <Pic e="🥉" /> 铜卡 {cards.collected - cards.silver}
          </span>
          <span className="tier-pill silver">
            <Pic e="🥈" /> 银卡 {cards.silver - cards.gold}
          </span>
          <span className="tier-pill gold">
            <Pic e="🥇" /> 金卡 {cards.gold}
          </span>
        </div>
        <Bar value={cards.collected} max={cards.total} label="收集进度" />
        <div className="row between middle">
          <span className="small muted">
            已收集 {cards.collected}/{cards.total} 张
          </span>
          <Btn size="sm" className="ghost" sound="nav" onClick={() => go('/cards')}>
            打开卡册 <Icon name="arrow-right-bold" />
          </Btn>
        </div>
      </section>

      {weak.length > 0 && (
        <section className="card">
          <h2>
            <Pic e="🧐" className="m-h-pic" /> 容易出错的
          </h2>
          <p className="small muted">点一点，听一听。复习的时候会多练它们。</p>
          <div className="weak-list">
            {weak.map((k) => (
              <span key={k} className="weak-item">
                <Pic e={keyEmoji(k) || '🔤'} className="weak-pic" />
                <span className="py">{keyText(k)}</span>
                <Speaker say={keySay(k)} size="sm" />
              </span>
            ))}
          </div>
        </section>
      )}
    </Page>
  )
}

interface ReviewResult {
  stars: number
  coins: number
  xp: number
  right: number
  total: number
  missed: string[]
}

export function ReviewRun() {
  const p = useProfile()
  const [run, setRun] = useState(() => ({ id: 1, qs: buildReview(p) }))
  const [res, setRes] = useState<ReviewResult | null>(null)
  const back = () => go('/review')

  const again = () => {
    setRes(null)
    setRun((r) => ({ id: r.id + 1, qs: buildReview(p) }))
  }

  const done = (r: SessionResult) => {
    const x = act(applyReview)
    setRes({ stars: gameStars(r.firstRight, r.total), coins: r.coins + x.coins, xp: r.xp + 5, right: r.firstRight, total: r.total, missed: r.missed })
  }

  if (!run.qs.length) {
    return (
      <Activity title="每日复习" emoji="🔁" confirmExit={false} onExit={back}>
        <div className="card center-text">
          <Pic e="🌱" className="m-big-pic m-bob" />
          <h2>还没有可以复习的内容</h2>
          <p className="muted">先去地图上学几个拼音，再来复习吧！</p>
          <Btn color="#2fb85a" sound="nav" onClick={() => go('/map')}>
            <Pic e="🚇" className="m-pic-lg" /> 去地图
          </Btn>
        </div>
      </Activity>
    )
  }

  if (res) {
    return (
      <Activity title="每日复习" emoji="🔁" confirmExit={false} onExit={back}>
        <Results
          stars={res.stars}
          coins={res.coins}
          xp={res.xp}
          text={`复习了 ${res.total} 题，第一次就答对 ${res.right} 题。`}
          missed={res.missed}
          onAgain={again}
          onBack={back}
          backLabel="返回复习"
          onNext={() => go('/map')}
          nextLabel="去地图"
        />
      </Activity>
    )
  }

  return <QuestionRun key={run.id} questions={run.qs} mode="game" title="每日复习" emoji="🔁" onExit={back} onDone={done} />
}
