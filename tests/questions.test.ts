import { describe, expect, it } from 'vitest'
import { LETTER_MAP } from '../src/data/letters'
import { QUIZ_LENGTH, STATIONS } from '../src/data/stations'
import { WORD_MAP } from '../src/data/vocab'
import { syllableStation } from '../src/lib/items'
import { markedToId } from '../src/lib/pinyin'
import {
  DRILLS,
  QUIZ_KINDS,
  buildQuiz,
  drillQuestions,
  makeQuestion,
  memoryPairs,
  qToneMark,
  qURule,
  questionForKey,
  syllableDistractors,
  trainSet,
  type Question,
} from '../src/lib/questions'
import { makeRng } from '../src/lib/rng'

function checkQuestion(q: Question, n: number) {
  const where = `${q.uid} @${n}`
  expect(q.options.length, where).toBeGreaterThanOrEqual(2)
  expect(q.options.map((o) => o.key), where).toContain(q.answer)
  const keys = q.options.map((o) => o.key)
  expect(new Set(keys).size, where).toBe(keys.length)
  const texts = q.options.filter((o) => o.text).map((o) => o.text)
  expect(new Set(texts).size, `${where} ${texts}`).toBe(texts.length)
  const emojis = q.options.filter((o) => o.emoji).map((o) => o.emoji)
  expect(new Set(emojis).size, where).toBe(emojis.length)
  // Options never use letters the child hasn't met yet.
  if (['listen-letter', 'split-initial', 'split-final', 'letter-pic'].includes(q.kind)) {
    for (const k of keys) expect(LETTER_MAP[k].station, `${where} ${k}`).toBeLessThanOrEqual(n)
  }
  if (['listen-syllable', 'blend', 'listen-tone'].includes(q.kind) && n >= 3) {
    for (const k of keys) expect(syllableStation(k), `${where} ${k}`).toBeLessThanOrEqual(n)
  }
  if (q.kind === 'word-pic') for (const k of keys) expect(WORD_MAP[k], where).toBeDefined()
}

describe('question generator', () => {
  it('builds valid questions of every quiz kind for every station', () => {
    const rng = makeRng(1)
    for (const s of STATIONS) {
      for (const kind of QUIZ_KINDS[s.n]) {
        let made = 0
        for (let i = 0; i < 25; i++) {
          const q = makeQuestion(kind, s.n, { n: s.n, rng }, new Set())
          if (q) {
            made++
            checkQuestion(q, s.n)
          }
        }
        expect(made, `${kind} @${s.n}`).toBeGreaterThan(15)
      }
    }
  })

  it('fills every quiz', () => {
    for (const s of STATIONS) {
      for (let seed = 0; seed < 5; seed++) {
        const qs = buildQuiz(s.n, QUIZ_LENGTH[s.kind], { n: s.n, rng: makeRng(seed) })
        expect(qs.length, `station ${s.n}`).toBe(QUIZ_LENGTH[s.kind])
        qs.forEach((q) => checkQuestion(q, s.n))
      }
    }
  })

  it('prefers confusable distractors', () => {
    const ds = syllableDistractors('zhi1', { n: 18, rng: makeRng(3) }, 3, 'sound')
    expect(ds.some((d) => d.startsWith('zi') || d.startsWith('chi') || d.startsWith('shi'))).toBe(true)
  })

  it('places tone marks by the rule', () => {
    const q = qToneMark('liu2', { n: 18, rng: makeRng(2) })!
    expect(q.answer).toBe('liú')
    expect(q.options.map((o) => o.text)).toContain('líu')
    const h = qToneMark('hao3', { n: 18, rng: makeRng(2) })!
    expect(h.answer).toBe('hǎo')
  })

  it('applies the ü rule both ways', () => {
    const ju = qURule('ju2', { n: 18, rng: makeRng(2) })!
    expect(ju.answer).toBe('jú')
    expect(ju.options.map((o) => o.text).sort()).toEqual(['jú', 'jǘ'].sort())
    const lv = qURule('lv4', { n: 18, rng: makeRng(2) })!
    expect(lv.answer).toBe('lǜ')
    expect(lv.options.map((o) => o.text)).toContain('lù')
  })

  it('builds drills from minimal pairs', () => {
    for (const d of DRILLS) {
      const qs = drillQuestions(d.id, { n: Math.max(d.after, 16), rng: makeRng(5) })
      expect(qs.length, d.id).toBeGreaterThanOrEqual(8)
      qs.forEach((q) => checkQuestion(q, 18))
    }
    const fc = drillQuestions('flat-curled', { n: 9, rng: makeRng(9) })
    const pairQ = fc.find((q) => q.kind === 'listen-syllable')!
    const ids = pairQ.options.map((o) => o.key)
    const flat = ids.some((x) => /^[zcs][^h]/.test(x))
    const curled = ids.some((x) => /^[zcs]h/.test(x))
    expect(flat && curled).toBe(true)
  })

  it('makes review questions for every key type', () => {
    const ctx = { n: 18, rng: makeRng(4) }
    for (const key of ['L:b', 'L:ang', 'L:zhi', 'S:ma3', 'S:xue2', 'V:ping2_guo3', 'T:3']) {
      const q = questionForKey(key, ctx)
      expect(q, key).not.toBeNull()
      checkQuestion(q!, 18)
    }
  })

  it('makes train and memory sets', () => {
    for (const n of [5, 10, 11, 17]) {
      const t = trainSet(n, { n, rng: makeRng(n) })
      expect(t.items.length).toBeGreaterThanOrEqual(4)
    }
    for (const n of [1, 2, 5, 10, 14]) {
      const pairs = memoryPairs(n, { n, rng: makeRng(n) })
      expect(pairs.length).toBeGreaterThanOrEqual(n === 1 ? 3 : 6)
      expect(new Set(pairs.map((p) => p.emoji)).size).toBe(pairs.length)
    }
  })

  it('round-trips marked text used in pic-word options', () => {
    expect(markedToId('guǒ')).toBe('guo3')
  })
})
