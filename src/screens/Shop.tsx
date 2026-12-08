import { useState } from 'react'
import { Icon, Pic } from '../components/art'
import { Btn, Coins, Page, Speaker, Tabs } from '../components/ui'
import { ACHIEVEMENTS } from '../data/achievements'
import type { Slot } from '../data/pets'
import { KIND_NAMES, MAX_DECO, SHOP, SHOP_MAP, type ShopItem, type ShopKind } from '../data/shop'
import { speak } from '../lib/audio'
import { sfx } from '../lib/sfx'
import { PetArt } from '../pet/PetArt'
import { Room } from '../pet/Room'
import { act, useProfile } from '../store/game'
import { MAX_FOOD, buy, setBackground, toggleDeco, toggleWear } from '../store/logic'
import { petFeeling, petInfo, petNow } from '../store/selectors'
import { toast } from '../store/ui'

const KINDS: ShopKind[] = ['food', 'wear', 'bg', 'deco']
const KIND_PIC: Record<ShopKind, string> = { food: '🥟', wear: '🎀', bg: '🖼️', deco: '🧸' }
const SLOT_TEXT: Record<Slot, string> = { hat: '戴在头上', face: '戴在脸上', neck: '戴在脖子上' }

function describe(x: ShopItem): string {
  if (x.kind === 'food') return `吃饱 +${x.full ?? 0} · 开心 +${x.mood ?? 0}`
  if (x.kind === 'wear') return x.slot ? SLOT_TEXT[x.slot] : '打扮用'
  if (x.kind === 'bg') return '换一个家园背景'
  return '摆在家里'
}

function Price({ n }: { n: number }) {
  return (
    <span className="price-tag">
      <Pic e="🪙" />
      {n}
    </span>
  )
}

export function Shop() {
  const p = useProfile()
  const [tab, setTab] = useState<ShopKind>('food')
  const [sel, setSel] = useState<string | null>(null)
  /** Restarts the purchase / "not enough coins" animations. */
  const [boom, setBoom] = useState(0)
  const [poor, setPoor] = useState(0)
  const pet = petNow(p.pet)
  const info = petInfo(pet)
  const item = sel ? SHOP_MAP[sel] : null

  // Preview: try clothes, backgrounds and furniture on before buying.
  const wear = item?.kind === 'wear' && item.slot ? { ...pet.wear, [item.slot]: item.id } : pet.wear
  const bg = item?.kind === 'bg' ? item.id : p.room.bg
  const deco = item?.kind === 'deco' && !p.room.deco.includes(item.id) ? [...p.room.deco.slice(0, MAX_DECO - 1), item.id] : p.room.deco

  const choose = (x: ShopItem) => {
    setSel(x.id)
    setBoom(0)
    setPoor(0)
    void speak(`{w:${x.say}}`)
  }

  const doBuy = (x: ShopItem) => {
    const r = act((pp, fx) => buy(pp, fx, x.id))
    if (r === 'ok') {
      sfx('coin')
      setBoom((n) => n + 1)
      toast(x.kind === 'food' ? `买到一份${x.name}！去家园喂给${pet.name}吃吧` : `买到了${x.name}！`, x.emoji)
    } else if (r === 'poor') {
      sfx('bonk')
      setPoor((n) => n + 1)
      toast(`金币不够，还差 ${x.price - p.coins} 个。去学拼音赚金币吧！`, '🪙')
    } else if (r === 'full') {
      sfx('bonk')
      toast(`${x.name}已经有 ${MAX_FOOD} 个啦，先喂给${pet.name}吃吧`, x.emoji)
    } else if (r === 'owned') toast('已经有啦', '✅')
    else toast('完成成就才能得到哦', '🏆')
  }

  const applyItem = (x: ShopItem) => {
    if (x.kind === 'deco' && act((pp) => toggleDeco(pp, x.id)) === 'full') {
      sfx('bonk')
      return toast(`最多摆 ${MAX_DECO} 件家具，先收起一件吧`, '📦')
    }
    sfx('pop')
    if (x.kind === 'wear') act((pp) => toggleWear(pp, x.id))
    else if (x.kind === 'bg') act((pp) => setBackground(pp, x.id))
  }

  const owned = (x: ShopItem) => x.kind !== 'food' && p.owned.includes(x.id)

  const action = (x: ShopItem) => {
    if (x.kind === 'food') {
      const n = p.items[x.id] ?? 0
      return (
        <Btn color={p.coins >= x.price ? '#ff9d2e' : '#bbb'} sound={null} onClick={() => doBuy(x)}>
          买一份 <Price n={x.price} />
          {n > 0 && <span className="small"> （有 {n} 份）</span>}
        </Btn>
      )
    }
    if (!owned(x)) {
      if (x.special) {
        const a = ACHIEVEMENTS.find((y) => y.reward === x.id)
        return (
          <span className="chip prize-chip">
            <Pic e="🏆" /> 完成成就「{a?.title ?? '？'}」就能得到
          </span>
        )
      }
      return (
        <Btn color={p.coins >= x.price ? '#ff9d2e' : '#bbb'} sound={null} onClick={() => doBuy(x)}>
          买下 <Price n={x.price} />
        </Btn>
      )
    }
    if (x.kind === 'wear') {
      const on = x.slot ? p.pet.wear[x.slot] === x.id : false
      return (
        <Btn sound="select" onClick={() => applyItem(x)}>
          {on ? '脱下来' : '穿上'}
        </Btn>
      )
    }
    if (x.kind === 'bg')
      return p.room.bg === x.id ? (
        <span className="chip ok">
          <Icon name="check-circle-fill" /> 正在用
        </span>
      ) : (
        <Btn sound="select" onClick={() => applyItem(x)}>
          换上
        </Btn>
      )
    return (
      <Btn sound="select" onClick={() => applyItem(x)}>
        {p.room.deco.includes(x.id) ? '收起来' : '摆出来'}
      </Btn>
    )
  }

  return (
    <Page title="商店" emoji="🛍️" actions={<Coins n={p.coins} />}>
      <Room bg={bg} deco={deco} className="shop-preview">
        <PetArt species={pet.species} stage={info.stage} progress={info.stage === 'egg' ? info.into / info.need : 0} wear={wear} feeling={petFeeling(pet)} action={item ? 'happy' : null} />
      </Room>

      <section className="card shop-detail" aria-live="polite">
        {item ? (
          <>
            <span className="shop-detail-pic">
              <Pic key={`${item.id}-${boom}`} e={item.emoji} className={boom ? 'bought' : ''} />
              {boom > 0 && (
                <span key={boom} className="buy-boom" aria-hidden="true">
                  <Pic e="✨" className="b1" />
                  <Pic e="🪙" className="b2" />
                  <Pic e="✨" className="b3" />
                  <Pic e="🪙" className="b4" />
                </span>
              )}
            </span>
            <div className="grow">
              <strong>{item.name}</strong>
              <div className="row middle">
                <span className="py">{item.py}</span>
                <Speaker say={`{w:${item.say}}`} size="sm" />
              </div>
              <div className="small muted">
                {describe(item)}
                {item.kind === 'wear' && info.stage === 'egg' && ' · 宠物孵出来以后才能穿'}
              </div>
            </div>
            <span key={poor} className={poor ? 'shop-act no-coins' : 'shop-act'}>
              {action(item)}
            </span>
          </>
        ) : (
          <p className="muted shop-hint">
            <Pic e="👆" /> 点一点商品，先看看效果，再决定买不买哦！
          </p>
        )}
      </section>

      <Tabs<ShopKind>
        tabs={KINDS.map((k) => ({
          id: k,
          label: (
            <>
              <Pic e={KIND_PIC[k]} className="m-pic-lg" /> {KIND_NAMES[k]}
            </>
          ),
        }))}
        value={tab}
        onChange={(k) => {
          setTab(k)
          setSel(null)
        }}
      />

      <div className="item-grid shop-grid">
        {SHOP.filter((x) => x.kind === tab).map((x) => {
          const has = owned(x)
          const n = x.kind === 'food' ? (p.items[x.id] ?? 0) : 0
          return (
            <button
              key={x.id}
              type="button"
              className={`item-card${sel === x.id ? ' sel' : ''}${has ? ' owned' : ''}${x.special && !has ? ' prize' : ''}`}
              data-sfx="select"
              onClick={() => choose(x)}
            >
              <span className="item-emoji">
                <Pic e={x.emoji} />
              </span>
              {n > 0 && <span className="item-count">×{n}</span>}
              <span className="item-name">{x.name}</span>
              <span className="py small">{x.py}</span>
              {has ? (
                <span className="chip ok">
                  <Icon name="check-circle-fill" /> 已拥有
                </span>
              ) : x.special ? (
                <span className="chip prize-chip">
                  <Pic e="🏆" /> 奖品
                </span>
              ) : (
                <span className={p.coins >= x.price ? 'chip price' : 'chip price poor'}>
                  <Price n={x.price} />
                </span>
              )}
            </button>
          )
        })}
      </div>
    </Page>
  )
}
