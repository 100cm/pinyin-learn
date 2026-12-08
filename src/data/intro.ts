/**
 * 认识拼音 — a short starter course for children who have never seen pinyin.
 * The lessons live in src/intro (narration in src/intro/content.ts); the ids
 * here are what the store and achievements track.
 */
import type { Tone as TileTone } from '../components/art'

export const INTRO_IDS = ['what', 'parts', 'tones', 'grid', 'blend', 'quiz'] as const
export type IntroId = (typeof INTRO_IDS)[number]

export interface IntroMeta {
  id: IntroId
  title: string
  /** Picture (rendered with <Pic>, never as text). */
  emoji: string
  desc: string
  /** Tile behind the lesson picture. */
  tone: TileTone
  /** Lesson colour (buttons, progress). */
  color: string
}

export const INTRO_META: IntroMeta[] = [
  { id: 'what', title: '拼音是什么', emoji: '🔑', desc: '拼音是认字的小钥匙', tone: 'red', color: '#e4002b' },
  { id: 'parts', title: '声母和韵母', emoji: '🧩', desc: '一个音节拆成两块', tone: 'blue', color: '#2f7fe0' },
  { id: 'tones', title: '四个声调', emoji: '🎢', desc: '韵母头上的小帽子', tone: 'orange', color: '#ff6900' },
  { id: 'grid', title: '四线三格', emoji: '🏠', desc: '拼音住在小房子里', tone: 'green', color: '#22a559' },
  { id: 'blend', title: '拼一拼', emoji: '🤝', desc: '声母韵母碰一碰', tone: 'purple', color: '#8e6ad8' },
  { id: 'quiz', title: '小测验', emoji: '🏅', desc: '看看你学会了没有', tone: 'amber', color: '#f0a000' },
]

export const INTRO_COINS = 5

export const isIntroId = (id: string): id is IntroId => (INTRO_IDS as readonly string[]).includes(id)
