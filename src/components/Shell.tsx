import { go } from '../lib/router'
import { useProfile } from '../store/game'
import { reviewDue, today } from '../store/selectors'
import { Coins, IconBtn } from './ui'

export function TopBar() {
  const p = useProfile()
  const streak = p.streak.last >= today() - 1 ? p.streak.count : 0
  return (
    <header className="topbar">
      <button type="button" className="me" onClick={() => go('/profiles')} aria-label="换一个小朋友">
        <span className="avatar emoji">{p.avatar}</span>
        <span className="name">{p.name}</span>
      </button>
      <div className="spacer" />
      {streak > 0 && (
        <span className="pill" title="连续学习天数">
          🔥 {streak}
        </span>
      )}
      <span className="pill" title="金币">
        <Coins n={p.coins} />
      </span>
      <IconBtn label="家长中心" onClick={() => go('/parent')}>
        ⚙️
      </IconBtn>
    </header>
  )
}

const NAV = [
  { path: '/map', ico: '🚇', label: '线路', also: ['/station'] },
  { path: '/pet', ico: '🏠', label: '家园', also: ['/shop'] },
  { path: '/cards', ico: '🃏', label: '卡册', also: [] },
  { path: '/achievements', ico: '🏆', label: '成就', also: [] },
  { path: '/review', ico: '🔁', label: '复习', also: [] },
  { path: '/camp', ico: '🎯', label: '特训', also: [] },
]

export function BottomNav({ route }: { route: string }) {
  const p = useProfile()
  const due = reviewDue(p)
  const badges: Record<string, number> = { '/achievements': p.fresh.length, '/review': due }
  return (
    <nav className="bottomnav" aria-label="主菜单">
      {NAV.map((n) => {
        const on = [n.path, ...n.also].some((x) => route === x || route.startsWith(x + '/'))
        const badge = badges[n.path] ?? 0
        return (
          <button key={n.path} type="button" className={on ? 'on' : ''} aria-current={on ? 'page' : undefined} onClick={() => go(n.path)}>
            <span className="ico emoji">{n.ico}</span>
            <span className="lbl">{n.label}</span>
            {badge > 0 && <span className="badge">{badge > 99 ? '99+' : badge}</span>}
          </button>
        )
      })}
    </nav>
  )
}
