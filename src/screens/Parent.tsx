import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ParentGateBody } from '../components/ParentGate'
import { Icon, Pic } from '../components/art'
import { Bar, Btn, Modal, Page, Speaker, Stars, Tabs } from '../components/ui'
import { INTRO_IDS } from '../data/intro'
import { LETTERS } from '../data/letters'
import { SPECIES_MAP } from '../data/pets'
import { STATIONS, STATION_COUNT } from '../data/stations'
import { CATEGORY_NAMES, keyCategory, keyEmoji, keySay, keyText } from '../lib/items'
import { DRILLS, type DrillId } from '../lib/questions'
import { go } from '../lib/router'
import { MAX_BOX, tierOf, weakItems } from '../lib/srs'
import { dateText, pad2 } from '../lib/text'
import { MAX_PROFILES, useGame } from '../store/game'
import { exportBackup, grantTime, makeFx, mergeBackup, parseBackup, resetSeen } from '../store/logic'
import { cardStats, minutesToday, passedCount, recentAccuracy, reviewDue, today } from '../store/selectors'
import type { Profile, RootData, Settings } from '../store/types'
import { toast, useUi } from '../store/ui'

type Tab = 'report' | 'settings' | 'kids' | 'backup' | 'guide'

const pct = (x: number) => `${Math.round(x * 100)}%`

export function Parent() {
  const until = useUi((s) => s.parentUntil)
  const hasChild = useGame((s) => !!s.data.currentId)
  const [openedAt] = useState(() => Date.now())
  if (until < openedAt) {
    return (
      <Page title="家长中心" emoji="👨‍👩‍👧">
        <section className="card parent-gate">
          <ParentGateBody hint="家长中心：请家长完成下面的题目" onPass={() => undefined} onCancel={() => go(hasChild ? '/map' : '/profiles')} />
        </section>
      </Page>
    )
  }
  return <ParentCenter />
}

function ParentCenter() {
  const data = useGame((s) => s.data)
  const [tab, setTab] = useState<Tab>(data.order.length ? 'report' : 'kids')
  const [viewId, setViewId] = useState(data.currentId ?? data.order[0] ?? null)
  const view = (viewId && data.profiles[viewId]) || (data.currentId && data.profiles[data.currentId]) || data.profiles[data.order[0]] || null

  // Keep the gate open while a parent is using this page.
  useEffect(() => {
    const t = window.setInterval(() => {
      if (document.visibilityState === 'visible') useUi.getState().unlockParent(10)
    }, 60000)
    return () => window.clearInterval(t)
  }, [])

  const lock = () => {
    useUi.getState().lockParent()
    go(data.currentId ? '/map' : '/profiles')
  }

  const tabs: { id: Tab; label: ReactNode }[] = [
    ...(view
      ? [
          {
            id: 'report' as const,
            label: (
              <>
                <Icon name="chart-bar-fill" className="tab-ico" /> 学习报告
              </>
            ),
          },
          {
            id: 'settings' as const,
            label: (
              <>
                <Icon name="gear-six-fill" className="tab-ico" /> 设置
              </>
            ),
          },
        ]
      : []),
    {
      id: 'kids',
      label: (
        <>
          <Icon name="users-three-fill" className="tab-ico" /> 孩子
        </>
      ),
    },
    {
      id: 'backup',
      label: (
        <>
          <Icon name="floppy-disk-fill" className="tab-ico" /> 备份
        </>
      ),
    },
    {
      id: 'guide',
      label: (
        <>
          <Icon name="book-open-text-fill" className="tab-ico" /> 学习方法
        </>
      ),
    },
  ]
  const active = tabs.some((t) => t.id === tab) ? tab : 'kids'

  return (
    <Page
      title="家长中心"
      emoji="👨‍👩‍👧"
      actions={
        <Btn size="sm" color="#666" sound="close" onClick={lock}>
          <Icon name="lock-simple-fill" /> 锁定
        </Btn>
      }
    >
      {view && data.order.length > 1 && (active === 'report' || active === 'settings') && (
        <div className="kid-pick row wrap" role="radiogroup" aria-label="选择孩子">
          {data.order.map((id) => {
            const k = data.profiles[id]
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={id === view.id}
                className={id === view.id ? 'chip on' : 'chip'}
                data-sfx="select"
                onClick={() => setViewId(id)}
              >
                <Pic e={k.avatar} /> {k.name}
              </button>
            )
          })}
        </div>
      )}

      <Tabs<Tab> tabs={tabs} value={active} onChange={setTab} />

      {active === 'report' && view && <Report p={view} />}
      {active === 'settings' && view && <SettingsPanel key={view.id} p={view} />}
      {active === 'kids' && <Kids data={data} />}
      {active === 'backup' && <Backup />}
      {active === 'guide' && <Guide />}
    </Page>
  )
}

// ───────────────────────────────────────────────────────────── report

const DRILL_KEYS: Record<DrillId, RegExp> = {
  tones: /^T:/,
  bdpq: /^L:[bdpq]$/,
  'n-l': /^L:[nl]$/,
  'r-l': /^L:r$/,
  'flat-curled': /^L:(z|c|s|zh|ch|sh|zi|ci|si|zhi|chi|shi)$/,
  'front-back': /^L:(an|en|in|un|ün|ang|eng|ing|ong)$/,
  'u-rule': /^L:(ü|üe|ün|j|q|x)$/,
  'tone-mark': /^$/,
}

const CATEGORY_ORDER = ['initial', 'single', 'compound', 'special', 'nasal', 'whole', 'syllable', 'word', 'tone']

function categoryRows(p: Profile) {
  const rows = new Map<string, { n: number; right: number; total: number; box: number; strong: number }>()
  for (const [k, c] of Object.entries(p.srs)) {
    const cat = keyCategory(k)
    const r = rows.get(cat) ?? { n: 0, right: 0, total: 0, box: 0, strong: 0 }
    r.n++
    r.right += c.right
    r.total += c.right + c.wrong
    r.box += c.box
    const t = tierOf(c)
    if (t === 'silver' || t === 'gold') r.strong++
    rows.set(cat, r)
  }
  return CATEGORY_ORDER.filter((c) => rows.has(c)).map((c) => ({ cat: c, ...rows.get(c)! }))
}

function advice(p: Profile, weak: string[]): string[] {
  const out: string[] = []
  const due = reviewDue(p)
  const acc = recentAccuracy(p, 7)
  const introLeft = INTRO_IDS.some((id) => !p.intro.includes(id))
  if (!p.stats.answers)
    return [introLeft ? '还没有开始学习。零基础的孩子可以先学线路图最上面的「认识拼音」入门课，再从第 1 站「人民广场」出发。' : '还没有开始学习。陪孩子从第 1 站「人民广场」出发吧！']
  if (introLeft && passedCount(p) < 2) out.push('零基础的孩子建议先学完线路图最上面的「认识拼音」入门课：拼音是什么、声母和韵母、四个声调、四线三格和拼读。')
  if (due > 0) out.push(`今天有 ${due} 张卡片到了复习时间，建议先做「每日复习」（约 3–5 分钟）。`)
  const drills = DRILLS.filter((d) => weak.some((k) => DRILL_KEYS[d.id].test(k)))
  if (drills.length) out.push(`容易混淆的内容可以去「特训营」专项练习：${drills.map((d) => d.name).join('、')}。`)
  if (acc !== null && acc < 0.7) out.push('最近正确率偏低，建议放慢进度，先把学过的站点复习扎实，再往前走。')
  else if (acc !== null && acc >= 0.9 && due === 0) out.push('最近掌握得很好，可以继续闯下一站！')
  const days = Object.keys(p.days).filter((d) => Number(d) > today() - 7).length
  if (days < 4) out.push('少量多次效果最好：每天 15 分钟，比周末一次学 1 小时记得更牢。')
  return out
}

function Report({ p }: { p: Profile }) {
  const cards = cardStats(p)
  const acc7 = recentAccuracy(p, 7)
  const accAll = p.stats.answers ? p.stats.correct / p.stats.answers : null
  const letterStrong = LETTERS.filter((l) => {
    const t = tierOf(p.srs[`L:${l.id}`])
    return t === 'silver' || t === 'gold'
  }).length
  const weak = weakItems(p.srs, 12)
  const day = today()
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = day - 6 + i
    const log = p.days[d]
    return {
      // Day 0 (1970-01-01) was a Thursday.
      label: i === 6 ? '今天' : `周${'日一二三四五六'[(d + 4) % 7]}`,
      min: log ? log.ms / 60000 : 0,
      acc: log?.answers ? log.correct / log.answers : null,
    }
  })
  const maxMin = Math.max(20, ...week.map((d) => d.min))
  const tried = STATIONS.filter((s) => p.stations[s.n]?.quizTries)
  const introDone = INTRO_IDS.filter((id) => p.intro.includes(id)).length

  return (
    <>
      <section className="card">
        <h2 className="report-head">
          <Pic e={p.avatar} className="report-avatar" /> {p.name} 的学习概况
        </h2>
        <div className="stat-tiles">
          <StatTile pic="🚇" value={`${passedCount(p)}/${STATION_COUNT}`} label="已通过站点" />
          <StatTile pic="🔤" value={`${letterStrong}/${LETTERS.length}`} label="字母已记牢（银卡以上）" />
          <StatTile pic="🎯" value={acc7 === null ? '—' : pct(acc7)} label="近 7 天正确率" />
          <StatTile pic="📅" value={`${p.stats.daysActive} 天`} label={`学习天数（连续 ${p.streak.count} 天）`} />
          <StatTile pic="⏱️" value={`${Math.round(minutesToday(p))} 分钟`} label={p.settings.dailyLimit ? `今天（上限 ${p.settings.dailyLimit} 分钟）` : '今天'} />
          <StatTile pic="🃏" value={`${cards.collected}/${cards.total}`} label={`卡片（金卡 ${cards.gold} 张）`} />
        </div>
        <div className={introDone >= INTRO_IDS.length ? 'intro-progress done' : 'intro-progress'}>
          <Pic e="🌱" className="intro-progress-pic" />
          <div className="grow">
            <strong>
              入门课 {introDone}/{INTRO_IDS.length}
            </strong>
            <span className="small muted">
              {introDone >= INTRO_IDS.length ? '「认识拼音」已经全部学完。' : '「认识拼音」在线路图最上面，零基础的孩子建议先学。'}
            </span>
            <Bar value={introDone} max={INTRO_IDS.length} color="#2fb85a" label="入门课进度" />
          </div>
        </div>
        <ul className="advice">
          {advice(p, weak).map((a) => (
            <li key={a}>
              <Pic e="💡" className="advice-pic" />
              <span>{a}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h3>最近 7 天</h3>
        <div className="week-chart" role="img" aria-label="最近 7 天的学习分钟数和正确率">
          {week.map((d) => (
            <div key={d.label} className="week-col">
              <span className="small">{d.min >= 1 ? Math.round(d.min) : ''}</span>
              <div className="week-bar">
                <div style={{ height: `${(d.min / maxMin) * 100}%` }} />
              </div>
              <span className="small">{d.label}</span>
              <span className={`small acc ${d.acc !== null && d.acc < 0.7 ? 'low' : ''}`}>{d.acc === null ? '' : pct(d.acc)}</span>
            </div>
          ))}
        </div>
        <p className="small muted">柱子是学习分钟数，下面是当天正确率。总正确率 {accAll === null ? '—' : pct(accAll)}，共答题 {p.stats.answers} 道。</p>
      </section>

      <section className="card">
        <h3>各类内容掌握情况</h3>
        {categoryRows(p).length === 0 ? (
          <p className="muted">还没有记录。</p>
        ) : (
          <table className="report-table">
            <thead>
              <tr>
                <th>类别</th>
                <th>学过</th>
                <th>正确率</th>
                <th>记忆牢固度</th>
              </tr>
            </thead>
            <tbody>
              {categoryRows(p).map((r) => (
                <tr key={r.cat}>
                  <td>{CATEGORY_NAMES[r.cat] ?? r.cat}</td>
                  <td>{r.n}</td>
                  <td className={r.total && r.right / r.total < 0.7 ? 'low' : ''}>{r.total ? pct(r.right / r.total) : '—'}</td>
                  <td>
                    <Bar value={r.box / r.n} max={MAX_BOX} color="#2fb85a" label={`${CATEGORY_NAMES[r.cat]}记忆牢固度`} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="small muted">记忆牢固度：答对的内容会隔 1、2、4、7、15、30 天再复习；隔的天数越长还答对，说明记得越牢。</p>
      </section>

      <section className="card">
        <h3>需要加强</h3>
        {weak.length === 0 ? (
          <p className="muted">暂时没有经常出错的内容，真棒！</p>
        ) : (
          <div className="weak-list">
            {weak.map((k) => {
              const c = p.srs[k]
              return (
                <div key={k} className="weak-item">
                  <Pic e={keyEmoji(k) || '🔤'} className="weak-pic" />
                  <span className="py">{keyText(k)}</span>
                  <span className="small muted">错 {c.wrong} 次</span>
                  <Speaker say={keySay(k)} size="sm" />
                </div>
              )
            })}
          </div>
        )}
        <p className="small muted">「每日复习」会优先出这些题。平时也可以请孩子读给您听。</p>
      </section>

      <section className="card">
        <h3>闯关记录</h3>
        {tried.length === 0 ? (
          <p className="muted">还没有参加过闯关小测。</p>
        ) : (
          <table className="report-table">
            <thead>
              <tr>
                <th>站点</th>
                <th>星星</th>
                <th>最好成绩</th>
                <th>次数</th>
              </tr>
            </thead>
            <tbody>
              {tried.map((s) => {
                const st = p.stations[s.n]
                return (
                  <tr key={s.n}>
                    <td>
                      {s.n}. {s.name}
                    </td>
                    <td>{st.quiz ? <Stars n={st.quiz} size="sm" /> : <span className="small muted">未通过</span>}</td>
                    <td>{pct(st.quizBest)}</td>
                    <td>{st.quizTries}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
        <h3>特训成绩</h3>
        <div className="drill-scores">
          {DRILLS.map((d) => {
            const best = p.stats.drills[d.id]
            return (
              <span key={d.id} className={best === undefined ? 'chip' : best >= 100 ? 'chip ok' : 'chip'}>
                <Pic e={d.emoji} /> {d.name}：{best === undefined ? '未练习' : `${best}%`}
              </span>
            )
          })}
        </div>
      </section>
    </>
  )
}

function StatTile({ pic, value, label }: { pic: string; value: string; label: string }) {
  return (
    <div className="stat-tile">
      <Pic e={pic} className="stat-pic" />
      <strong>{value}</strong>
      <span className="small muted">{label}</span>
    </div>
  )
}

// ─────────────────────────────────────────────────────────── settings

function Toggle({ label, desc, value, onChange }: { label: string; desc?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="set-row">
      <span className="set-text">
        <strong>{label}</strong>
        {desc && <span className="small muted">{desc}</span>}
      </span>
      <input type="checkbox" role="switch" className="switch" checked={value} onChange={(e) => onChange(e.target.checked)} />
    </label>
  )
}

function Choice<T extends number>({ label, desc, value, options, onChange }: { label: string; desc?: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="set-row">
      <span className="set-text">
        <strong>{label}</strong>
        {desc && <span className="small muted">{desc}</span>}
      </span>
      <div className="seg" role="radiogroup" aria-label={label}>
        {options.map(([v, text]) => (
          <button key={v} type="button" role="radio" aria-checked={v === value} className={v === value ? 'on' : ''} onClick={() => onChange(v)}>
            {text}
          </button>
        ))}
      </div>
    </div>
  )
}

function SettingsPanel({ p }: { p: Profile }) {
  const edit = (fn: (pp: Profile) => void) => useGame.getState().editProfile(p.id, fn)
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => edit((pp) => void (pp.settings[k] = v))
  const s = p.settings
  const bonus = p.bonusTime?.day === today() ? p.bonusTime.minutes : 0

  return (
    <>
      <section className="card">
        <h3>名字</h3>
        <div className="set-row">
          <span className="set-text">
            <strong>孩子的名字</strong>
          </span>
          <input
            className="input"
            maxLength={8}
            defaultValue={p.name}
            onBlur={(e) => {
              const v = e.target.value.trim()
              if (v && v !== p.name) edit((pp) => void (pp.name = v))
            }}
          />
        </div>
        <div className="set-row">
          <span className="set-text">
            <strong>宠物的名字</strong>
            <span className="small muted">{SPECIES_MAP[p.pet.species].name}</span>
          </span>
          <input
            className="input"
            maxLength={6}
            defaultValue={p.pet.name}
            onBlur={(e) => {
              const v = e.target.value.trim()
              if (v && v !== p.pet.name) edit((pp) => void (pp.pet.name = v))
            }}
          />
        </div>
      </section>

      <section className="card">
        <h3>时间与护眼</h3>
        <Choice
          label="每天学习时长"
          desc="到时间后会提醒孩子休息，家长可以加时。"
          value={s.dailyLimit}
          options={[
            [10, '10分'],
            [15, '15分'],
            [20, '20分'],
            [30, '30分'],
            [45, '45分'],
            [0, '不限'],
          ]}
          onChange={(v) => set('dailyLimit', v)}
        />
        {s.dailyLimit > 0 && (
          <div className="set-row">
            <span className="set-text">
              <strong>今天加时</strong>
              <span className="small muted">
                今天已学 {Math.round(minutesToday(p))} 分钟{bonus ? `，已加时 ${bonus} 分钟` : ''}
              </span>
            </span>
            <Btn
              size="sm"
              color="#2fb85a"
              onClick={() => {
                edit((pp) => grantTime(pp, makeFx(), 10))
                toast('今天多了 10 分钟', '⏰')
              }}
            >
              +10 分钟
            </Btn>
          </div>
        )}
        <Toggle label="护眼休息" desc="每学 15 分钟，提醒孩子看远处 20 秒。" value={s.eyeBreak} onChange={(v) => set('eyeBreak', v)} />
      </section>

      <section className="card">
        <h3>声音</h3>
        <Toggle label="朗读题目和提示" desc="用配音老师的声音读出题目要求和提示。拼音和词语的读音不受影响。" value={s.tts} onChange={(v) => set('tts', v)} />
        <Toggle label="音效" value={s.sfx} onChange={(v) => set('sfx', v)} />
        <Toggle label="背景音乐" value={s.music} onChange={(v) => set('music', v)} />
      </section>

      <section className="card">
        <h3>学习进度</h3>
        <Toggle
          label="打开全部站点"
          desc="适合已经学过拼音、只想复习或挑战的孩子。建议一般情况下保持关闭，按顺序学效果最好。"
          value={s.unlockAll}
          onChange={(v) => set('unlockAll', v)}
        />
        <div className="set-row">
          <span className="set-text">
            <strong>新手引导</strong>
            <span className="small muted">第一次打开各个页面时的引导和玩法说明，可以让孩子再看一遍。</span>
          </span>
          <Btn
            size="sm"
            color="#7c5cff"
            onClick={() => {
              edit((pp) => resetSeen(pp))
              toast('新手引导会重新出现')
            }}
          >
            <Icon name="arrow-counter-clockwise-bold" /> 重新播放新手引导
          </Btn>
        </div>
      </section>
    </>
  )
}

// ─────────────────────────────────────────────────────────────── kids

function Kids({ data }: { data: RootData }) {
  const [del, setDel] = useState<Profile | null>(null)
  const { selectProfile, removeProfile } = useGame.getState()
  return (
    <section className="card">
      <h3>孩子们</h3>
      {data.order.length === 0 && <p className="muted">还没有孩子的记录。</p>}
      <div className="kid-list">
        {data.order.map((id) => {
          const k = data.profiles[id]
          const current = id === data.currentId
          return (
            <div key={id} className="kid-row">
              <Pic e={k.avatar} className="kid-pic" />
              <div className="grow">
                <strong>{k.name}</strong>
                {current && <span className="chip ok">正在用</span>}
                <div className="small muted">
                  {SPECIES_MAP[k.pet.species].name}「{k.pet.name}」· 通过 {passedCount(k)} 站 · 创建于 {dateText(k.createdAt)}
                </div>
              </div>
              {!current && (
                <Btn
                  size="sm"
                  sound="select"
                  onClick={() => {
                    selectProfile(id)
                    toast(`现在是 ${k.name} 在学习`, k.avatar)
                  }}
                >
                  切换
                </Btn>
              )}
              <Btn size="sm" color="#ff5c5c" onClick={() => setDel(k)}>
                删除
              </Btn>
            </div>
          )
        })}
      </div>
      {data.order.length < MAX_PROFILES ? (
        <Btn color="#2fb85a" sound="nav" onClick={() => go('/new')}>
          <Icon name="user-plus-bold" /> 添加孩子
        </Btn>
      ) : (
        <p className="small muted">最多可以有 {MAX_PROFILES} 个孩子。</p>
      )}
      {del && (
        <Modal onClose={() => setDel(null)}>
          <Pic e="⚠️" className="m-big-pic" />
          <h2>删除 {del.name} 的全部记录？</h2>
          <p>学习进度、卡片、宠物和金币都会被删除，无法恢复。建议先在「备份」里导出一份。</p>
          <div className="row center">
            <Btn color="#888" sound="close" onClick={() => setDel(null)}>
              取消
            </Btn>
            <Btn
              color="#ff5c5c"
              onClick={() => {
                removeProfile(del.id)
                toast(`已删除 ${del.name}`, '🗑️')
                setDel(null)
              }}
            >
              确定删除
            </Btn>
          </div>
        </Modal>
      )}
    </section>
  )
}

// ───────────────────────────────────────────────────────────── backup

function Backup() {
  const file = useRef<HTMLInputElement>(null)
  const [incoming, setIncoming] = useState<RootData | null>(null)
  const [error, setError] = useState('')

  const exportNow = () => {
    const text = exportBackup(useGame.getState().data)
    const d = new Date()
    const name = `pinyin-metro-backup-${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}.json`
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = name
    document.body.append(a)
    a.click()
    a.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    toast('备份文件已下载', '💾')
  }

  const pickFile = async (f: File | undefined) => {
    setError('')
    if (!f) return
    try {
      setIncoming(parseBackup(await f.text()))
    } catch (e) {
      setError(e instanceof Error ? e.message : '读取失败')
    }
    if (file.current) file.current.value = ''
  }

  const apply = (mode: 'merge' | 'replace') => {
    if (!incoming) return
    const { data, replaceData } = useGame.getState()
    replaceData(mode === 'merge' ? mergeBackup(data, incoming) : incoming)
    setIncoming(null)
    toast('备份已恢复', '✅')
  }

  return (
    <section className="card">
      <h3>为什么要备份？</h3>
      <p className="small">
        学习记录只保存在这台设备的浏览器里，不会上传到任何服务器。清除浏览器数据、换手机或换电脑时，记录就会丢失。建议每隔一段时间导出一份备份文件。
      </p>
      <div className="set-row">
        <span className="set-text">
          <strong>导出备份</strong>
          <span className="small muted">把所有孩子的记录保存成一个文件。</span>
        </span>
        <Btn color="#0094d8" onClick={exportNow}>
          <Icon name="download-simple-bold" /> 导出
        </Btn>
      </div>
      <div className="set-row">
        <span className="set-text">
          <strong>恢复备份</strong>
          <span className="small muted">选择之前导出的文件，可以在另一台设备上继续学习。</span>
        </span>
        <Btn color="#ff9d2e" sound="open" onClick={() => file.current?.click()}>
          <Icon name="folder-open-fill" /> 选择文件
        </Btn>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => void pickFile(e.target.files?.[0])} />
      </div>
      {error && (
        <p className="error">
          <Icon name="warning-fill" /> {error}
        </p>
      )}
      {incoming && (
        <Modal onClose={() => setIncoming(null)}>
          <h2>恢复备份</h2>
          <p className="backup-kids">
            备份里有：
            {incoming.order.map((id, i) => (
              <span key={id}>
                {i > 0 && '、'}
                <Pic e={incoming.profiles[id].avatar} /> {incoming.profiles[id].name}
              </span>
            ))}
          </p>
          <p className="small muted">「合并」会保留这台设备上其他孩子的记录（同一个孩子以备份为准）；「全部替换」会清掉这台设备上现有的记录。</p>
          <div className="row center wrap">
            <Btn color="#2fb85a" onClick={() => apply('merge')}>
              合并
            </Btn>
            <Btn color="#ff5c5c" onClick={() => apply('replace')}>
              全部替换
            </Btn>
            <Btn color="#888" sound="close" onClick={() => setIncoming(null)}>
              取消
            </Btn>
          </div>
        </Modal>
      )}
    </section>
  )
}

// ────────────────────────────────────────────────────────────── guide

function G({ emoji, title, children }: { emoji: string; title: string; children: ReactNode }) {
  return (
    <section className="card guide">
      <h3>
        <Pic e={emoji} className="guide-pic" /> {title}
      </h3>
      {children}
    </section>
  )
}

function Guide() {
  return (
    <>
      <G emoji="🌱" title="零基础？先学「认识拼音」">
        <p>
          还没接触过拼音的孩子，请从线路图最上面的「认识拼音」入门课开始：拼音是什么、声母和韵母、四个声调、四线三格、怎样拼读，最后有一个小测验。一共 6
          课，每课几分钟，学完再从第 1 站出发会轻松很多。已经学过拼音的孩子可以直接上车。
        </p>
      </G>
      <G emoji="🚇" title="跟着课本走">
        <p>
          18 个站点按照统编版语文一年级上册的顺序：单韵母 → 声母 → 整体认读音节 → 复韵母 → 前后鼻韵母，中间穿插复习站，最后是终点大考。每一站都是「学一学 →
          玩游戏 → 闯关小测」，闯关答对七成才能开往下一站。
        </p>
      </G>
      <G emoji="🧠" title="科学复习，防止学了就忘">
        <p>
          每个拼音、音节、词语都有一张「记忆卡」。答对后，系统会隔 1、2、4、7、15、30 天再考一次；答错的当天再练。卡册里的铜卡{' '}
          <Pic e="🥉" />、银卡 <Pic e="🥈" />、金卡 <Pic e="🥇" />{' '}
          就是记忆牢固程度。每天做一次「每日复习」（3–5 分钟），效果比一次学很久好得多。
        </p>
      </G>
      <G emoji="🎯" title="上海小朋友的特训">
        <p>上海话里没有翘舌音和后鼻音，n 和 l 也常常分不清，这些是上海孩子学普通话拼音的常见难点。「特训营」有专门的练习：</p>
        <ul>
          {DRILLS.map((d) => (
            <li key={d.id}>
              <Pic e={d.emoji} /> {d.name}：{d.desc}
            </li>
          ))}
        </ul>
      </G>
      <G emoji="✍️" title="四线三格">
        <p>描红游戏在四线三格里练写字母，和课本、作业本的格式一样。注意占格：b d 等占上格和中格，p q 等占中格和下格。</p>
      </G>
      <G emoji="🔊" title="标准读音">
        <p>
          拼音字母和音节的读音由 MiniMax 语音合成，每个音节都自动检查过声调、送气（如 chī 和 zhī 的区别），不合格的重新生成，可以放心跟读。字母按课本的呼读音读（b
          读 bō，d 读 dē）。题目要求、提示语和词语也由同一个声音配音；题目和提示的朗读可以在「设置」里关掉。
        </p>
      </G>
      <G emoji="👨‍👩‍👧" title="家长可以这样帮忙">
        <ul>
          <li>每天 15–20 分钟，固定时间，少量多次。</li>
          <li>坐在旁边听孩子读出声，鼓励孩子自己拼，不急着给答案。</li>
          <li>看「学习报告」里的「需要加强」，在生活中多指认，比如地铁站名、路牌上的拼音。</li>
          <li>多夸努力，少比分数。金币、宠物和徽章是鼓励，不必额外物质奖励。</li>
          <li>定期在「备份」里导出记录。</li>
        </ul>
      </G>
    </>
  )
}
