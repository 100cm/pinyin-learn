import { useState } from 'react'
import { sylText } from '../lib/items'
import { INITIALS } from '../lib/pinyin'
import { sfx } from '../lib/sfx'
import { SHOW, type Line, type Parted } from './content'
import type { StepApi } from './types'

export const E2E = () => !!window.__E2E__
export const reduced = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export function shuffle<T>(xs: readonly T[]): T[] {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** The parts of a line, spoken one after another. */
export const lineParts = (line: Line): readonly string[] => (typeof line === 'string' ? [line] : line)

export const TONE_NAME = ['', '一声', '二声', '三声', '四声'] as const
export const FLOORS = ['上格', '中格', '下格'] as const

/** How a sound token is written: [m] → m, {mao1} → māo, {w:ma1_ma5} → mā ma. */
export function tokenText(letter: string | undefined, sound: string | undefined): string {
  if (letter) return letter
  const id = sound ?? ''
  if (id.startsWith('w:')) return id.slice(2).split('_').map(sylText).join(' ')
  return SHOW[id] ?? sylText(id)
}

const INITIALS_LONG_FIRST = [...INITIALS].sort((a, b) => b.length - a.length)

export const initialOf = (text: string) => INITIALS_LONG_FIRST.find((x) => text.startsWith(x)) ?? ''

/** The written 声母 and 韵母 of a taken-apart syllable: mao1 → m + āo. */
export function partsOf(w: Parted): { ini: string; fin: string } {
  const ini = w.sayIni.slice(1, -1)
  return { ini, fin: sylText(w.id).slice(ini.length) }
}

/**
 * Right / wrong logic shared by every check: right → cheer and open 继续;
 * wrong → buzz, grey it out and give a hint. After two misses the answer glows.
 */
export function useChoice(api: StepApi, o: { right: (k: string) => boolean; sayRight: Line; sayWrong: Line | ((k: string) => Line) }) {
  const [wrong, setWrong] = useState<string[]>([])
  const [got, setGot] = useState<string | null>(null)
  const pick = (k: string) => {
    if (got !== null || wrong.includes(k)) return
    if (o.right(k)) {
      sfx('right')
      setGot(k)
      api.answer(true)
      api.done()
      void api.say(o.sayRight, 'right')
    } else {
      sfx('wrong')
      setWrong((w) => [...w, k])
      api.answer(false)
      void api.say(typeof o.sayWrong === 'function' ? o.sayWrong(k) : o.sayWrong, 'wrong')
    }
  }
  const state = (k: string) =>
    got === k ? 'right' : wrong.includes(k) ? 'wrong' : got !== null ? 'off' : wrong.length >= 2 && o.right(k) ? 'hint' : undefined
  return { pick, state, got, wrong }
}

/** Lesson k opens once the one before it is done (or a parent unlocked everything). */
export const lessonOpen = (done: readonly string[], unlockAll: boolean, ids: readonly string[], k: number) =>
  unlockAll || k === 0 || done.includes(ids[k]) || done.includes(ids[k - 1])
