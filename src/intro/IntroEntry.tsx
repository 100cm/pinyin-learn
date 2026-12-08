import type { CSSProperties } from 'react'
import { Icon, Pic } from '../components/art'
import { INTRO_IDS, INTRO_META } from '../data/intro'
import { go } from '../lib/router'
import { useProfile } from '../store/game'

/** The 「认识拼音」 entry card shown at the top of the map. */
export function IntroEntry() {
  const p = useProfile()
  const done = INTRO_IDS.filter((id) => p.intro.includes(id)).length
  const total = INTRO_IDS.length
  const nextK = INTRO_IDS.findIndex((id) => !p.intro.includes(id))

  if (done >= total) {
    return (
      <button type="button" className="ix-entry finished" data-tour="intro-entry" data-sfx="nav" aria-label="认识拼音 入门课 复习一下" onClick={() => go('/intro')}>
        <span className="ix-entry-check" aria-hidden="true">
          <Icon name="check-bold" />
        </span>
        <Pic e="🐼" className="ix-entry-mini" />
        <span className="ix-entry-chip">
          <b>入门课</b> · 复习一下
        </span>
        <Icon name="caret-right-bold" className="ix-entry-caret" />
      </button>
    )
  }

  return (
    <button type="button" className="ix-entry" data-tour="intro-entry" data-sfx="nav" onClick={() => go('/intro')}>
      <span className="ix-entry-art" aria-hidden="true">
        <Pic e="🚂" className="ix-entry-train" />
        <Pic e="🐼" className="ix-entry-panda" />
      </span>
      <span className="ix-entry-main">
        <span className="ix-entry-tag">入门课</span>
        <span className="ix-entry-title">认识拼音</span>
        <span className="ix-entry-sub">第一次学拼音？从这里出发</span>
        <span className="ix-entry-line">
          <span className="ix-dots" aria-hidden="true">
            {INTRO_META.map((m, k) => (
              <span key={m.id} className={p.intro.includes(m.id) ? 'on' : k === nextK ? 'next' : ''} style={{ '--c': m.color } as CSSProperties} />
            ))}
          </span>
          <b className="ix-count">
            {done}/{total}
          </b>
        </span>
      </span>
      <span className="ix-entry-go">
        {done ? '继续' : '出发'}
        <Icon name="arrow-right-bold" />
      </span>
    </button>
  )
}
