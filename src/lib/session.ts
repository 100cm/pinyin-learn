/**
 * The question-session engine shared by the question games, station quizzes,
 * daily review and 特训营 drills.
 *
 * game mode – a wrong pick greys that option out, replays the sound and the
 *             question comes back once a little later (retrieval practice).
 * quiz mode – one attempt per question; a wrong pick reveals the answer and
 *             waits for “下一题”.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { speak, stopSpeech } from './audio'
import type { Question } from './questions'
import { sfx } from './sfx'
import { act } from '../store/game'
import { applyAnswer } from '../store/logic'

export type SessionMode = 'game' | 'quiz'

interface Slot {
  q: Question
  /** A retry of a question missed earlier (doesn't count for stars). */
  again: boolean
}

type Phase = 'ask' | 'right' | 'reveal' | 'done'

interface State {
  queue: Slot[]
  idx: number
  wrong: string[]
  chosen: string | null
  combo: number
  phase: Phase
}

export interface SessionResult {
  total: number
  firstRight: number
  coins: number
  xp: number
  /** SRS keys of questions not answered right the first time. */
  missed: string[]
  bestCombo: number
  perfect: boolean
}

const fresh = (qs: Question[]): State => ({
  queue: qs.map((q) => ({ q, again: false })),
  idx: 0,
  wrong: [],
  chosen: null,
  combo: 0,
  phase: qs.length ? 'ask' : 'done',
})

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))
const isE2E = () => typeof window !== 'undefined' && !!window.__E2E__

function retryCopy(q: Question): Question {
  const options = q.kind === 'listen-tone' ? q.options : [...q.options].sort(() => Math.random() - 0.5)
  return { ...q, uid: `${q.uid}#again`, options }
}

export function useSession(questions: Question[], mode: SessionMode, onDone: (r: SessionResult) => void) {
  const [st, setSt] = useState(() => fresh(questions))
  const stats = useRef({ firstRight: 0, coins: 0, xp: 0, missed: [] as string[], bestCombo: 0 })
  const doneRef = useRef(false)
  const onDoneRef = useRef(onDone)
  useEffect(() => {
    onDoneRef.current = onDone
  })

  const slot = st.queue[st.idx] as Slot | undefined
  const q = slot?.q
  // Read the instruction aloud the first time each kind of question appears.
  const firstOfPrompt = !!q && !st.queue.slice(0, st.idx).some((s) => s.q.prompt === q.prompt)

  const intro = useCallback(
    (withPrompt: boolean) => {
      if (!q) return
      const parts: string[] = []
      if (withPrompt) parts.push(q.prompt)
      if (q.auto && q.say) parts.push(q.say)
      if (parts.length) void speak(parts.join(' '))
    },
    [q],
  )

  // New question on screen → speak it.
  useEffect(() => {
    if (st.phase !== 'ask' || !q) return
    const t = setTimeout(() => intro(firstOfPrompt), 350)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [st.idx, q?.uid])

  // Correct answer → say it once more, then move on.
  useEffect(() => {
    if (st.phase !== 'right' || !q) return
    let alive = true
    const t0 = Date.now()
    void (async () => {
      await Promise.race([speak(q.after), sleep(isE2E() ? 150 : 4500)])
      const rest = isE2E() ? 0 : Math.max(250, 900 - (Date.now() - t0))
      await sleep(rest)
      if (alive) setSt(advance)
    })()
    return () => {
      alive = false
    }
  }, [st.phase, st.idx, q])

  // Finished → report once.
  useEffect(() => {
    if (st.phase !== 'done' || doneRef.current) return
    doneRef.current = true
    const s = stats.current
    const total = questions.length
    onDoneRef.current({
      total,
      firstRight: s.firstRight,
      coins: s.coins,
      xp: s.xp,
      missed: [...new Set(s.missed)],
      bestCombo: s.bestCombo,
      perfect: total > 0 && s.firstRight === total,
    })
  }, [st.phase, questions.length])

  useEffect(() => () => stopSpeech(), [])

  const pick = (key: string) => {
    if (!slot || !q || st.phase !== 'ask' || st.wrong.includes(key)) return
    const first = st.wrong.length === 0 && !slot.again
    const correct = key === q.answer
    const combo = correct ? st.combo + 1 : 0
    const r = act((p, fx) => applyAnswer(p, fx, { keys: q.keys, correct, first, combo }))
    const s = stats.current
    s.coins += r.coins
    s.xp += r.xp
    s.bestCombo = Math.max(s.bestCombo, combo)
    if (correct) {
      sfx(combo >= 3 && combo % 5 === 0 ? 'star' : 'right')
      if (first) s.firstRight++
      setSt({ ...st, chosen: key, combo, phase: 'right' })
      return
    }
    sfx('wrong')
    if (first) s.missed.push(...q.keys)
    if (mode === 'quiz') {
      setSt({ ...st, chosen: key, combo, phase: 'reveal' })
      void speak(q.after)
      return
    }
    const queue = [...st.queue]
    if (first) queue.splice(Math.min(queue.length, st.idx + 3), 0, { q: retryCopy(q), again: true })
    setSt({ ...st, queue, wrong: [...st.wrong, key], combo })
    const hint = q.kind === 'word-pic' ? `{w:${q.answer}}` : q.say
    if (hint) setTimeout(() => void speak(hint), 350)
  }

  const next = () => {
    if (st.phase === 'reveal') setSt(advance)
  }

  const replay = () => {
    if (!q) return
    if (q.kind === 'word-pic') void speak(st.wrong.length || st.phase !== 'ask' ? `{w:${q.answer}}` : q.prompt)
    else if (q.say) void speak(q.say)
    else void speak(q.prompt)
  }

  return {
    q,
    phase: st.phase,
    wrong: st.wrong,
    chosen: st.chosen,
    combo: st.combo,
    again: !!slot?.again,
    /** Questions finished so far and the (possibly grown) total. */
    value: st.idx + (st.phase === 'right' || st.phase === 'reveal' ? 1 : 0),
    max: st.queue.length,
    pick,
    next,
    replay,
  }
}

export type Session = ReturnType<typeof useSession>

function advance(s: State): State {
  if (s.phase === 'done') return s
  if (s.idx + 1 >= s.queue.length) return { ...s, phase: 'done', wrong: [], chosen: null }
  return { ...s, idx: s.idx + 1, wrong: [], chosen: null, phase: 'ask' }
}
