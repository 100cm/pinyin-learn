import { useEffect, useState } from 'react'
import { Activity, Results } from '../components/Activity'
import { QuestionRun } from '../components/QuestionRun'
import { Icon, Pic } from '../components/art'
import { Btn } from '../components/ui'
import { PASS_RATIO, QUIZ_LENGTH, STATION_COUNT, stationOf } from '../data/stations'
import { speak } from '../lib/audio'
import { buildQuiz, type Question } from '../lib/questions'
import { makeRng } from '../lib/rng'
import { go } from '../lib/router'
import type { SessionResult } from '../lib/session'
import { PetArt } from '../pet/PetArt'
import { act, useProfile } from '../store/game'
import { applyQuiz } from '../store/logic'
import { petFeeling, petInfo, petNow, quizUnlocked, station } from '../store/selectors'
import { RESULT_HEADS, quizIntroSay } from '../voice/lines'

interface QuizResult {
  stars: number
  coins: number
  xp: number
  firstPass: boolean
  right: number
  total: number
  missed: string[]
}

function QuizIntro({ n, total, onStart }: { n: number; total: number; onStart: () => void }) {
  const p = useProfile()
  const s = stationOf(n)
  const prog = station(p, n)
  const pet = petNow(p.pet)
  const need = Math.ceil(total * PASS_RATIO)
  useEffect(() => {
    const t = setTimeout(() => void speak(quizIntroSay(s, total, need)), 300)
    return () => clearTimeout(t)
  }, [s, total, need])
  return (
    <div className="quiz-intro card">
      <div className="emoji big quiz-hero">
        <Pic e={s.emoji} />
      </div>
      <h2>{s.name}站 · 闯关考试</h2>
      <ul className="rules">
        <li>
          <Pic e="📝" /> 一共 <b>{total}</b> 道题
        </li>
        <li>
          <Pic e="☝️" /> 每道题只能选一次，想好了再点
        </li>
        <li>
          <Pic e="🎯" /> 答对 <b>{need}</b> 道就能过关
        </li>
        <li>
          <Pic e="⭐" /> 答对得越多，星星越多
        </li>
      </ul>
      {prog.quizTries > 0 && (
        <p className="muted small">
          已经闯过 {prog.quizTries} 次，最好成绩：答对 {Math.round(prog.quizBest * 100)}%
        </p>
      )}
      <div className="row center middle">
        <PetArt species={pet.species} stage={petInfo(pet).stage} wear={pet.wear} feeling={petFeeling(pet)} action="happy" className="mini" />
        <span className="bubble">加油！我相信你！</span>
      </div>
      <Btn color="#e4002b" size="lg" sound="whoosh" onClick={onStart}>
        <Icon name="flag-checkered-fill" />
        开始闯关！
      </Btn>
    </div>
  )
}

export function Quiz({ n }: { n: number }) {
  const p = useProfile()
  const s = stationOf(n)
  const ok = quizUnlocked(p, n)
  const total = QUIZ_LENGTH[s.kind]
  const [run, setRun] = useState<{ id: number; qs: Question[] } | null>(null)
  const [res, setRes] = useState<QuizResult | null>(null)
  const back = () => go(`/station/${n}`)

  useEffect(() => {
    if (!ok) go(`/station/${n}`, true)
  }, [ok, n])
  if (!ok) return null

  const start = () => {
    setRes(null)
    setRun((r) => ({ id: (r?.id ?? 0) + 1, qs: buildQuiz(n, total, { n, rng: makeRng(), srs: p.srs }) }))
  }

  const done = (r: SessionResult) => {
    const q = act((pp, fx) => applyQuiz(pp, fx, n, r.firstRight, r.total))
    setRes({ stars: q.stars, coins: q.coins + r.coins, xp: r.xp + (q.stars ? 10 : 3), firstPass: q.firstPass, right: r.firstRight, total: r.total, missed: r.missed })
  }

  if (res) {
    const passed = res.stars > 0
    const last = n >= STATION_COUNT
    const need = Math.ceil(res.total * PASS_RATIO)
    const text = !passed
      ? `答对 ${res.right}/${res.total} 题，要答对 ${need} 题才能过关。先去玩游戏练一练，再来挑战吧！`
      : res.firstPass
        ? last
          ? `答对 ${res.right}/${res.total} 题！你通过了终点考试！`
          : `答对 ${res.right}/${res.total} 题！下一站「${stationOf(n + 1).name}」开通啦！`
        : `答对 ${res.right}/${res.total} 题！`
    return (
      <Activity title={`${s.name} · 闯关`} emoji="🏁" confirmExit={false} onExit={back}>
        <Results
          stars={res.stars}
          coins={res.coins}
          xp={res.xp}
          title={passed ? (res.firstPass ? RESULT_HEADS.passed : undefined) : RESULT_HEADS.almost}
          text={text}
          missed={res.missed}
          onAgain={start}
          onBack={back}
          onNext={passed ? () => go(last ? '/certificate' : `/station/${n + 1}`) : undefined}
          nextLabel={last ? '毕业证书' : '下一站'}
          nextEmoji={last ? '📜' : stationOf(n + 1).emoji}
        />
      </Activity>
    )
  }

  if (run) {
    return <QuestionRun key={run.id} questions={run.qs} mode="quiz" title={`${s.name} · 闯关`} emoji="🏁" onExit={back} onDone={done} />
  }

  return (
    <Activity title={`${s.name} · 闯关`} emoji="🏁" confirmExit={false} onExit={back}>
      <QuizIntro n={n} total={total} onStart={start} />
    </Activity>
  )
}
