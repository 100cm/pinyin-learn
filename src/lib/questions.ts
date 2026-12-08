/**
 * Question generator shared by the games, station quizzes, daily review and
 * the 特训营 drills. Distractors are built from confusable pairs (b/d/p/q,
 * z/zh, an/ang, tones …) and never use letters the child hasn't met yet.
 */
import {
  FINAL_ORDER,
  INITIAL_ORDER,
  LETTER_MAP,
  WHOLE_ORDER,
  soundKey,
  type Letter,
} from '../data/letters'
import { stationOf } from '../data/stations'
import { hasGlyphs, zonesOf } from '../data/strokes'
import { WORD_MAP, type Sentence, type Word } from '../data/vocab'
import {
  SYLLABLE_SET,
  TONES,
  expandBase,
  lettersUpTo,
  stationLetters,
  stationSyllables,
  stationWords,
  syllableParts,
  syllableStation,
  sylText,
  toneItem,
  wordStation,
  wordsUpTo,
  syllablesUpTo,
  sentencesUpTo,
  splitKey,
  type ToneItem,
} from './items'
import { baseOf, composeBase, decompose, makeId, markTone, TONE_NAMES, toneOf, type Tone } from './pinyin'
import { pick, shuffle, type Rng } from './rng'
import { letterWordSay, sentenceSay, zonesText } from './text'
import type { Card } from './srs'

export type QKind =
  | 'listen-letter'
  | 'listen-syllable'
  | 'listen-tone'
  | 'letter-pic'
  | 'pic-word'
  | 'word-pic'
  | 'blend'
  | 'split-initial'
  | 'split-final'
  | 'tone-mark'
  | 'u-rule'
  | 'sort'
  | 'grid'
  | 'story'

export interface Opt {
  key: string
  text?: string
  emoji?: string
  /** Short label under the option (e.g. sort buckets). */
  sub?: string
  /** 四线三格 options: how far the letter is shifted from its right place. */
  dy?: number
}

export interface Question {
  uid: string
  kind: QKind
  prompt: string
  /** Speech markup for the stimulus. */
  say: string
  /** Play `say` as soon as the question appears. */
  auto: boolean
  /** `reveal` is shown only after answering (e.g. the 汉字 of a word the child must read). */
  show: { text?: string; emoji?: string; parts?: string[]; hint?: string; reveal?: string }
  options: Opt[]
  answer: string
  /** Spaced-repetition keys trained by this question. */
  keys: string[]
  /** Speech after answering (reinforces the right answer). */
  after: string
}

export interface Ctx {
  /** Highest station the child can read at (distractors stay within it). */
  n: number
  rng: Rng
  srs?: Record<string, Card>
}

let uidCounter = 0
const uid = (kind: string, key: string) => `${kind}:${key}:${++uidCounter}`

// ── confusable pairs ────────────────────────────────────────────────────────

const INITIAL_SWAP: Record<string, string[]> = {
  b: ['p', 'd'], p: ['b', 'q'], m: ['n', 'f'], f: ['h', 't'],
  d: ['t', 'b'], t: ['d', 'f'], n: ['l', 'm'], l: ['n', 'r'],
  g: ['k', 'h'], k: ['g', 'h'], h: ['f', 'k'],
  j: ['q', 'x', 'zh'], q: ['j', 'x', 'ch'], x: ['s', 'sh', 'q'],
  z: ['zh', 'c', 'j'], c: ['ch', 's', 'q'], s: ['sh', 'x', 'z'],
  zh: ['z', 'j', 'ch'], ch: ['c', 'q', 'zh'], sh: ['s', 'x', 'r'], r: ['l', 'y', 'sh'],
  y: ['w', 'j'], w: ['y', 'h'], '': ['y', 'w', 'h'],
}

const FINAL_SWAP: Record<string, string[]> = {
  a: ['o', 'e', 'ai'], o: ['e', 'u', 'ou'], e: ['o', 'a', 'ei'], i: ['ü', 'ei', 'ie'], u: ['ü', 'o', 'ou'], ü: ['u', 'i', 'üe'],
  ai: ['ei', 'an', 'ao'], ei: ['ai', 'ui', 'en'], ui: ['iu', 'ei', 'un'], ao: ['ou', 'ai', 'ang'], ou: ['ao', 'iu', 'ong'], iu: ['ui', 'ou', 'in'],
  ie: ['üe', 'ei', 'in'], üe: ['ie', 'ün', 'ü'], er: ['e', 'ei'],
  an: ['ang', 'en', 'ai'], en: ['eng', 'an', 'in'], in: ['ing', 'en', 'ün'], un: ['ün', 'en', 'ong'], ün: ['un', 'in', 'üe'],
  ang: ['an', 'eng', 'ong'], eng: ['en', 'ang', 'ing'], ing: ['in', 'eng', 'iu'], ong: ['eng', 'un', 'ang'],
}

const ok = (id: string, n: number) => SYLLABLE_SET.has(id) && syllableStation(id) <= n

/** Plausible wrong syllables for `id`, most confusable first. */
export function syllableDistractors(id: string, ctx: Ctx, k: number, prefer: 'mix' | 'tone' | 'sound' = 'mix'): string[] {
  const base = baseOf(id)
  const tone = toneOf(id)
  const d = decompose(base)
  const tones: string[] = []
  const inits: string[] = []
  const fins: string[] = []
  if (tone !== 5) {
    for (const t of shuffle(TONES, ctx.rng)) if (t !== tone) tones.push(makeId(base, t))
  }
  if (d?.whole) {
    for (const alt of LETTER_MAP[d.whole]?.confuse ?? []) {
      if (LETTER_MAP[alt]?.kind === 'whole') inits.push(makeId(alt, tone))
    }
  } else if (d) {
    for (const ini of shuffle(INITIAL_SWAP[d.initial] ?? [], ctx.rng)) {
      inits.push(makeId(composeBase(ini, d.medial, d.final), tone))
    }
    for (const fin of shuffle(FINAL_SWAP[d.final] ?? [], ctx.rng)) {
      fins.push(makeId(composeBase(d.initial, d.medial, fin), tone))
    }
  }
  const lists = prefer === 'tone' ? [tones, inits, fins] : prefer === 'sound' ? [inits, fins, tones] : shuffle([tones, inits, fins], ctx.rng)
  const out: string[] = []
  const seen = new Set([sylText(id)])
  // Round-robin so options differ in different ways.
  for (let i = 0; out.length < k && i < 4; i++) {
    for (const list of lists) {
      const cand = list[i]
      if (cand && ok(cand, ctx.n) && !seen.has(sylText(cand))) {
        out.push(cand)
        seen.add(sylText(cand))
        if (out.length >= k) break
      }
    }
  }
  if (out.length < k) {
    // Fall back to other known syllables with the same tone.
    const pool = shuffle(syllablesUpTo(ctx.n), ctx.rng)
    for (const cand of pool) {
      if (out.length >= k) break
      if (!seen.has(sylText(cand))) {
        out.push(cand)
        seen.add(sylText(cand))
      }
    }
  }
  return out
}

/** Wrong letters for `target`: textbook confusions first, distinct sounds. */
export function letterDistractors(target: Letter, ctx: Ctx, k: number, sameKind = false): Letter[] {
  const known = lettersUpTo(ctx.n).filter((l) => l.id !== target.id)
  const conf = target.confuse.map((id) => LETTER_MAP[id]).filter((l) => l && l.station <= ctx.n)
  const kind = known.filter((l) => l.kind === target.kind)
  const pool = sameKind ? [...shuffle(conf.filter((l) => l.kind === target.kind), ctx.rng), ...shuffle(kind, ctx.rng)] : [...shuffle(conf, ctx.rng), ...shuffle(kind, ctx.rng), ...shuffle(known, ctx.rng)]
  const out: Letter[] = []
  const sounds = new Set([soundKey(target)])
  const emojis = new Set([target.emoji])
  for (const l of pool) {
    if (out.length >= k) break
    if (out.includes(l) || sounds.has(soundKey(l)) || emojis.has(l.emoji)) continue
    out.push(l)
    sounds.add(soundKey(l))
    emojis.add(l.emoji)
  }
  return out
}

function similarity(a: Word, b: Word): number {
  let s = a.syllables.length === b.syllables.length ? 1 : 0
  const da = a.syllables.map((id) => decompose(baseOf(id)))
  const db = b.syllables.map((id) => decompose(baseOf(id)))
  if (da[0]?.initial && da[0]?.initial === db[0]?.initial) s += 1.5
  if (da[0]?.final && da[0]?.final === db[0]?.final) s += 1
  const basesB = new Set(b.syllables.map(baseOf))
  if (a.syllables.some((id) => basesB.has(baseOf(id)))) s += 2
  return s
}

/** Words with distinct pictures that look similar when written. */
export function wordDistractors(target: Word, ctx: Ctx, k: number): Word[] {
  const pool = wordsUpTo(ctx.n).filter((w) => w.id !== target.id && w.emoji !== target.emoji)
  const scored = pool.map((w) => ({ w, s: similarity(target, w) + ctx.rng() * 2 }))
  scored.sort((a, b) => b.s - a.s)
  const out: Word[] = []
  for (const { w } of scored) {
    if (out.length >= k) break
    if (out.some((o) => o.emoji === w.emoji || o.py === w.py)) continue
    out.push(w)
  }
  return out
}

/** The same word with one syllable misspelt (tone, initial or final). */
function misspellings(target: Word, ctx: Ctx, k: number): string[] {
  const out = new Set<string>()
  const idxs = shuffle(target.syllables.map((_, i) => i), ctx.rng)
  for (const i of idxs) {
    const id = target.syllables[i]
    const isNeutral = toneOf(id) === 5
    let alts: string[]
    if (isNeutral) {
      const d = decompose(baseOf(id))
      alts = d && !d.whole
        ? (INITIAL_SWAP[d.initial] ?? []).map((ini) => composeBase(ini, d.medial, d.final)).filter((b) => expandBase(b).length && syllableStation(makeId(b, 1)) <= ctx.n).map((b) => makeId(b, 5))
        : []
    } else {
      alts = syllableDistractors(id, ctx, 2)
    }
    for (const alt of alts) {
      const sylls = [...target.syllables]
      sylls[i] = alt
      const text = sylls.map(sylText).join(' ')
      if (text !== target.py) out.add(text)
      if (out.size >= k) return [...out]
    }
  }
  return [...out]
}

// ── question builders ──────────────────────────────────────────────────────

const PROMPTS: Record<QKind, string> = {
  'listen-letter': '听一听，选出你听到的',
  'listen-syllable': '听一听，选出你听到的音节',
  'listen-tone': '听一听，是第几声？',
  'letter-pic': '它的图片朋友是哪个？',
  'pic-word': '这是什么？选出正确的拼音',
  'word-pic': '读一读，选出对的图片',
  blend: '拼一拼，是哪个音节？',
  'split-initial': '它的声母是哪个？',
  'split-final': '它的韵母是哪个？',
  'tone-mark': '声调标在哪里？选出写对的',
  'u-rule': '拼在一起，应该怎么写？',
  sort: '它是哪一类？',
  grid: '哪一个写对了？看看它住在哪几格',
  story: '读一读句子，选出对的图',
}

export const promptOf = (kind: QKind) => PROMPTS[kind]

function finish(q: Omit<Question, 'uid' | 'prompt'> & { prompt?: string }, rng: Rng): Question {
  return { ...q, prompt: q.prompt ?? PROMPTS[q.kind], uid: uid(q.kind, q.answer), options: shuffle(q.options, rng) }
}

export function qListenLetter(letterId: string, ctx: Ctx, nOpts = 3): Question | null {
  const l = LETTER_MAP[letterId]
  if (!l) return null
  const ds = letterDistractors(l, ctx, nOpts - 1)
  if (ds.length < 1) return null
  return finish(
    {
      kind: 'listen-letter',
      say: `[${l.id}]`,
      auto: true,
      show: {},
      options: [l, ...ds].map((x) => ({ key: x.id, text: x.id })),
      answer: l.id,
      keys: [`L:${l.id}`],
      after: `[${l.id}]`,
    },
    ctx.rng,
  )
}

export function qLetterPic(letterId: string, ctx: Ctx): Question | null {
  const l = LETTER_MAP[letterId]
  if (!l) return null
  const ds = letterDistractors(l, ctx, 2)
  if (ds.length < 1) return null
  return finish(
    {
      kind: 'letter-pic',
      say: `[${l.id}]`,
      auto: true,
      show: { text: l.id },
      options: [l, ...ds].map((x) => ({ key: x.id, emoji: x.emoji, sub: x.word })),
      answer: l.id,
      keys: [`L:${l.id}`],
      after: `[${l.id}] ${letterWordSay(l)}`,
    },
    ctx.rng,
  )
}

export function qListenSyllable(id: string, ctx: Ctx): Question | null {
  const ds = syllableDistractors(id, ctx, 2)
  if (ds.length < 1) return null
  return finish(
    {
      kind: 'listen-syllable',
      say: `{${id}}`,
      auto: true,
      show: {},
      options: [id, ...ds].map((x) => ({ key: x, text: sylText(x) })),
      answer: id,
      keys: [`S:${id}`],
      after: `{${id}}`,
    },
    ctx.rng,
  )
}

/** Tone question on a syllable id or (stations 1–2) a single 韵母. */
export function qListenTone(target: string | ToneItem, _ctx?: Ctx): Question | null {
  if (typeof target === 'string') {
    const base = baseOf(target)
    const tone = toneOf(target)
    const opts = TONES.map((t) => makeId(base, t)).filter((x) => SYLLABLE_SET.has(x))
    if (opts.length < 3 || tone === 5) return null
    return {
      uid: uid('listen-tone', target),
      kind: 'listen-tone',
      prompt: PROMPTS['listen-tone'],
      say: `{${target}}`,
      auto: true,
      show: {},
      options: opts.map((x) => ({ key: x, text: sylText(x), sub: TONE_NAMES[toneOf(x)] })),
      answer: target,
      keys: [`T:${tone}`, `S:${target}`],
      after: `{${target}}，${TONE_NAMES[tone]}`,
    }
  }
  const items = TONES.map((t) => toneItem(target.letter, t)).filter((x): x is ToneItem => !!x)
  if (items.length < 3) return null
  return {
    uid: uid('listen-tone', target.audio),
    kind: 'listen-tone',
    prompt: PROMPTS['listen-tone'],
    say: `{${target.audio}}`,
    auto: true,
    show: {},
    options: items.map((x) => ({ key: x.audio, text: x.text, sub: TONE_NAMES[x.tone] })),
    answer: target.audio,
    keys: [`T:${target.tone}`, `L:${target.letter}`],
    after: `{${target.audio}}，${TONE_NAMES[target.tone]}`,
  }
}

export function qPicWord(w: Word, ctx: Ctx): Question | null {
  const wrong = misspellings(w, ctx, 2)
  if (wrong.length < 2) {
    for (const o of wordDistractors(w, ctx, 3)) if (wrong.length < 2 && !wrong.includes(o.py)) wrong.push(o.py)
  }
  if (wrong.length < 1) return null
  return finish(
    {
      kind: 'pic-word',
      say: `{w:${w.id}}`,
      auto: true,
      show: { emoji: w.emoji, hint: w.hanzi },
      options: [w.py, ...wrong].map((py) => ({ key: py, text: py })),
      answer: w.py,
      keys: [`V:${w.id}`],
      after: `{w:${w.id}}`,
    },
    ctx.rng,
  )
}

export function qWordPic(w: Word, ctx: Ctx): Question | null {
  const ds = wordDistractors(w, ctx, 2)
  if (ds.length < 1) return null
  return finish(
    {
      kind: 'word-pic',
      say: '',
      auto: false,
      show: { text: w.py, reveal: w.hanzi },
      options: [w, ...ds].map((x) => ({ key: x.id, emoji: x.emoji })),
      answer: w.id,
      keys: [`V:${w.id}`],
      after: `{w:${w.id}}`,
    },
    ctx.rng,
  )
}

export function qBlend(id: string, ctx: Ctx): Question | null {
  const parts = syllableParts(id)
  if (!parts) return null
  const ds = syllableDistractors(id, ctx, 2)
  if (ds.length < 1) return null
  return finish(
    {
      kind: 'blend',
      say: parts.say.join(' '),
      auto: true,
      show: { parts: parts.text },
      options: [id, ...ds].map((x) => ({ key: x, text: sylText(x) })),
      answer: id,
      keys: [`S:${id}`],
      after: `${parts.say.join(' ')} {${id}}`,
    },
    ctx.rng,
  )
}

export function qSplit(id: string, part: 'initial' | 'final', ctx: Ctx): Question | null {
  const d = decompose(baseOf(id))
  if (!d || d.whole) return null
  if (part === 'initial') {
    if (!d.initial) return null
    const l = LETTER_MAP[d.initial]
    const ds = letterDistractors(l, ctx, 2, true)
    if (ds.length < 1) return null
    return finish(
      {
        kind: 'split-initial',
        say: `{${id}}`,
        auto: true,
        show: { text: sylText(id) },
        options: [l, ...ds].map((x) => ({ key: x.id, text: x.id })),
        answer: l.id,
        keys: [`S:${id}`, `L:${l.id}`],
        after: `{${id}}，声母 [${l.id}]`,
      },
      ctx.rng,
    )
  }
  if (d.medial) return null
  const l = LETTER_MAP[d.final]
  const ds = letterDistractors(l, ctx, 2, true)
  if (ds.length < 1) return null
  return finish(
    {
      kind: 'split-final',
      say: `{${id}}`,
      auto: true,
      show: { text: sylText(id) },
      options: [l, ...ds].map((x) => ({ key: x.id, text: x.id })),
      answer: l.id,
      keys: [`S:${id}`, `L:${l.id}`],
      after: `{${id}}，韵母 [${l.id}]`,
    },
    ctx.rng,
  )
}

const VOWELS = 'aoeiuü'

/** Can this syllable be used for a 标调 question (needs 2+ vowels)? */
export function toneMarkable(id: string): boolean {
  const base = baseOf(id)
  return toneOf(id) !== 5 && [...base].filter((c) => VOWELS.includes(c)).length >= 2
}

export function qToneMark(id: string, ctx: Ctx): Question | null {
  if (!toneMarkable(id)) return null
  const base = baseOf(id)
  const tone = toneOf(id)
  const right = markTone(base, tone)
  const wrong = new Set<string>()
  for (let i = 0; i < base.length; i++) {
    const ch = base[i]
    if (!VOWELS.includes(ch)) continue
    const marked = markTone(ch, tone)
    const cand = base.slice(0, i) + marked + base.slice(i + 1)
    if (cand !== right) wrong.add(cand)
  }
  if (!wrong.size) return null
  const opts = [right, ...shuffle([...wrong], ctx.rng).slice(0, 2)]
  return finish(
    {
      kind: 'tone-mark',
      say: `{${id}}`,
      auto: true,
      show: { text: base, hint: `${TONE_NAMES[tone]}` },
      options: opts.map((x) => ({ key: x, text: x })),
      answer: right,
      keys: [`S:${id}`],
      after: `{${id}}`,
    },
    ctx.rng,
  )
}

/** Syllables that exercise the ü rule (jú vs lǜ). */
export function uRuleable(id: string): boolean {
  const d = decompose(baseOf(id))
  if (!d || d.whole) return false
  const hasU = d.medial === 'ü' || d.final.startsWith('ü')
  return hasU && 'jqxnl'.includes(d.initial) && d.initial !== ''
}

export function qURule(id: string, ctx: Ctx): Question | null {
  if (!uRuleable(id)) return null
  const parts = syllableParts(id)
  if (!parts) return null
  const base = baseOf(id)
  const tone = toneOf(id)
  const right = markTone(base, tone)
  const ini = decompose(base)!.initial
  const alt = 'jqx'.includes(ini) ? ini + 'ü' + base.slice(ini.length + 1) : ini + 'u' + base.slice(ini.length + 1)
  const wrong = markTone(alt, tone)
  return finish(
    {
      kind: 'u-rule',
      say: parts.say.join(' '),
      auto: true,
      show: { parts: parts.text },
      options: [right, wrong].map((x) => ({ key: x, text: x })),
      answer: right,
      keys: [`S:${id}`],
      after: `${parts.say.join(' ')} {${id}}`,
    },
    ctx.rng,
  )
}

// ── sorting ────────────────────────────────────────────────────────────────

export type SortScheme = 'flat-curled' | 'front-back' | 'kind' | 'final-group'

interface Bucket {
  key: string
  text: string
  emoji: string
}

export const SORT_SCHEMES: Record<SortScheme, { prompt: string; minStation: number; buckets: Bucket[] }> = {
  'flat-curled': {
    prompt: '平舌音，还是翘舌音？',
    minStation: 9,
    buckets: [
      { key: 'flat', text: '平舌音', emoji: '👅' },
      { key: 'curled', text: '翘舌音', emoji: '🌀' },
    ],
  },
  'front-back': {
    prompt: '前鼻韵母，还是后鼻韵母？',
    minStation: 16,
    buckets: [
      { key: 'front', text: '前鼻韵', emoji: '👃' },
      { key: 'back', text: '后鼻韵', emoji: '🔔' },
    ],
  },
  kind: {
    prompt: '声母、韵母，还是整体认读？',
    minStation: 8,
    buckets: [
      { key: 'initial', text: '声母', emoji: '🔵' },
      { key: 'final', text: '韵母', emoji: '🔴' },
      { key: 'whole', text: '整体认读', emoji: '🧩' },
    ],
  },
  'final-group': {
    prompt: '它是哪一种韵母？',
    minStation: 16,
    buckets: [
      { key: 'single', text: '单韵母', emoji: '1️⃣' },
      { key: 'compound', text: '复韵母', emoji: '2️⃣' },
      { key: 'nasal', text: '鼻韵母', emoji: '👃' },
    ],
  },
}

interface SortItem {
  key: string
  text: string
  say: string
  bucket: string
}

const FLAT = ['z', 'c', 's']
const CURLED = ['zh', 'ch', 'sh', 'r']
const FRONT = ['an', 'en', 'in', 'un', 'ün']
const BACK = ['ang', 'eng', 'ing', 'ong']

export function sortItems(scheme: SortScheme, n: number): SortItem[] {
  if (scheme === 'kind' || scheme === 'final-group') {
    return lettersUpTo(n)
      .filter((l) => scheme === 'kind' || (l.kind === 'final' && l.group !== 'special'))
      .map((l) => ({
        key: `L:${l.id}`,
        text: l.id,
        say: `[${l.id}]`,
        bucket: scheme === 'kind' ? l.kind : l.group!,
      }))
  }
  const out: SortItem[] = []
  for (const id of syllablesUpTo(n)) {
    const d = decompose(baseOf(id))
    if (!d) continue
    let bucket = ''
    if (scheme === 'flat-curled') {
      const ini = d.whole ? (d.whole.startsWith('zh') || d.whole.startsWith('ch') || d.whole.startsWith('sh') ? d.whole.slice(0, 2) : d.whole[0]) : d.initial
      if (FLAT.includes(ini) && (d.whole ? ['zi', 'ci', 'si'].includes(d.whole) : true)) bucket = 'flat'
      if (CURLED.includes(ini)) bucket = 'curled'
    } else {
      const fin = d.whole ? { yin: 'in', yun: 'ün', ying: 'ing', yuan: 'an' }[d.whole] ?? '' : d.final
      if (FRONT.includes(fin)) bucket = 'front'
      if (BACK.includes(fin)) bucket = 'back'
    }
    if (bucket) out.push({ key: `S:${id}`, text: sylText(id), say: `{${id}}`, bucket })
  }
  return out
}

export function availableSchemes(n: number): SortScheme[] {
  return (Object.keys(SORT_SCHEMES) as SortScheme[]).filter((s) => SORT_SCHEMES[s].minStation <= n)
}

export function qSort(item: SortItem, scheme: SortScheme): Question {
  const def = SORT_SCHEMES[scheme]
  const bucket = def.buckets.find((b) => b.key === item.bucket)!
  return {
    uid: uid('sort', item.key),
    kind: 'sort',
    prompt: def.prompt,
    say: item.say,
    auto: true,
    show: { text: item.text },
    options: def.buckets.map((b) => ({ key: b.key, emoji: b.emoji, text: b.text })),
    answer: item.bucket,
    keys: [item.key],
    after: `${item.say}，${bucket.text}`,
  }
}

// ── 四线三格 & sentences ─────────────────────────────────────────────────────

/** Line span of each zone: upper 0–1, middle 1–2, lower 2–3. */
function gridShifts(text: string): number[] {
  const zones = [...text].flatMap(zonesOf)
  const top = Math.min(...zones)
  const bottom = Math.max(...zones) + 1
  // Keep wrong placements inside the drawing (y −0.15 … 3.15).
  return [-1, -0.5, 0.5, 1].filter((dy) => top + dy >= -0.15 && bottom + dy <= 3.15)
}

export const gridable = (id: string) => hasGlyphs(id) && gridShifts(id).length >= 2

/** Pick the letter written in the right place among shifted copies. */
export function qGrid(letterId: string, ctx: Ctx): Question | null {
  if (!gridable(letterId)) return null
  const shifts = shuffle(gridShifts(letterId), ctx.rng)
  // One shifted up and one down when both are possible.
  const up = shifts.find((d) => d < 0)
  const down = shifts.find((d) => d > 0)
  const wrong = up !== undefined && down !== undefined ? [up, down] : shifts.slice(0, 2)
  const where = zonesText([...letterId].flatMap(zonesOf))
  return finish(
    {
      kind: 'grid',
      say: `[${letterId}]`,
      auto: true,
      show: { text: letterId, reveal: `住在${where}` },
      options: [0, ...wrong].map((dy) => ({ key: `dy${dy}`, dy })),
      answer: 'dy0',
      keys: [],
      after: `[${letterId}] 住在${where}`,
    },
    ctx.rng,
  )
}

/** Read a sentence on your own and pick the matching picture. */
export function qStory(s: Sentence, ctx: Ctx): Question {
  const say = sentenceSay(s.py)
  return finish(
    {
      kind: 'story',
      say,
      auto: false,
      show: { text: s.py, reveal: s.hanzi },
      options: s.scenes.map((emoji, i) => ({ key: `scene${i}`, emoji })),
      answer: 'scene0',
      keys: [],
      after: say,
    },
    ctx.rng,
  )
}

// ── target selection ────────────────────────────────────────────────────────

function weightFor(key: string, ctx: Ctx, used: Set<string>, kind?: QKind): number {
  if (kind && used.has(`${kind}|${key}`)) return 0.001
  if (used.has(key)) return 0.05
  const c = ctx.srs?.[key]
  if (!c) return 2
  if (c.box <= 2) return 2 + Math.min(2, c.wrong * 0.5)
  if (c.box === 3) return 1
  return 0.5
}

function weightedPick<T>(items: T[], keyOf: (t: T) => string, ctx: Ctx, used: Set<string>, kind?: QKind): T | undefined {
  if (!items.length) return undefined
  const ws = items.map((t) => weightFor(keyOf(t), ctx, used, kind))
  const total = ws.reduce((a, b) => a + b, 0)
  let r = ctx.rng() * total
  for (let i = 0; i < items.length; i++) {
    r -= ws[i]
    if (r <= 0) return items[i]
  }
  return items[items.length - 1]
}

/** Station-specific question mix for quizzes. */
export const QUIZ_KINDS: Record<number, QKind[]> = {
  1: ['listen-letter', 'listen-tone', 'letter-pic'],
  2: ['listen-letter', 'listen-tone', 'letter-pic'],
  3: ['listen-letter', 'letter-pic', 'listen-syllable', 'blend', 'word-pic'],
  4: ['listen-letter', 'letter-pic', 'listen-syllable', 'blend', 'word-pic', 'u-rule'],
  5: ['listen-letter', 'listen-syllable', 'listen-tone', 'blend', 'word-pic', 'pic-word'],
  6: ['listen-letter', 'listen-syllable', 'blend', 'word-pic', 'pic-word'],
  7: ['listen-letter', 'listen-syllable', 'blend', 'u-rule', 'word-pic', 'split-initial'],
  8: ['listen-letter', 'listen-syllable', 'blend', 'word-pic', 'split-initial', 'sort'],
  9: ['listen-letter', 'listen-syllable', 'blend', 'sort', 'word-pic', 'pic-word'],
  10: ['listen-letter', 'listen-syllable', 'word-pic', 'pic-word', 'sort'],
  11: ['listen-letter', 'listen-syllable', 'blend', 'split-initial', 'sort', 'word-pic', 'pic-word'],
  12: ['listen-letter', 'listen-syllable', 'blend', 'tone-mark', 'split-final', 'word-pic'],
  13: ['listen-letter', 'listen-syllable', 'blend', 'tone-mark', 'split-final', 'word-pic', 'pic-word'],
  14: ['listen-letter', 'listen-syllable', 'blend', 'u-rule', 'split-final', 'word-pic', 'pic-word'],
  15: ['listen-letter', 'listen-syllable', 'blend', 'split-final', 'word-pic', 'pic-word'],
  16: ['listen-letter', 'listen-syllable', 'blend', 'sort', 'split-final', 'word-pic', 'pic-word'],
  17: ['listen-syllable', 'blend', 'tone-mark', 'split-final', 'sort', 'word-pic', 'pic-word'],
  18: ['listen-letter', 'listen-syllable', 'listen-tone', 'blend', 'tone-mark', 'u-rule', 'split-initial', 'split-final', 'sort', 'word-pic', 'pic-word'],
}

/** Build one question of `kind` for station `n`; null if nothing fits. */
export function makeQuestion(kind: QKind, n: number, ctx: Ctx, used: Set<string>): Question | null {
  const letters = stationLetters(n)
  const sylls = stationSyllables(n)
  const words = stationWords(n)
  // A quarter of letter questions revise letters from earlier stations.
  const letterPool = n > 1 && ctx.rng() < 0.25 ? lettersUpTo(n) : letters
  const pickS = (pool: string[]) => weightedPick(pool, (s) => `S:${s}`, ctx, used, kind)
  let q: Question | null = null
  switch (kind) {
    case 'listen-letter':
    case 'letter-pic': {
      const l = weightedPick(letterPool, (x) => `L:${x.id}`, ctx, used, kind)
      if (l) q = kind === 'listen-letter' ? qListenLetter(l.id, ctx) : qLetterPic(l.id, ctx)
      break
    }
    case 'listen-tone': {
      if (!sylls.length) {
        const tl = letters.filter((l) => l.toneBase)
        const l = weightedPick(tl, (x) => `L:${x.id}`, ctx, used, kind)
        const item = l && toneItem(l.id, pick(TONES, ctx.rng))
        if (item) q = qListenTone(item, ctx)
      } else {
        const s = pickS(sylls)
        if (s) q = qListenTone(s, ctx)
      }
      break
    }
    case 'listen-syllable': {
      const s = pickS(sylls)
      if (s) q = qListenSyllable(s, ctx)
      break
    }
    case 'blend': {
      const s = pickS(sylls.filter((x) => syllableParts(x)))
      if (s) q = qBlend(s, ctx)
      break
    }
    case 'split-initial':
    case 'split-final': {
      const part = kind === 'split-initial' ? 'initial' : 'final'
      const pool = sylls.filter((x) => {
        const d = decompose(baseOf(x))
        return d && !d.whole && (part === 'initial' ? d.initial : !d.medial)
      })
      const s = pickS(pool)
      if (s) q = qSplit(s, part, ctx)
      break
    }
    case 'tone-mark': {
      const s = pickS(sylls.filter(toneMarkable))
      if (s) q = qToneMark(s, ctx)
      break
    }
    case 'u-rule': {
      const s = pickS(sylls.filter(uRuleable))
      if (s) q = qURule(s, ctx)
      break
    }
    case 'word-pic':
    case 'pic-word': {
      const w = weightedPick(words, (x) => `V:${x.id}`, ctx, used, kind)
      if (w) q = kind === 'word-pic' ? qWordPic(w, ctx) : qPicWord(w, ctx)
      break
    }
    case 'grid': {
      const l = weightedPick(
        lettersUpTo(n).filter((x) => gridable(x.id)),
        (x) => `grid|L:${x.id}`,
        ctx,
        used,
      )
      if (l) {
        used.add(`grid|L:${l.id}`)
        q = qGrid(l.id, ctx)
      }
      break
    }
    case 'story': {
      const st = weightedPick(sentencesUpTo(n), (x) => `story|${x.id}`, ctx, used)
      if (st) {
        used.add(`story|${st.id}`)
        q = qStory(st, ctx)
      }
      break
    }
    case 'sort': {
      const schemes = availableSchemes(n)
      const own = schemes.filter((s) => SORT_SCHEMES[s].minStation >= stationRangeStart(n))
      const scheme = pick(own.length ? own : schemes, ctx.rng)
      if (scheme) {
        const items = sortItems(scheme, n)
        const it = weightedPick(items, (x) => x.key, ctx, used, kind)
        if (it) q = qSort(it, scheme)
      }
      break
    }
  }
  if (q) {
    for (const k of q.keys) {
      used.add(k)
      used.add(`${kind}|${k}`)
    }
  }
  return q
}

function stationRangeStart(n: number): number {
  const st = stationOf(n)
  if (st.kind !== 'learn') return 0
  return n
}

/** A varied set of questions drawn from `kinds`. */
export function buildSet(n: number, kinds: QKind[], count: number, ctx: Ctx): Question[] {
  const used = new Set<string>()
  const out: Question[] = []
  let order = shuffle(kinds, ctx.rng)
  let guard = 0
  while (out.length < count && guard++ < count * 6) {
    if (!order.length) order = shuffle(kinds, ctx.rng)
    const kind = order.shift()!
    const q = makeQuestion(kind, n, ctx, used)
    if (q) out.push(q)
  }
  return out
}

export function buildQuiz(n: number, count: number, ctx: Ctx): Question[] {
  return buildSet(n, QUIZ_KINDS[n] ?? QUIZ_KINDS[18], count, ctx)
}

// ── review & drills ────────────────────────────────────────────────────────

/** A question that practises one spaced-repetition key. */
export function questionForKey(key: string, ctx: Ctx): Question | null {
  const [type, id] = splitKey(key)
  const coin = ctx.rng() < 0.5
  if (type === 'L') {
    const l = LETTER_MAP[id]
    if (!l) return null
    return (coin && l.emoji ? qLetterPic(id, ctx) : null) ?? qListenLetter(id, ctx)
  }
  if (type === 'S') {
    if (!SYLLABLE_SET.has(id)) return null
    return (coin ? qBlend(id, ctx) : null) ?? qListenSyllable(id, ctx)
  }
  if (type === 'V') {
    const w = WORD_MAP[id]
    if (!w || wordStation(w) > ctx.n) return null
    return coin ? qWordPic(w, ctx) : qPicWord(w, ctx)
  }
  if (type === 'T') {
    const tone = Number(id) as Tone
    const sylls = syllablesUpTo(ctx.n).filter((s) => toneOf(s) === tone)
    if (sylls.length) return qListenTone(pick(sylls, ctx.rng), ctx)
    const letters = lettersUpTo(ctx.n).filter((l) => l.toneBase)
    const item = letters.length ? toneItem(pick(letters, ctx.rng).id, tone) : null
    return item ? qListenTone(item, ctx) : null
  }
  return null
}

export type DrillId = 'flat-curled' | 'front-back' | 'n-l' | 'r-l' | 'bdpq' | 'u-rule' | 'tones' | 'tone-mark'

export interface Drill {
  id: DrillId
  name: string
  emoji: string
  desc: string
  /** Station that must be passed to unlock the drill. */
  after: number
  tip: string
}

export const DRILLS: Drill[] = [
  { id: 'tones', name: '声调过山车', emoji: '🎢', desc: '一声二声三声四声，听准声调', after: 2, tip: 'tones' },
  { id: 'bdpq', name: 'b d p q 不迷路', emoji: '🪞', desc: '四个长得像的字母，分清楚', after: 4, tip: 'bdpq' },
  { id: 'n-l', name: 'n 和 l 分得清', emoji: '🥛', desc: '牛奶 niú nǎi，不是 liú lǎi', after: 4, tip: 'nl-dots' },
  { id: 'u-rule', name: '小 ü 去帽子', emoji: '👀', desc: '小 ü 见了 j q x，去掉两点', after: 7, tip: 'ü-rule' },
  { id: 'flat-curled', name: '平舌翘舌', emoji: '👅', desc: 'z c s 和 zh ch sh，上海小朋友要特别注意', after: 9, tip: 'curled-tongue' },
  { id: 'r-l', name: 'r 不是 l', emoji: '☀️', desc: '日 rì 不读 lì，热 rè 不读 lè', after: 9, tip: 'shanghai-r' },
  { id: 'tone-mark', name: '标调小能手', emoji: '🎯', desc: '有 a 不放过，没 a 找 o e', after: 13, tip: 'tone-mark' },
  { id: 'front-back', name: '前鼻后鼻', emoji: '👃', desc: 'an 和 ang，in 和 ing，听清楚', after: 16, tip: 'back-nasal' },
]

export const DRILL_MAP: Record<string, Drill> = Object.fromEntries(DRILLS.map((d) => [d.id, d]))

const PAIR_SWAPS: Partial<Record<DrillId, { from: string; to: string; where: 'initial' | 'final' }[]>> = {
  'flat-curled': [
    { from: 'zh', to: 'z', where: 'initial' },
    { from: 'ch', to: 'c', where: 'initial' },
    { from: 'sh', to: 's', where: 'initial' },
    { from: 'z', to: 'zh', where: 'initial' },
    { from: 'c', to: 'ch', where: 'initial' },
    { from: 's', to: 'sh', where: 'initial' },
  ],
  'n-l': [
    { from: 'n', to: 'l', where: 'initial' },
    { from: 'l', to: 'n', where: 'initial' },
  ],
  'r-l': [
    { from: 'r', to: 'l', where: 'initial' },
    { from: 'l', to: 'r', where: 'initial' },
  ],
  'front-back': [
    { from: 'ang', to: 'an', where: 'final' },
    { from: 'eng', to: 'en', where: 'final' },
    { from: 'ing', to: 'in', where: 'final' },
    { from: 'an', to: 'ang', where: 'final' },
    { from: 'en', to: 'eng', where: 'final' },
    { from: 'in', to: 'ing', where: 'final' },
  ],
}

/** Minimal-pair partner of a base for a drill, by plain string surgery. */
function partner(base: string, swap: { from: string; to: string; where: 'initial' | 'final' }): string | null {
  if (swap.where === 'initial') {
    if (!base.startsWith(swap.from)) return null
    // 'z' must not match 'zh'.
    if (swap.from.length === 1 && base[1] === 'h') return null
    return swap.to + base.slice(swap.from.length)
  }
  if (!base.endsWith(swap.from)) return null
  if (['an', 'en', 'in'].includes(swap.from) && base.endsWith(swap.from + 'g')) return null
  return base.slice(0, base.length - swap.from.length) + swap.to
}

/** Minimal-pair listening question, e.g. hear {zhi1}: zhī / zī. */
function qPair(id: string, other: string, ctx: Ctx): Question {
  const extra = syllableDistractors(id, ctx, 3, 'tone').find((x) => x !== other && sylText(x) !== sylText(other))
  const opts = [id, other, ...(extra && ctx.rng() < 0.5 ? [extra] : [])]
  return finish(
    {
      kind: 'listen-syllable',
      say: `{${id}}`,
      auto: true,
      show: {},
      options: opts.map((x) => ({ key: x, text: sylText(x) })),
      answer: id,
      keys: [`S:${id}`],
      after: `{${id}}`,
    },
    ctx.rng,
  )
}

export function drillQuestions(drill: DrillId, ctx: Ctx, count = 10): Question[] {
  const n = ctx.n
  const out: Question[] = []
  const used = new Set<string>()
  const sylls = syllablesUpTo(n)
  let guard = 0
  const push = (q: Question | null) => {
    if (q && !used.has(q.answer)) {
      used.add(q.answer)
      out.push(q)
    }
  }
  const swaps = PAIR_SWAPS[drill]
  if (swaps) {
    const pairs: [string, string][] = []
    for (const id of sylls) {
      const base = baseOf(id)
      for (const sw of swaps) {
        const p = partner(base, sw)
        if (!p) continue
        const pid = makeId(p, toneOf(id))
        if (ok(pid, n) && sylText(pid) !== sylText(id)) pairs.push([id, pid])
      }
    }
    const sortScheme: SortScheme | null = drill === 'flat-curled' ? 'flat-curled' : drill === 'front-back' ? 'front-back' : null
    for (const [a, b] of shuffle(pairs, ctx.rng)) {
      if (out.length >= count) break
      if (sortScheme && ctx.rng() < 0.3) {
        const it = sortItems(sortScheme, n).find((x) => x.key === `S:${a}`)
        if (it) {
          push(qSort(it, sortScheme))
          continue
        }
      }
      push(qPair(a, b, ctx))
    }
    return shuffle(out, ctx.rng)
  }
  while (out.length < count && guard++ < 200) {
    switch (drill) {
      case 'bdpq': {
        const id = pick(['b', 'd', 'p', 'q'].filter((x) => LETTER_MAP[x].station <= n), ctx.rng)
        const opts = ['b', 'd', 'p', 'q'].filter((x) => LETTER_MAP[x].station <= n)
        out.push({
          uid: uid('listen-letter', id),
          kind: 'listen-letter',
          prompt: PROMPTS['listen-letter'],
          say: `[${id}]`,
          auto: true,
          show: {},
          options: shuffle(opts, ctx.rng).map((x) => ({ key: x, text: x })),
          answer: id,
          keys: [`L:${id}`],
          after: `[${id}]`,
        })
        break
      }
      case 'u-rule':
        push(qURule(pick(sylls.filter(uRuleable), ctx.rng), ctx))
        break
      case 'tones': {
        const pool = sylls.length ? sylls : []
        if (pool.length) push(qListenTone(pick(pool, ctx.rng), ctx))
        else {
          const l = pick(lettersUpTo(n).filter((x) => x.toneBase), ctx.rng)
          const item = toneItem(l.id, pick(TONES, ctx.rng))
          if (item) push(qListenTone(item, ctx))
        }
        break
      }
      case 'tone-mark':
        push(qToneMark(pick(sylls.filter(toneMarkable), ctx.rng), ctx))
        break
    }
  }
  return out
}

// ── data for the non multiple-choice games ─────────────────────────────────

export interface TrainSet {
  title: string
  items: string[]
}

/** A run of letters in textbook order (声母表 / 韵母表) to put back in order. */
export function trainSet(n: number, ctx: Ctx, len = 5): TrainSet {
  const known = new Set(lettersUpTo(n).map((l) => l.id))
  const range = stationLetters(n).map((l) => l.id)
  const tables: { title: string; order: string[] }[] = [
    { title: '声母表', order: INITIAL_ORDER },
    { title: '韵母表', order: FINAL_ORDER },
    { title: '整体认读音节', order: WHOLE_ORDER },
  ]
    .map((t) => ({ ...t, order: t.order.filter((x) => known.has(x)) }))
    .filter((t) => t.order.length >= 4)
  // Prefer the table that contains letters from this station.
  const own = tables.filter((t) => t.order.some((x) => range.includes(x)))
  const table = pick(own.length ? own : tables, ctx.rng)
  const size = Math.min(len, table.order.length)
  const start = Math.floor(ctx.rng() * (table.order.length - size + 1))
  return { title: table.title, items: table.order.slice(start, start + size) }
}

export interface MemoryPair {
  key: string
  text: string
  emoji: string
  say: string
}

/** Pairs for the memory game: letter ↔ picture, or word ↔ picture. */
export function memoryPairs(n: number, ctx: Ctx, count = 6): MemoryPair[] {
  const words = stationWords(n, count)
  const useWords = n >= 6 && words.length >= count
  if (useWords) {
    return shuffle(words, ctx.rng)
      .slice(0, count)
      .map((w) => ({ key: `V:${w.id}`, text: w.py, emoji: w.emoji, say: `{w:${w.id}}` }))
  }
  const own = stationLetters(n)
  const extra = shuffle(lettersUpTo(n).filter((l) => !own.includes(l)), ctx.rng)
  const pool = [...shuffle(own, ctx.rng), ...extra]
  const out: MemoryPair[] = []
  for (const l of pool) {
    if (out.length >= count) break
    if (out.some((o) => o.emoji === l.emoji)) continue
    out.push({ key: `L:${l.id}`, text: l.id, emoji: l.emoji, say: `[${l.id}]` })
  }
  return out
}
