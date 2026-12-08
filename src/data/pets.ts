export type Species = 'dragon' | 'panda' | 'cat' | 'bunny'
export type Slot = 'hat' | 'face' | 'neck'

export interface SpeciesMeta {
  id: Species
  name: string
  py: string
  desc: string
  color: string
}

export const SPECIES: SpeciesMeta[] = [
  { id: 'dragon', name: '龙宝', py: 'lóng bǎo', desc: '勇敢的小龙，最爱喷小火花', color: '#5ccf8f' },
  { id: 'panda', name: '团团', py: 'tuán tuán', desc: '圆滚滚的熊猫，爱吃又爱睡', color: '#5c5c66' },
  { id: 'cat', name: '咪咪', py: 'mī mī', desc: '机灵的小猫，最会抓小鱼', color: '#ffb35c' },
  { id: 'bunny', name: '跳跳', py: 'tiào tiào', desc: '蹦蹦跳跳的小兔子', color: '#ff9ec4' },
]

export const SPECIES_MAP = Object.fromEntries(SPECIES.map((s) => [s.id, s])) as Record<Species, SpeciesMeta>

export const HATCH_XP = 20

export type Stage = 'egg' | 'baby' | 'kid' | 'teen' | 'master'

export const STAGE_NAMES: Record<Stage, string> = {
  egg: '宠物蛋',
  baby: '宝宝',
  kid: '小朋友',
  teen: '少年',
  master: '传说',
}

export function xpForNext(level: number): number {
  return 40 + level * 20
}

export function petLevel(xp: number): { level: number; into: number; need: number } {
  if (xp < HATCH_XP) return { level: 0, into: xp, need: HATCH_XP }
  let level = 1
  let rest = xp - HATCH_XP
  while (rest >= xpForNext(level)) {
    rest -= xpForNext(level)
    level++
  }
  return { level, into: rest, need: xpForNext(level) }
}

export function stageOf(level: number): Stage {
  if (level <= 0) return 'egg'
  if (level < 5) return 'baby'
  if (level < 10) return 'kid'
  if (level < 15) return 'teen'
  return 'master'
}

/** Needs drop slowly and never below 10: the pet gets hungry, never ill. */
export const FULL_DECAY_MS = 30 * 60 * 1000
export const MOOD_DECAY_MS = 40 * 60 * 1000
export const NEED_FLOOR = 10
