import { useEffect, useState } from 'react'
import { Btn, Modal, Speaker, Stars } from '../components/ui'
import { GAMES } from '../data/games'
import { LETTER_MAP } from '../data/letters'
import { QUIZ_LENGTH, STATION_COUNT, TIPS, stationOf, type StationKind } from '../data/stations'
import { go } from '../lib/router'
import { lineColor } from '../lib/theme'
import { useProfile } from '../store/game'
import { isPassed, quizUnlocked, station, stationUnlocked } from '../store/selectors'

const KIND_LABEL: Record<StationKind, string> = { learn: '学习站', review: '换乘站 · 复习', final: '终点站 · 大考' }

export function StationHub({ n }: { n: number }) {
  const p = useProfile()
  const s = stationOf(n)
  const prog = station(p, n)
  const open = stationUnlocked(p, n)
  const [tip, setTip] = useState<string | null>(null)

  useEffect(() => {
    if (!open) go('/map', true)
  }, [open])
  if (!open) return null

  const learned = s.letters.filter((l) => prog.learned.includes(l)).length
  const quizOk = quizUnlocked(p, n)
  const passed = isPassed(p, n)
  const next = n < STATION_COUNT ? stationOf(n + 1) : null
  const t = tip ? TIPS[tip] : null
  const hasLetters = s.letters.length > 0
  const hasGames = s.games.length > 0
  const gameStep = hasLetters ? 2 : 1
  const quizStep = gameStep + (hasGames ? 1 : 0)

  return (
    <div className="page hub" style={{ ['--line' as string]: lineColor(n) }}>
      <header className="hub-head card">
        <div className="hub-sign">
          <span className="hub-num">{n}</span>
          <span className="emoji hub-emoji">{s.emoji}</span>
        </div>
        <div className="grow">
          <span className="chip">{KIND_LABEL[s.kind]}</span>
          <h1>{s.name}</h1>
          <div className="py muted">{s.py}</div>
        </div>
        <Speaker say={`${s.name}站到了。${s.fact}`} label="听介绍" />
        <p className="hub-fact">{s.fact}</p>
        {s.tips.length > 0 && (
          <div className="row wrap">
            {s.tips.map((id) => (
              <button key={id} type="button" className="chip tip-chip" onClick={() => setTip(id)}>
                {TIPS[id]?.emoji} {TIPS[id]?.title}
              </button>
            ))}
          </div>
        )}
      </header>

      {hasLetters && (
        <section className="card hub-step">
          <h2>
            <span className="step-num">1</span> {s.kind === 'learn' ? '认一认' : '温习字母'}
          </h2>
          <div className="letter-row">
            {s.letters.map((l) => (
              <span key={l} className={prog.learned.includes(l) ? 'letter-chip py done' : 'letter-chip py'}>
                {l}
                {LETTER_MAP[l] && <span className="emoji">{LETTER_MAP[l].emoji}</span>}
              </span>
            ))}
          </div>
          <div className="row between middle">
            <span className="muted small">
              {s.kind === 'learn' ? `已学会 ${learned}/${s.letters.length}` : '换乘站可以直接闯关，也可以先温习一遍'}
            </span>
            <Btn color="#2fb85a" onClick={() => go(`/station/${n}/learn`)}>
              {learned === 0 ? '📖 开始学习' : learned < s.letters.length ? '📖 继续学习' : '📖 再看一遍'}
            </Btn>
          </div>
        </section>
      )}

      {hasGames && (
        <section className="card hub-step">
          <h2>
            <span className="step-num">{gameStep}</span> 玩一玩
          </h2>
          <div className="game-grid">
            {s.games.map((id) => {
              const g = GAMES[id]
              const best = prog.games[id] ?? 0
              return (
                <button key={id} type="button" className="game-card" style={{ ['--gc' as string]: g.color }} onClick={() => go(`/station/${n}/game/${id}`)}>
                  <span className="emoji game-emoji">{g.emoji}</span>
                  <strong>{g.name}</strong>
                  <span className="small muted">{g.desc}</span>
                  <Stars n={best} size="sm" />
                </button>
              )
            })}
          </div>
        </section>
      )}

      <section className={quizOk ? 'card hub-step quiz-step' : 'card hub-step quiz-step locked'}>
        <h2>
          <span className="step-num">{quizStep}</span> {s.kind === 'final' ? '终点大考' : '闯关考试'}
        </h2>
        <p className="muted small">
          {QUIZ_LENGTH[s.kind]} 道题，答对七成就能通过，{next ? '开往下一站！' : '拿到拼音小博士证书！'}
          {prog.quizTries > 0 && ` 最好成绩：答对 ${Math.round(prog.quizBest * 100)}%`}
        </p>
        <div className="row between middle">
          {passed ? <Stars n={prog.quiz} /> : <span />}
          {quizOk ? (
            <Btn color="#e4002b" size="lg" sound="whoosh" onClick={() => go(`/station/${n}/quiz`)}>
              {passed ? '🏁 再闯一次' : '🏁 开始闯关'}
            </Btn>
          ) : (
            <span className="chip">🔒 先学会上面的字母卡片</span>
          )}
        </div>
      </section>

      {passed && next && (
        <Btn className="next-stop" color={lineColor(n + 1)} size="lg" sound="whoosh" onClick={() => go(`/station/${n + 1}`)}>
          下一站：{next.emoji} {next.name} ➜
        </Btn>
      )}
      {passed && !next && (
        <Btn className="next-stop" color="#ff9d2e" size="lg" sound="whoosh" onClick={() => go('/certificate')}>
          🎓 看看我的证书
        </Btn>
      )}
      <Btn className="ghost" onClick={() => go('/map')}>
        🗺️ 回到地图
      </Btn>

      {t && (
        <Modal onClose={() => setTip(null)} className="tip-modal">
          <h2>
            {t.emoji} {t.title}
          </h2>
          <ul className="tip-lines">
            {t.lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <div className="row center">
            <Speaker say={t.say} size="lg" label="听一听" autoPlay />
            <Btn onClick={() => setTip(null)}>知道啦</Btn>
          </div>
        </Modal>
      )}
    </div>
  )
}
