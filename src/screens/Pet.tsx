import { useEffect, useRef, useState } from 'react'
import { Icon, Pic } from '../components/art'
import { Bar, Btn, Coins, Page, Speaker } from '../components/ui'
import { SPECIES_MAP, STAGE_NAMES, type Stage } from '../data/pets'
import { FOODS, MAX_DECO, SHOP, type ShopItem } from '../data/shop'
import { speak } from '../lib/audio'
import { go } from '../lib/router'
import { sfx } from '../lib/sfx'
import { PetArt, type PetAction } from '../pet/PetArt'
import { Room } from '../pet/Room'
import { act, useProfile } from '../store/game'
import { PLAY_COOLDOWN_MS, feed, play, setBackground, toggleDeco, toggleWear } from '../store/logic'
import { petFeeling, petInfo, petNow } from '../store/selectors'
import { toast } from '../store/ui'
import { PAT_LINES, PET_LINES, VOICE, petAteSay, petWearSay } from '../voice/lines'

type Tab = 'food' | 'wear' | 'room'

/** The tour points at a section while it is open, otherwise at its tab. */
const TABS: { id: Tab; pic: string; label: string; tour?: string }[] = [
  { id: 'food', pic: '🥟', label: '喂小吃', tour: 'pet-food' },
  { id: 'wear', pic: '🎀', label: '打扮', tour: 'pet-wear' },
  { id: 'room', pic: '🛋️', label: '布置' },
]

const GROW_AT: { level: number; stage: Stage }[] = [
  { level: 5, stage: 'kid' },
  { level: 10, stage: 'teen' },
  { level: 15, stage: 'master' },
]

const say = (item: ShopItem) => `{w:${item.say}}`

interface Pop {
  id: number
  pic: string
  hearts?: boolean
}

export function PetScreen() {
  const p = useProfile()
  const [now, setNow] = useState(() => Date.now())
  const [tab, setTab] = useState<Tab>('food')
  const [action, setAction] = useState<PetAction>(null)
  const [pop, setPop] = useState<Pop | null>(null)
  const [line, setLine] = useState<string | null>(null)
  const timer = useRef(0)

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000)
    return () => {
      window.clearInterval(t)
      window.clearTimeout(timer.current)
    }
  }, [])

  const pet = petNow(p.pet, now)
  const info = petInfo(pet)
  const egg = info.stage === 'egg'
  const feeling = petFeeling(pet)
  const cooldown = Math.max(0, PLAY_COOLDOWN_MS - (now - pet.lastPlay))
  const grow = GROW_AT.find((g) => g.level > info.level)
  const fast = pet.fullness >= 60 && pet.mood >= 60

  const react = (a: PetAction, pic: string, text?: string, hearts = false) => {
    window.clearTimeout(timer.current)
    setAction(a)
    setPop({ id: Date.now(), pic, hearts })
    setLine(text ?? null)
    timer.current = window.setTimeout(() => {
      setAction(null)
      setPop(null)
      setLine(null)
    }, 2600)
  }

  const pat = () => {
    sfx('pop')
    if (egg) react('happy', '✨', VOICE.petEggPat)
    else react('happy', '💖', PAT_LINES[Math.floor(Math.random() * PAT_LINES.length)], true)
  }

  const doFeed = (item: ShopItem) => {
    const r = act((pp, fx) => feed(pp, fx, item.id))
    if (r === 'ok') {
      sfx('eat')
      react('eat', item.emoji, petAteSay(item.name))
      void speak(say(item))
    } else if (r === 'full') {
      sfx('bonk')
      toast(`${pet.name}吃饱啦，过一会儿再喂吧`, '😋')
    } else toast('没有这个小吃了，去商店买吧', '🛍️')
  }

  const doPlay = () => {
    const r = act(play)
    if (r === 'ok') {
      sfx('whoosh')
      react('play', '🎾', VOICE.petPlay)
    } else {
      sfx('bonk')
      toast(`${pet.name}玩累了，休息 ${Math.ceil(cooldown / 1000)} 秒再玩吧`, '😴')
    }
  }

  const doWear = (item: ShopItem) => {
    const on = act((pp) => toggleWear(pp, item.id))
    sfx('pop')
    if (on) {
      react('happy', item.emoji, petWearSay(item.name))
      void speak(say(item))
    }
  }

  const doBg = (item: ShopItem) => {
    if (act((pp) => setBackground(pp, item.id))) {
      sfx('whoosh')
      void speak(say(item))
    }
  }

  const doDeco = (item: ShopItem) => {
    const r = act((pp) => toggleDeco(pp, item.id))
    if (r === 'full') {
      sfx('bonk')
      return toast(`最多摆 ${MAX_DECO} 件家具，先收起一件吧`, '📦')
    }
    sfx('pop')
    if (r === 'on') void speak(say(item))
  }

  const bubble = line ?? (egg ? VOICE.petEgg : PET_LINES[feeling][Math.floor(now / 20000) % PET_LINES[feeling].length])
  const foods = [...FOODS].sort((a, b) => (p.items[b.id] ? 1 : 0) - (p.items[a.id] ? 1 : 0))
  const wears = SHOP.filter((x) => x.kind === 'wear' && p.owned.includes(x.id))
  const bgs = SHOP.filter((x) => x.kind === 'bg' && p.owned.includes(x.id))
  const decos = SHOP.filter((x) => x.kind === 'deco' && p.owned.includes(x.id))
  const tour = (id: Tab) => TABS.find((t) => t.id === id)?.tour

  return (
    <Page
      title={`${pet.name}的家`}
      emoji="🏠"
      actions={
        <>
          <Coins n={p.coins} />
          <Btn size="sm" color="#ff9d2e" sound="nav" onClick={() => go('/shop')} data-tour="pet-shop">
            <Pic e="🛍️" className="m-pic-lg" /> 商店
          </Btn>
        </>
      }
    >
      <Room bg={p.room.bg} deco={p.room.deco} className="pet-room" data-tour="pet-room">
        <div className="bubble room-bubble">
          {bubble}
          <Speaker say={bubble} size="sm" />
        </div>
        <button type="button" className={`pet-wrap ${action ?? ''}`} onClick={pat} aria-label={egg ? '摸一摸宠物蛋' : `摸一摸${pet.name}`}>
          <span key={`pet-${pop?.id ?? 0}`} className={pop ? (egg ? 'pet-squish egg' : 'pet-squish') : 'pet-still'}>
            <PetArt species={pet.species} stage={info.stage} progress={egg ? info.into / info.need : 0} wear={pet.wear} feeling={feeling} action={action} />
          </span>
          {pop && (
            <span key={`pop-${pop.id}`} className={`pet-pop${pop.hearts ? ' hearts' : ''}`} aria-hidden="true">
              <Pic e={pop.pic} className="p0" />
              {pop.hearts && (
                <>
                  <Pic e="💗" className="p1" />
                  <Pic e="💕" className="p2" />
                </>
              )}
            </span>
          )}
        </button>
      </Room>

      <section className="card pet-status">
        <div className="row between middle">
          <h2>
            {pet.name} <span className="small muted">{SPECIES_MAP[pet.species].name}</span>
          </h2>
          <span className="chip stage-chip">
            {egg ? (
              <>
                <Pic e="🥚" /> 宠物蛋
              </>
            ) : (
              <>
                <Icon name="star-fill" /> Lv {info.level} · {STAGE_NAMES[info.stage]}
              </>
            )}
          </span>
        </div>
        <div className="stat-line">
          <span className="stat-name">
            <Pic e={egg ? '🐣' : '⭐'} /> {egg ? '孵化' : '经验'}
          </span>
          <Bar value={info.into} max={info.need} color="#a46cff" label="经验" />
          <span className="small muted">
            {info.into}/{info.need}
          </span>
        </div>
        {!egg && (
          <>
            <div className="stat-line">
              <span className="stat-name">
                <Pic e="🍚" /> 吃饱
              </span>
              <Bar value={pet.fullness} max={100} color={pet.fullness < 35 ? '#ff5c5c' : '#ff9d2e'} label="吃饱" />
              <span className="small muted">{Math.round(pet.fullness)}</span>
            </div>
            <div className="stat-line">
              <span className="stat-name">
                <Pic e="😊" /> 开心
              </span>
              <Bar value={pet.mood} max={100} color={pet.mood < 35 ? '#ff5c5c' : '#ff5c8a'} label="开心" />
              <span className="small muted">{Math.round(pet.mood)}</span>
            </div>
          </>
        )}
        <p className="small muted pet-hint">
          {!egg && <Pic e={fast ? '🚀' : '💡'} className="hint-pic" />}
          {egg
            ? '答对题目、玩游戏、闯关，都会给蛋宝宝经验。经验满了就孵出来啦！'
            : fast
              ? '吃饱又开心：现在答对一题，宠物得 3 点经验！'
              : '喂饱它、陪它玩，答对一题就能多得经验哦。'}
          {!egg && grow && ` 升到 ${grow.level} 级会长成「${STAGE_NAMES[grow.stage]}」。`}
        </p>
        {!egg && (
          <div className="row wrap pet-actions">
            <Btn color="#2fb85a" onClick={doPlay} className={cooldown > 0 ? 'dim' : ''} sound={null}>
              <Pic e={cooldown > 0 ? '😴' : '🎾'} className="m-pic-lg" /> {cooldown > 0 ? `休息中 ${Math.ceil(cooldown / 1000)} 秒` : '一起玩'}
            </Btn>
            <Btn color="#0094d8" sound="nav" onClick={() => go('/map')}>
              <Pic e="🚇" className="m-pic-lg" /> 带它去学拼音
            </Btn>
          </div>
        )}
      </section>

      <div className="tabs pet-tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={t.id === tab}
            className={t.id === tab ? 'tab on' : 'tab'}
            data-tour={t.id === tab ? undefined : t.tour}
            onClick={() => setTab(t.id)}
          >
            <Pic e={t.pic} className="m-pic-lg" /> {t.label}
          </button>
        ))}
      </div>

      {tab === 'food' && (
        <section className="card" data-tour={tour('food')}>
          {egg && <p className="small muted">蛋宝宝还不会吃东西，孵出来以后再喂吧。</p>}
          <div className="item-grid">
            {foods.map((f) => {
              const n = p.items[f.id] ?? 0
              return (
                <button
                  key={f.id}
                  type="button"
                  className={n ? 'item-card' : 'item-card empty'}
                  disabled={egg}
                  data-sfx={n ? undefined : 'nav'}
                  onClick={() => (n ? doFeed(f) : go('/shop'))}
                >
                  <span className="item-emoji">
                    <Pic e={f.emoji} />
                  </span>
                  {n > 0 && <span className="item-count">×{n}</span>}
                  <span className="item-name">{f.name}</span>
                  <span className="py small">{f.py}</span>
                  <span className={n ? 'chip feed-chip' : 'chip'}>
                    {n ? (
                      <>
                        <Icon name="fork-knife-fill" /> 喂它
                      </>
                    ) : (
                      <>
                        <Icon name="storefront-fill" /> 去买
                      </>
                    )}
                  </span>
                </button>
              )
            })}
          </div>
        </section>
      )}

      {tab === 'wear' && (
        <section className="card" data-tour={tour('wear')}>
          {egg && <p className="small muted">孵出来以后才能打扮哦。</p>}
          {wears.length === 0 ? (
            <Empty text={`还没有衣服和帽子，去商店给${pet.name}挑一件吧！`} />
          ) : (
            <div className="item-grid">
              {wears.map((w) => {
                const on = w.slot ? pet.wear[w.slot] === w.id : false
                return (
                  <button key={w.id} type="button" className={on ? 'item-card on' : 'item-card'} disabled={egg} data-sfx="select" onClick={() => doWear(w)}>
                    <span className="item-emoji">
                      <Pic e={w.emoji} />
                    </span>
                    <span className="item-name">{w.name}</span>
                    <span className="py small">{w.py}</span>
                    <OnChip on={on} yes="穿着" no="穿上" />
                  </button>
                )
              })}
            </div>
          )}
        </section>
      )}

      {tab === 'room' && (
        <section className="card">
          <h3>
            <Pic e="🖼️" /> 背景
          </h3>
          <div className="item-grid">
            {bgs.map((b) => {
              const on = p.room.bg === b.id
              return (
                <button key={b.id} type="button" className={on ? 'item-card on' : 'item-card'} data-sfx="select" onClick={() => doBg(b)}>
                  <span className="item-emoji">
                    <Pic e={b.emoji} />
                  </span>
                  <span className="item-name">{b.name}</span>
                  <span className="py small">{b.py}</span>
                  <OnChip on={on} yes="正在用" no="换上" />
                </button>
              )
            })}
          </div>
          <h3>
            <Pic e="🧸" /> 家具 <span className="small muted">（已摆 {p.room.deco.length}/{MAX_DECO}）</span>
          </h3>
          {decos.length === 0 ? (
            <Empty text="还没有家具，去商店买一件吧！" />
          ) : (
            <div className="item-grid">
              {decos.map((d) => {
                const on = p.room.deco.includes(d.id)
                return (
                  <button key={d.id} type="button" className={on ? 'item-card on' : 'item-card'} data-sfx="select" onClick={() => doDeco(d)}>
                    <span className="item-emoji">
                      <Pic e={d.emoji} />
                    </span>
                    <span className="item-name">{d.name}</span>
                    <span className="py small">{d.py}</span>
                    <OnChip on={on} yes="摆着" no="摆出来" />
                  </button>
                )
              })}
            </div>
          )}
        </section>
      )}
    </Page>
  )
}

function OnChip({ on, yes, no }: { on: boolean; yes: string; no: string }) {
  return on ? (
    <span className="chip ok">
      <Icon name="check-circle-fill" /> {yes}
    </span>
  ) : (
    <span className="chip">{no}</span>
  )
}

function Empty({ text }: { text: string }) {
  return (
    <div className="empty-note">
      <Pic e="🛍️" className="empty-pic" />
      <p className="muted">{text}</p>
      <Btn size="sm" color="#ff9d2e" sound="nav" onClick={() => go('/shop')}>
        <Icon name="storefront-fill" /> 去商店
      </Btn>
    </div>
  )
}
