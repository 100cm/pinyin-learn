import { useEffect, useState } from 'react'
import { Icon, Pic } from '../components/art'
import { Bar, Page } from '../components/ui'
import { ACHIEVEMENTS, GROUP_NAMES, type AchievementGroup } from '../data/achievements'
import { SHOP_MAP } from '../data/shop'
import { dateText } from '../lib/text'
import { useGame, useProfile } from '../store/game'

const GROUPS = Object.keys(GROUP_NAMES) as AchievementGroup[]

const GROUP_PIC: Record<AchievementGroup, string> = {
  learn: '🚇',
  practice: '💪',
  drill: '🎯',
  habit: '📅',
  collect: '🃏',
  pet: '🐾',
}

export function Achievements() {
  const p = useProfile()
  // Remember what was new when the page opened, then mark everything as seen.
  const [fresh] = useState(() => new Set(p.fresh))
  useEffect(() => {
    if (p.fresh.length) useGame.getState().editProfile(p.id, (pp) => void (pp.fresh = []))
  }, [p.id, p.fresh.length])

  const done = ACHIEVEMENTS.filter((a) => p.achievements[a.id]).length

  return (
    <Page title="成就徽章" emoji="🏆">
      <section className="card ach-summary">
        <div className="row between middle">
          <strong>
            已获得 {done} / {ACHIEVEMENTS.length} 个徽章
          </strong>
          <Pic e="🏅" className="ach-summary-pic" />
        </div>
        <Bar value={done} max={ACHIEVEMENTS.length} color="#ffb300" label="徽章进度" />
        <p className="small muted">每个徽章都会奖励金币，有的还会送出特别的礼物哦！</p>
      </section>

      {GROUPS.map((g) => {
        const list = ACHIEVEMENTS.filter((a) => a.group === g)
        const got = list.filter((a) => p.achievements[a.id]).length
        return (
          <section key={g} className="ach-group">
            <h2>
              <Pic e={GROUP_PIC[g]} className="ach-group-pic" />
              {GROUP_NAMES[g]}{' '}
              <span className="small muted">
                {got}/{list.length}
              </span>
            </h2>
            <div className="ach-grid">
              {list.map((a) => {
                const at = p.achievements[a.id]
                const [cur, target] = a.goal(p)
                const reward = a.reward ? SHOP_MAP[a.reward] : undefined
                return (
                  <div key={a.id} className={`ach card ${at ? 'got' : 'locked'} ${fresh.has(a.id) ? 'fresh' : ''}`}>
                    {fresh.has(a.id) && <span className="ribbon">新!</span>}
                    <span className="ach-emoji">
                      <Pic e={a.emoji} />
                      {!at && (
                        <span className="ach-lock">
                          <Icon name="lock-simple-fill" />
                        </span>
                      )}
                    </span>
                    <div className="ach-body">
                      <strong>{a.title}</strong>
                      <span className="small">{a.desc}</span>
                      {at ? (
                        <span className="small muted ach-date">
                          <Pic e="🎉" /> {dateText(at)} 获得
                        </span>
                      ) : (
                        target > 1 && (
                          <div className="ach-progress">
                            <Bar value={cur} max={target} color="#a46cff" label={a.title} />
                            <span className="small muted">
                              {cur}/{target}
                            </span>
                          </div>
                        )
                      )}
                      <span className="ach-reward small">
                        <Pic e="🪙" />
                        {a.coins}
                        {reward && (
                          <>
                            {' + '}
                            <Pic e={reward.emoji} /> {reward.name}
                          </>
                        )}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        )
      })}
    </Page>
  )
}
