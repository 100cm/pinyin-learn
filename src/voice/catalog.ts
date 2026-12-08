/**
 * Everything the game can say aloud.
 *
 * `npm run voice` (scripts/gen-voice.ts) pre-records one narrator clip per
 * sentence and per multi-syllable word listed here, and the tests check that the
 * clip manifest covers it. Node-importable: no React, no DOM.
 *
 * If a screen starts saying something new, add it to src/voice/lines.ts (or to
 * the data it comes from) and make sure it is enumerated below.
 */
import { ACHIEVEMENTS } from '../data/achievements'
import { FINAL_ORDER, INITIAL_ORDER, LETTERS, WHOLE_ORDER } from '../data/letters'
import { SPECIES, stageOf } from '../data/pets'
import { SHOP } from '../data/shop'
import { PASS_RATIO, QUIZ_LENGTH, STATIONS, TIPS } from '../data/stations'
import { SENTENCES, sentenceTokens, VOCAB } from '../data/vocab'
import { introVoiceLines } from '../intro/content'
import { syllablesUpTo } from '../lib/items'
import { exampleSyllables } from '../lib/learn'
import { phraseToIds } from '../lib/pinyin'
import {
  buildQuiz,
  DRILLS,
  drillQuestions,
  makeQuestion,
  memoryPairs,
  qGrid,
  qSort,
  questionForKey,
  SORT_SCHEMES,
  sortItems,
  type QKind,
  type Question,
  type SortScheme,
} from '../lib/questions'
import { makeRng } from '../lib/rng'
import { isNarratedWord, narrationOf, wordsOf } from '../lib/speech'
import { letterWordSay, sentenceSay } from '../lib/text'
import { achievementNews, stationNews } from '../store/logic'
import { tourVoiceLines } from '../tour/content'
import {
  celebrationSay,
  CHEERS,
  hatchSay,
  lettersDoneSay,
  levelSay,
  PAT_LINES,
  PET_LINES,
  petAteSay,
  petWearSay,
  quizIntroSay,
  RESULT_HEADS,
  speciesSay,
  SPOKEN_LEVELS,
  stationIntroSay,
  traceDoneSay,
  traceStartSay,
  trainNextSay,
  trainStartSay,
  VOICE,
} from './lines'

/** Every question kind (a Record so a new kind is a type error until it's listed). */
const KINDS: Record<QKind, true> = {
  'listen-letter': true,
  'listen-syllable': true,
  'listen-tone': true,
  'letter-pic': true,
  'pic-word': true,
  'word-pic': true,
  blend: true,
  'split-initial': true,
  'split-final': true,
  'tone-mark': true,
  'u-rule': true,
  sort: true,
  grid: true,
  story: true,
}
export const QUESTION_KINDS = Object.keys(KINDS) as QKind[]

const TRAIN_TABLES = [
  ['声母表', INITIAL_ORDER],
  ['韵母表', FINAL_ORDER],
  ['整体认读音节', WHOLE_ORDER],
] as const

/** Everything a question can make the game say (see useSession in lib/session.ts). */
export function questionLines(q: Question): string[] {
  const out = [q.prompt, q.say, q.after, `${q.prompt} ${q.say}`]
  if (q.kind === 'word-pic') out.push(`{w:${q.answer}}`)
  return out
}

function questionMarkup(): string[] {
  const out: string[] = []
  const add = (q: Question | null) => {
    if (q) out.push(...questionLines(q))
  }
  for (const s of STATIONS) {
    for (let seed = 1; seed <= 3; seed++) {
      const rng = makeRng(s.n * 1000 + seed)
      for (const kind of QUESTION_KINDS) {
        const used = new Set<string>()
        for (let i = 0; i < 8; i++) add(makeQuestion(kind, s.n, { n: s.n, rng }, used))
      }
      buildQuiz(s.n, QUIZ_LENGTH[s.kind], { n: s.n, rng }).forEach(add)
    }
  }
  const last = STATIONS.length
  const ctx = (seed: number) => ({ n: last, rng: makeRng(seed) })
  // Template parts that depend on the item: 四线三格 zones, sort buckets.
  for (const l of LETTERS) add(qGrid(l.id, ctx(7)))
  for (const scheme of Object.keys(SORT_SCHEMES) as SortScheme[]) for (const item of sortItems(scheme, last)) add(qSort(item, scheme))
  for (const d of DRILLS) for (let seed = 1; seed <= 3; seed++) drillQuestions(d.id, ctx(seed), 30).forEach(add)
  // Review builds questions from spaced-repetition keys.
  const keys = [
    ...LETTERS.map((l) => `L:${l.id}`),
    ...syllablesUpTo(last).map((id) => `S:${id}`),
    ...VOCAB.map((w) => `V:${w.id}`),
    ...[1, 2, 3, 4].map((t) => `T:${t}`),
  ]
  for (const seed of [1, 2]) {
    const c = ctx(seed)
    for (const k of keys) add(questionForKey(k, c))
  }
  return out
}

/** All speech markup the game can produce. */
export function voiceCatalog(): string[] {
  const out = new Set<string>()
  const add = (...xs: string[]) => xs.forEach((x) => x && out.add(x))

  add(...Object.values(VOICE), ...CHEERS, ...Object.values(RESULT_HEADS), ...Object.values(PET_LINES).flat(), ...PAT_LINES)

  // Pet & shop
  for (const s of SPECIES) add(speciesSay(s))
  for (const item of SHOP) {
    add(`{w:${item.say}}`)
    if (item.kind === 'food') add(petAteSay(item.name))
    if (item.kind === 'wear') add(petWearSay(item.name))
  }

  // Stations, celebrations
  for (const s of STATIONS) {
    const total = QUIZ_LENGTH[s.kind]
    add(stationIntroSay(s), lettersDoneSay(s), quizIntroSay(s, total, Math.ceil(total * PASS_RATIO)))
    add(celebrationSay(stationNews(s.n)))
  }
  for (const a of ACHIEVEMENTS) add(celebrationSay(achievementNews(a)))
  add(hatchSay())
  // Several levels can be gained at once, so any stage a level-up reaches can follow any level
  // (a hatched pet starts as a baby, so growing always ends in a later stage).
  const levels = Array.from({ length: SPOKEN_LEVELS }, (_, i) => i + 2)
  const stages = [...new Set(levels.map(stageOf))].filter((st) => st !== stageOf(1))
  for (const level of levels) {
    add(levelSay(level, null))
    for (const st of stages) add(levelSay(level, st))
  }

  // Letters, tips, words, sentences
  for (const l of LETTERS) {
    const word = letterWordSay(l)
    add(`[${l.id}]`, l.rhyme, `[${l.id}] ${l.rhyme}`, word, `[${l.id}] ${word}`)
    for (const e of exampleSyllables(l, STATIONS.length)) add(e.say)
    add(traceStartSay(l.id), traceDoneSay(l.id), trainNextSay(l.id))
  }
  for (const [title, order] of TRAIN_TABLES) for (const id of order) add(trainStartSay(title, id))
  for (const t of Object.values(TIPS)) add(t.say)
  for (const w of VOCAB) add(`{w:${w.id}}`)
  for (const s of SENTENCES) add(sentenceSay(s.py))

  // Games & questions
  for (const s of STATIONS) for (const p of memoryPairs(s.n, { n: s.n, rng: makeRng(s.n) })) add(p.say)
  add(...questionMarkup())

  // Starter course & guided tours
  add(...introVoiceLines(), ...tourVoiceLines())
  return [...out]
}

/** Unique narration sentences (each one is a clip `audio/v/<voiceKey>.mp3`). */
export function narrationSentences(markup = voiceCatalog()): string[] {
  return [...new Set(markup.flatMap(narrationOf))].sort()
}

/** Word ids that get a narrator clip (`audio/vw/<id>.mp3`). */
export function narratedWordIds(markup = voiceCatalog()): string[] {
  return [...new Set(markup.flatMap(wordsOf))].filter(isNarratedWord).sort()
}

// ── words: id → 汉字 ─────────────────────────────────────────────────────────

const PUNCT = /[，。！？、,.!?]/

/** A sentence's clauses as word ids with their 汉字, matching sentenceSay(). */
export function sentenceClauses(hanzi: string, py: string): { id: string; hanzi: string }[] {
  const chars = [...hanzi].filter((c) => !PUNCT.test(c) && c.trim())
  const out: { id: string; hanzi: string }[] = []
  let ids: string[] = []
  let text = ''
  let i = 0
  for (const t of sentenceTokens(py)) {
    ids.push(t.id)
    text += chars[i++] ?? ''
    if (t.punct) {
      out.push({ id: ids.join('_'), hanzi: text })
      ids = []
      text = ''
    }
  }
  if (ids.length) out.push({ id: ids.join('_'), hanzi: text })
  if (i !== chars.length) throw new Error(`sentence "${hanzi}" doesn't match its pinyin "${py}"`)
  return out
}

/** 汉字 of every word the game can say, keyed by word id (ping2_guo3 → 苹果). */
export function voiceWords(): Record<string, string> {
  const out: Record<string, string> = {}
  const put = (id: string, hanzi: string) => {
    if (!(id in out)) out[id] = hanzi
  }
  for (const w of VOCAB) put(w.id, w.hanzi)
  for (const l of LETTERS) put(phraseToIds(l.wordPy).join('_'), l.word)
  for (const x of SHOP) put(x.say, x.name)
  for (const s of SENTENCES) for (const c of sentenceClauses(s.hanzi, s.py)) put(c.id, c.hanzi)
  return out
}

// ── pronunciation lexicon ───────────────────────────────────────────────────

/**
 * Readings the narrator must use, as word → syllable ids. Data words come with
 * their pinyin; the manual list covers terms and polyphonic characters (多音字)
 * that appear in narration.
 */
const TERMS: Record<string, string> = {
  拼音: 'pin1 yin1',
  声母: 'sheng1 mu3',
  韵母: 'yun4 mu3',
  声母表: 'sheng1 mu3 biao3',
  韵母表: 'yun4 mu3 biao3',
  单韵母: 'dan1 yun4 mu3',
  复韵母: 'fu4 yun4 mu3',
  鼻韵母: 'bi2 yun4 mu3',
  前鼻韵: 'qian2 bi2 yun4',
  后鼻韵: 'hou4 bi2 yun4',
  整体认读: 'zheng3 ti3 ren4 du2',
  音节: 'yin1 jie2',
  声调: 'sheng1 diao4',
  一声: 'yi1 sheng1',
  二声: 'er4 sheng1',
  三声: 'san1 sheng1',
  四声: 'si4 sheng1',
  轻声: 'qing1 sheng1',
  平舌音: 'ping2 she2 yin1',
  翘舌音: 'qiao4 she2 yin1',
  翘舌: 'qiao4 she2',
  四线三格: 'si4 xian4 san1 ge2',
  上格: 'shang4 ge2',
  中格: 'zhong1 ge2',
  下格: 'xia4 ge2',
  还是: 'hai2 shi4',
  还有: 'hai2 you3',
  长成: 'zhang3 cheng2',
  长大: 'zhang3 da4',
  越长越大: 'yue4 zhang3 yue4 da4',
  站长: 'zhan4 zhang3',
  跟着: 'gen1 zhe5',
  地铁: 'di4 tie3',
  好看: 'hao3 kan4',
  好玩: 'hao3 wan2',
  了不起: 'liao3 bu4 qi3',
  得到: 'de2 dao4',
  一共: 'yi2 gong4',
  地鼠: 'di4 shu3',
  卡片: 'ka3 pian4',
  仔细: 'zi3 xi4',
  漂亮: 'piao4 liang5',
  过山车: 'guo4 shan1 che1',
  绿色: 'lv4 se4',
  沿着: 'yan2 zhe5',
  打扮: 'da3 ban5',
  长得: 'zhang3 de5',
  还得到: 'hai2 de2 dao4',
  不用背: 'bu2 yong4 bei4',
  牙齿背: 'ya2 chi3 bei4',
  音重: 'yin1 zhong4',
  伞把: 'san3 ba4',
  朝上: 'chao2 shang4',
}

/** Word → syllable ids used to fix the narrator's reading (longest words win). */
export function voiceLexicon(): Map<string, string[]> {
  const lex = new Map<string, string[]>()
  const put = (hanzi: string, ids: string[]) => {
    if ([...hanzi].length >= 2 && [...hanzi].length === ids.length && !lex.has(hanzi)) lex.set(hanzi, ids)
  }
  for (const [w, py] of Object.entries(TERMS)) put(w, py.split(' '))
  for (const s of STATIONS) put(s.name, phraseToIds(s.py))
  for (const w of VOCAB) put(w.hanzi, w.syllables)
  for (const l of LETTERS) put(l.word, phraseToIds(l.wordPy))
  for (const x of SHOP) put(x.name, phraseToIds(x.py))
  return lex
}
