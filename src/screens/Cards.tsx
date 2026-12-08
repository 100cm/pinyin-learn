import { useState, type ReactNode } from 'react'
import { Icon, Pic } from '../components/art'
import { Bar, Btn, Modal, Page, Speaker, Tabs } from '../components/ui'
import { LETTERS, LETTER_MAP } from '../data/letters'
import { stationOf } from '../data/stations'
import { VOCAB, WORD_MAP } from '../data/vocab'
import { keySay, splitKey, wordStation } from '../lib/items'
import { go } from '../lib/router'
import { sfx } from '../lib/sfx'
import { TIER_NAMES, tierOf, type Tier } from '../lib/srs'
import { markupText } from '../lib/text'
import { useProfile } from '../store/game'
import { cardStats, reachStation, today } from '../store/selectors'
import { toast } from '../store/ui'
import type { Profile } from '../store/types'

type Tab = 'initial' | 'final' | 'whole' | 'word'

const TIER_PIC: Record<Tier, string> = { none: '', bronze: '🥉', silver: '🥈', gold: '🥇' }

const WORD_KEYS = VOCAB.map((w, i) => ({ w, i, st: wordStation(w) }))
  .sort((a, b) => a.st - b.st || a.i - b.i)
  .map((x) => `V:${x.w.id}`)

const KEYS: Record<Tab, string[]> = {
  initial: LETTERS.filter((l) => l.kind === 'initial').map((l) => `L:${l.id}`),
  final: LETTERS.filter((l) => l.kind === 'final').map((l) => `L:${l.id}`),
  whole: LETTERS.filter((l) => l.kind === 'whole').map((l) => `L:${l.id}`),
  word: WORD_KEYS,
}

const TAB_NAMES: Record<Tab, string> = { initial: '声母', final: '韵母', whole: '整体认读', word: '词语' }

function cardStation(key: string): number {
  const [type, id] = splitKey(key)
  if (type === 'L') return LETTER_MAP[id]?.station ?? 1
  const w = WORD_MAP[id]
  return w ? wordStation(w) : 1
}

function lockedHint(p: Profile, key: string): string {
  const n = cardStation(key)
  if (n <= reachStation(p)) return '去复习或玩游戏，答对一次就能收集这张卡！'
  return `坐地铁到第 ${n} 站「${stationOf(n).name}」，就能收集这张卡`
}

function dueText(due: number): string {
  const d = due - today()
  if (d <= 0) return '今天该复习它啦'
  if (d === 1) return '明天再复习'
  return `${d} 天后再复习`
}

const UPGRADE: Record<Tier, ReactNode> = {
  none: '',
  bronze: (
    <>
      过一两天再答对它，就能升级成 <Pic e="🥈" /> 银卡！
    </>
  ),
  silver: (
    <>
      隔几天还能答对，就会变成 <Pic e="🥇" /> 金卡！
    </>
  ),
  gold: '已经牢牢记住啦！偶尔复习一下，金卡就不会掉色。',
}

/** Restart the "still locked" wiggle, even on repeated taps. */
function nope(el: HTMLElement) {
  el.classList.remove('nope')
  el.getBoundingClientRect()
  el.classList.add('nope')
}

function CardFace({ k, big = false }: { k: string; big?: boolean }) {
  const [type, id] = splitKey(k)
  if (type === 'L') {
    const l = LETTER_MAP[id]
    return (
      <>
        <span className="pcard-emoji">{l?.emoji && <Pic e={l.emoji} />}</span>
        <span className="pcard-text py">{id}</span>
        {big && l && (
          <span className="pcard-word">
            {l.word} <span className="py">{l.wordPy}</span>
          </span>
        )}
      </>
    )
  }
  const w = WORD_MAP[id]
  return (
    <>
      <span className="pcard-emoji">{w?.emoji && <Pic e={w.emoji} />}</span>
      <span className="pcard-text py word">{w?.py}</span>
      <span className="pcard-word">{w?.hanzi}</span>
    </>
  )
}

export function Cards() {
  const p = useProfile()
  const [tab, setTab] = useState<Tab>('initial')
  const [open, setOpen] = useState<string | null>(null)
  const stats = cardStats(p)
  const bronze = stats.collected - stats.silver
  const silver = stats.silver - stats.gold
  const count = (t: Tab) => KEYS[t].filter((k) => tierOf(p.srs[k]) !== 'none').length

  const tap = (k: string, el: HTMLElement) => {
    if (tierOf(p.srs[k]) === 'none') {
      sfx('bonk')
      nope(el)
      toast(lockedHint(p, k), '🔒')
      return
    }
    sfx('flip')
    setOpen(k)
  }

  const card = open ? p.srs[open] : undefined
  const tier = tierOf(card)
  const letter = open?.startsWith('L:') ? LETTER_MAP[open.slice(2)] : undefined

  return (
    <Page title="拼音卡册" emoji="🃏">
      <section className="card cards-summary">
        <div className="row between middle wrap">
          <strong>
            已收集 {stats.collected} / {stats.total} 张
          </strong>
          <div className="tier-row">
            <span className="tier-pill bronze">
              <Pic e="🥉" /> {bronze}
            </span>
            <span className="tier-pill silver">
              <Pic e="🥈" /> {silver}
            </span>
            <span className="tier-pill gold">
              <Pic e="🥇" /> {stats.gold}
            </span>
          </div>
        </div>
        <Bar value={stats.collected} max={stats.total} color="#ffb300" label="收集进度" />
        <p className="small muted legend">
          <span>
            <Pic e="🥉" /> 答对一次
          </span>
          <Icon name="arrow-right-bold" />
          <span>
            <Pic e="🥈" /> 隔几天还记得
          </span>
          <Icon name="arrow-right-bold" />
          <span>
            <Pic e="🥇" /> 牢牢记住
          </span>
        </p>
      </section>

      <Tabs<Tab>
        tabs={(Object.keys(KEYS) as Tab[]).map((t) => ({
          id: t,
          label: (
            <>
              {TAB_NAMES[t]} <span className="small">{count(t)}/{KEYS[t].length}</span>
            </>
          ),
        }))}
        value={tab}
        onChange={setTab}
      />

      <div className={`pcard-grid ${tab === 'word' ? 'words' : ''}`}>
        {KEYS[tab].map((k) => {
          const t = tierOf(p.srs[k])
          return (
            <button
              key={k}
              type="button"
              className={`pcard tier-${t}`}
              onClick={(e) => tap(k, e.currentTarget)}
              aria-label={t === 'none' ? '还没收集的卡片' : `${TIER_NAMES[t]}`}
            >
              {t === 'none' ? (
                <>
                  <span className="pcard-emoji pcard-lock">
                    <Icon name="lock-simple-fill" />
                  </span>
                  <span className="pcard-text">第 {cardStation(k)} 站</span>
                </>
              ) : (
                <>
                  <CardFace k={k} />
                  <Pic e={TIER_PIC[t]} className="pcard-tier" />
                </>
              )}
            </button>
          )
        })}
      </div>

      {open && card && (
        <Modal onClose={() => setOpen(null)} className="card-modal">
          <div className={`pcard big tier-${tier}`}>
            <CardFace k={open} big />
            <span className="pcard-tier">
              <Pic e={TIER_PIC[tier]} /> {TIER_NAMES[tier]}
            </span>
          </div>
          <div className="row center wrap">
            <Speaker say={keySay(open)} autoPlay label="听读音" />
            {letter && <Speaker say={letter.rhyme} label="听儿歌" />}
          </div>
          {letter && <p className="rhyme-text">{markupText(letter.rhyme)}</p>}
          <p className="small card-facts">
            <span>
              <Icon name="check-circle-fill" className="ok" /> 答对 {card.right} 次
            </span>
            <span>
              <Icon name="x-circle-fill" className="bad" /> 答错 {card.wrong} 次
            </span>
            <span>
              <Icon name="calendar-dots-fill" className="due" /> {dueText(card.due)}
            </span>
          </p>
          <p className="small muted">{UPGRADE[tier]}</p>
          <div className="row center">
            {card.due <= today() && (
              <Btn color="#2fb85a" sound="nav" onClick={() => go('/review')}>
                <Icon name="arrow-counter-clockwise-bold" /> 去复习
              </Btn>
            )}
            <Btn color="#888" sound="close" onClick={() => setOpen(null)}>
              关闭
            </Btn>
          </div>
        </Modal>
      )}
    </Page>
  )
}
