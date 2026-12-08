import { go } from '../lib/router'
import { useProfile } from '../store/game'
import { reviewDue, today } from '../store/selectors'
import { Icon, Pic, type IconName } from './art'
import { Coins, IconBtn } from './ui'
import type { CSSProperties } from 'react'

export function TopBar() {
  const p = useProfile()
  const streak = p.streak.last >= today() - 1 ? p.streak.count : 0
  return (
    <header className="topbar">
      <button type="button" className="me" onClick={() => go('/profiles')} aria-label="换一个小朋友">
        <span className="avatar">
          <Pic e={p.avatar} />
        </span>
        <span className="name">{p.name}</span>
      </button>
      <div className="spacer" />
      {streak > 0 && (
        <span className="pill" title="连续学习天数" data-tour="streak">
          <Pic e="🔥" /> {streak}
        </span>
      )}
      <span className="pill" title="金币" data-tour="coins">
        <Coins n={p.coins} />
      </span>
      <IconBtn label="家长中心" onClick={() => go('/parent')} data-tour="parent">
        <Icon name="gear-six" />
      </IconBtn>
    </header>
  )
}

const NAV: { path: string; icon: IconName; color: string; label: string; also: string[] }[] = [
  { path: '/map', icon: 'subway', color: '#e60033', label: '线路', also: ['/station', '/intro'] },
  { path: '/pet', icon: 'house', color: '#f08a24', label: '家园', also: ['/shop'] },
  { path: '/cards', icon: 'cards', color: '#7c4dff', label: '卡册', also: [] },
  { path: '/achievements', icon: 'trophy', color: '#e0a100', label: '成就', also: [] },
  { path: '/review', icon: 'arrows-clockwise', color: '#1e9e8f', label: '复习', also: [] },
  { path: '/camp', icon: 'target', color: '#1e88e5', label: '特训', also: [] },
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
          <button
            key={n.path}
            type="button"
            className={on ? 'on' : ''}
            aria-current={on ? 'page' : undefined}
            data-sfx="nav"
            data-tour={`nav-${n.path.slice(1)}`}
            style={{ '--nc': n.color } as CSSProperties}
            onClick={() => go(n.path)}
          >
            <span className="ico">
              <Icon name={n.icon} />
            </span>
            <span className="lbl">{n.label}</span>
            {badge > 0 && <span className="badge">{badge > 99 ? '99+' : badge}</span>}
          </button>
        )
      })}
    </nav>
  )
}
