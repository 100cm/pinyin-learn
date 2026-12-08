import type { GameId } from './stations'
import type { QKind } from '../lib/questions'

export interface GameMeta {
  id: GameId
  name: string
  emoji: string
  desc: string
  color: string
  /** Question kinds for the generic question-based games, by station. */
  kinds?: (n: number) => QKind[]
  /** Rounds per game (default GAME_ROUNDS). */
  rounds?: number
}

const LISTEN = (n: number): QKind[] =>
  n <= 2 ? ['listen-letter'] : n === 3 || n === 4 || n === 6 ? ['listen-letter', 'listen-syllable'] : ['listen-syllable']

export const GAMES: Record<GameId, GameMeta> = {
  balloon: { id: 'balloon', name: '气球砰砰砰', emoji: '🎈', desc: '听声音，戳破对的气球', color: '#ff7aa2', kinds: LISTEN },
  fish: { id: 'fish', name: '小猫钓鱼', emoji: '🐟', desc: '听声音，钓起对的小鱼', color: '#4fc3f7', kinds: (n) => (n >= 8 ? ['listen-syllable', 'split-initial'] : LISTEN(n)) },
  mole: { id: 'mole', name: '打地鼠', emoji: '🔨', desc: '听声音，敲对的地鼠', color: '#a1887f', kinds: (n) => (n >= 3 ? ['listen-syllable'] : ['listen-letter']) },
  tone: { id: 'tone', name: '声调过山车', emoji: '🎢', desc: '听一听，是第几声？', color: '#ffb74d', kinds: () => ['listen-tone'] },
  blend: {
    id: 'blend',
    name: '魔法拼拼乐',
    emoji: '🪄',
    desc: '声母韵母碰一碰，拼出音节',
    color: '#9575cd',
    kinds: (n) => (n === 4 || n === 7 || n === 14 ? ['blend', 'blend', 'u-rule'] : ['blend']),
  },
  picture: { id: 'picture', name: '看图找拼音', emoji: '🖼️', desc: '看图听词，选出正确的拼音', color: '#81c784', kinds: () => ['pic-word'] },
  read: { id: 'read', name: '我会读', emoji: '📖', desc: '自己读拼音，找到对的图', color: '#f06292', kinds: () => ['word-pic'] },
  memory: { id: 'memory', name: '翻翻乐', emoji: '🃏', desc: '翻开卡片，找到好朋友', color: '#4db6ac' },
  sort: { id: 'sort', name: '分类小能手', emoji: '🧺', desc: '把音节送回正确的篮子', color: '#7986cb', kinds: () => ['sort'] },
  grid: { id: 'grid', name: '四线三格', emoji: '📏', desc: '字母住在哪一层？', color: '#4dd0e1', kinds: () => ['grid'] },
  trace: { id: 'trace', name: '描一描', emoji: '✏️', desc: '跟着箭头写字母', color: '#ffd54f' },
  train: { id: 'train', name: '字母小火车', emoji: '🚂', desc: '按顺序把车厢连起来', color: '#e57373' },
  split: {
    id: 'split',
    name: '拆拆乐',
    emoji: '✂️',
    desc: '把音节拆开，找声母或韵母',
    color: '#ba68c8',
    kinds: (n) => (n >= 12 ? ['split-final'] : ['split-initial']),
  },
  story: { id: 'story', name: '读句子', emoji: '📜', desc: '读一读句子，选出对的图', color: '#aed581', kinds: () => ['story'], rounds: 5 },
}

export const GAME_ROUNDS = 8
export const ALL_GAME_IDS = Object.keys(GAMES) as GameId[]
