import { markedToId } from '../lib/pinyin'
import type { Slot } from './pets'

export type ShopKind = 'food' | 'wear' | 'bg' | 'deco'

export interface ShopItem {
  id: string
  kind: ShopKind
  name: string
  py: string
  /** Word id used to read the name aloud (syllables are stitched if there is no recording). */
  say: string
  emoji: string
  price: number
  slot?: Slot
  /** Food: fullness and mood gained. */
  full?: number
  mood?: number
  /** Only obtainable from an achievement. */
  special?: boolean
  /** Background colours. */
  sky?: [string, string]
}

const say = (py: string) => py.split(' ').map(markedToId).join('_')

const I = (x: Omit<ShopItem, 'say'> & { say?: string }): ShopItem => ({ ...x, say: x.say ?? say(x.py) })

export const SHOP: ShopItem[] = [
  // 上海小吃
  I({ id: 'food-xlb', kind: 'food', name: '小笼包', py: 'xiǎo lóng bāo', emoji: '🥟', price: 8, full: 25, mood: 5 }),
  I({ id: 'food-cfz', kind: 'food', name: '粢饭团', py: 'cí fàn tuán', emoji: '🍙', price: 6, full: 20, mood: 3 }),
  I({ id: 'food-dj', kind: 'food', name: '豆浆', py: 'dòu jiāng', emoji: '🥛', price: 4, full: 12, mood: 3 }),
  I({ id: 'food-yt', kind: 'food', name: '油条', py: 'yóu tiáo', emoji: '🥖', price: 5, full: 15, mood: 3 }),
  I({ id: 'food-cym', kind: 'food', name: '葱油拌面', py: 'cōng yóu bàn miàn', emoji: '🍜', price: 10, full: 30, mood: 5 }),
  I({ id: 'food-ty', kind: 'food', name: '汤圆', py: 'tāng yuán', emoji: '🍡', price: 7, full: 20, mood: 6 }),
  I({ id: 'food-xkh', kind: 'food', name: '蟹壳黄', py: 'xiè ké huáng', emoji: '🥮', price: 8, full: 22, mood: 5 }),
  I({ id: 'food-dbt', kind: 'food', name: '大白兔奶糖', py: 'dà bái tù nǎi táng', emoji: '🍬', price: 3, full: 6, mood: 12 }),
  I({ id: 'food-xg', kind: 'food', name: '西瓜', py: 'xī guā', emoji: '🍉', price: 5, full: 15, mood: 6 }),
  I({ id: 'food-bql', kind: 'food', name: '冰淇淋', py: 'bīng qí lín', emoji: '🍦', price: 6, full: 8, mood: 15 }),

  // 打扮
  I({ id: 'hat-bow', kind: 'wear', slot: 'hat', name: '蝴蝶结', py: 'hú dié jié', emoji: '🎀', price: 30 }),
  I({ id: 'hat-flower', kind: 'wear', slot: 'hat', name: '小红花', py: 'xiǎo hóng huā', emoji: '🌺', price: 30 }),
  I({ id: 'hat-cap', kind: 'wear', slot: 'hat', name: '棒球帽', py: 'bàng qiú mào', emoji: '🧢', price: 40 }),
  I({ id: 'hat-tiger', kind: 'wear', slot: 'hat', name: '虎头帽', py: 'hǔ tóu mào', emoji: '🐯', price: 60 }),
  I({ id: 'hat-tophat', kind: 'wear', slot: 'hat', name: '魔术帽', py: 'mó shù mào', emoji: '🎩', price: 60 }),
  I({ id: 'hat-crown', kind: 'wear', slot: 'hat', name: '小皇冠', py: 'xiǎo huáng guān', emoji: '👑', price: 120 }),
  I({ id: 'hat-doctor', kind: 'wear', slot: 'hat', name: '博士帽', py: 'bó shì mào', emoji: '🎓', price: 0, special: true }),
  I({ id: 'face-glasses', kind: 'wear', slot: 'face', name: '圆眼镜', py: 'yuán yǎn jìng', emoji: '👓', price: 35 }),
  I({ id: 'face-sun', kind: 'wear', slot: 'face', name: '墨镜', py: 'mò jìng', emoji: '🕶️', price: 50 }),
  I({ id: 'neck-scarf', kind: 'wear', slot: 'neck', name: '红围巾', py: 'hóng wéi jīn', emoji: '🧣', price: 35 }),
  I({ id: 'neck-tie', kind: 'wear', slot: 'neck', name: '小领带', py: 'xiǎo lǐng dài', emoji: '👔', price: 35 }),
  I({ id: 'neck-bell', kind: 'wear', slot: 'neck', name: '小铃铛', py: 'xiǎo líng dang', emoji: '🔔', price: 45 }),
  I({ id: 'neck-medal', kind: 'wear', slot: 'neck', name: '金牌', py: 'jīn pái', emoji: '🏅', price: 0, special: true }),

  // 背景
  I({ id: 'bg-home', kind: 'bg', name: '温暖小屋', py: 'wēn nuǎn xiǎo wū', emoji: '🏠', price: 0, sky: ['#fff3e0', '#ffe0b2'] }),
  I({ id: 'bg-park', kind: 'bg', name: '公园草地', py: 'gōng yuán cǎo dì', emoji: '🌳', price: 80, sky: ['#b3e5fc', '#c5e1a5'] }),
  I({ id: 'bg-bund', kind: 'bg', name: '外滩夜景', py: 'wài tān yè jǐng', emoji: '🌃', price: 120, sky: ['#1a237e', '#5c6bc0'] }),
  I({ id: 'bg-sea', kind: 'bg', name: '海底世界', py: 'hǎi dǐ shì jiè', emoji: '🐠', price: 120, sky: ['#4fc3f7', '#0277bd'] }),
  I({ id: 'bg-candy', kind: 'bg', name: '糖果屋', py: 'táng guǒ wū', emoji: '🍭', price: 150, sky: ['#fce4ec', '#f8bbd0'] }),
  I({ id: 'bg-space', kind: 'bg', name: '太空', py: 'tài kōng', emoji: '🌌', price: 200, sky: ['#0d0d2b', '#3949ab'] }),

  // 家具
  I({ id: 'deco-bed', kind: 'deco', name: '小床', py: 'xiǎo chuáng', emoji: '🛏️', price: 40 }),
  I({ id: 'deco-teddy', kind: 'deco', name: '小熊', py: 'xiǎo xióng', emoji: '🧸', price: 40 }),
  I({ id: 'deco-ball', kind: 'deco', name: '足球', py: 'zú qiú', emoji: '⚽', price: 30 }),
  I({ id: 'deco-kite', kind: 'deco', name: '风筝', py: 'fēng zheng', emoji: '🪁', price: 45 }),
  I({ id: 'deco-piano', kind: 'deco', name: '钢琴', py: 'gāng qín', emoji: '🎹', price: 80 }),
  I({ id: 'deco-train', kind: 'deco', name: '小火车', py: 'xiǎo huǒ chē', emoji: '🚂', price: 60 }),
  I({ id: 'deco-books', kind: 'deco', name: '书架', py: 'shū jià', emoji: '📚', price: 50 }),
  I({ id: 'deco-lantern', kind: 'deco', name: '灯笼', py: 'dēng long', emoji: '🏮', price: 50 }),
  I({ id: 'deco-sunflower', kind: 'deco', name: '向日葵', py: 'xiàng rì kuí', emoji: '🌻', price: 35 }),
  I({ id: 'deco-sofa', kind: 'deco', name: '沙发', py: 'shā fā', emoji: '🛋️', price: 70 }),
  I({ id: 'deco-rocket', kind: 'deco', name: '火箭', py: 'huǒ jiàn', emoji: '🚀', price: 90 }),
  I({ id: 'deco-castle', kind: 'deco', name: '城堡', py: 'chéng bǎo', emoji: '🏰', price: 120 }),
]

export const SHOP_MAP: Record<string, ShopItem> = Object.fromEntries(SHOP.map((x) => [x.id, x]))

export const FOODS = SHOP.filter((x) => x.kind === 'food')

export const KIND_NAMES: Record<ShopKind, string> = {
  food: '上海小吃',
  wear: '打扮',
  bg: '背景',
  deco: '家具',
}

export const MAX_DECO = 6
