import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import manifest from '../src/data/voiceManifest.json'
import { LETTER_MAP } from '../src/data/letters'
import { QUIZ_LENGTH, STATIONS } from '../src/data/stations'
import { expandBase, SYLLABLE_SET } from '../src/lib/items'
import { baseOf, toneOf } from '../src/lib/pinyin'
import { buildQuiz, DRILLS, drillQuestions, makeQuestion, questionForKey } from '../src/lib/questions'
import { makeRng } from '../src/lib/rng'
import { isNarratedWord, LATIN, narrationOf, normText, splitMarkup, voiceKey, wordsOf } from '../src/lib/speech'
import {
  narratedWordIds,
  narrationSentences,
  QUESTION_KINDS,
  questionLines,
  voiceCatalog,
  voiceLexicon,
  voiceWords,
} from '../src/voice/catalog'

const catalog = voiceCatalog()
/** A recorded syllable, or a neutral-tone one (read with its base syllable). */
const isSyllable = (id: string) => (toneOf(id) === 5 ? expandBase(baseOf(id)).length > 0 : SYLLABLE_SET.has(id))
const sentences = narrationSentences(catalog)
const words = narratedWordIds(catalog)

describe('speech markup', () => {
  it('splits narration into sentences around sound tokens', () => {
    expect(splitMarkup('[b] 像个六。听：{ba1}，{w:ping2_guo3}！')).toEqual([
      { t: 'letter', id: 'b' },
      { t: 'text', text: '像个六。' },
      { t: 'text', text: '听：' },
      { t: 'syl', id: 'ba1' },
      { t: 'word', id: 'ping2_guo3' },
    ])
  })

  it('normalises sentences so equal lines share a clip', () => {
    expect(normText('  ，站开通啦！。 ')).toBe('站开通啦！')
    expect(normText('…！')).toBe('')
    expect(voiceKey(normText('外滩站到了。'))).toBe(voiceKey('外滩站到了。'))
  })
})

describe('voice catalog', () => {
  it('narration is plain Chinese', () => {
    expect(sentences.filter((s) => LATIN.test(s))).toEqual([])
  })

  it('sound tokens name real letters and syllables', () => {
    const bad: string[] = []
    for (const line of catalog)
      for (const p of splitMarkup(line)) {
        if (p.t === 'letter' && !LETTER_MAP[p.id]) bad.push(`[${p.id}] in ${line}`)
        if (p.t === 'syl' && !SYLLABLE_SET.has(p.id)) bad.push(`{${p.id}} in ${line}`)
        if (p.t === 'word' && !p.id.split('_').every(isSyllable)) bad.push(`{w:${p.id}} in ${line}`)
      }
    expect(bad).toEqual([])
  })

  it('every narrated word has 汉字, one per syllable', () => {
    const hanzi = voiceWords()
    for (const id of words) expect([...(hanzi[id] ?? '')].length, id).toBe(id.split('_').length)
  })

  it('pinned readings fit their words', () => {
    for (const [word, ids] of voiceLexicon()) {
      expect([...word].length, word).toBe(ids.length)
      for (const id of ids) expect(isSyllable(id), `${word} ${id}`).toBe(true)
    }
  })

  it('covers questions made with any random seed', () => {
    const known = new Set(sentences)
    const knownWords = new Set(words)
    const lines: string[] = []
    for (const s of STATIONS)
      for (const seed of [71, 72]) {
        const rng = makeRng(seed * 7919 + s.n)
        for (const kind of QUESTION_KINDS) {
          const used = new Set<string>()
          for (let i = 0; i < 6; i++) {
            const q = makeQuestion(kind, s.n, { n: s.n, rng }, used)
            if (q) lines.push(...questionLines(q))
          }
        }
        for (const q of buildQuiz(s.n, QUIZ_LENGTH[s.kind], { n: s.n, rng })) lines.push(...questionLines(q))
      }
    const ctx = { n: STATIONS.length, rng: makeRng(4242) }
    for (const d of DRILLS) for (const q of drillQuestions(d.id, ctx, 20)) lines.push(...questionLines(q))
    for (const k of ['L:b', 'L:ang', 'S:zhi1', 'S:lv4', 'T:3']) {
      const q = questionForKey(k, ctx)
      if (q) lines.push(...questionLines(q))
    }
    const missing = new Set<string>()
    for (const line of lines) {
      for (const s of narrationOf(line)) if (!known.has(s)) missing.add(s)
      for (const w of wordsOf(line)) if (isNarratedWord(w) && !knownWords.has(w)) missing.add(`{w:${w}}`)
    }
    expect([...missing]).toEqual([])
  })
})

describe('narrator clips', () => {
  const root = fileURLToPath(new URL('..', import.meta.url))

  it('the manifest lists a clip for everything the game says', () => {
    const v = new Set(manifest.v)
    const w = new Set(manifest.w)
    expect(sentences.filter((s) => !v.has(voiceKey(s))), 'run `npm run voice`').toEqual([])
    expect(words.filter((id) => !w.has(id)), 'run `npm run voice`').toEqual([])
  })

  it('every clip in the manifest is on disk', () => {
    expect(manifest.v.filter((k) => !existsSync(join(root, 'public/audio/v', `${k}.mp3`)))).toEqual([])
    expect(manifest.w.filter((id) => !existsSync(join(root, 'public/audio/vw', `${id}.mp3`)))).toEqual([])
  })

  it('screens never speak text the catalog cannot see', () => {
    // Narration must come from src/voice/lines.ts, data files or a module's content.ts,
    // so `npm run voice` can pre-record it. A Chinese literal in speak()/say= would not be.
    const CJK = /[\u3400-\u9fff]/
    const SPOKEN = /(?:speak\(|say=\{?|say:\s*)(['"`])((?:(?!\1).)*)\1/g
    const bad: string[] = []
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : [],
      )
    for (const file of walk(join(root, 'src'))) {
      if (/src[/\\](voice|data)[/\\]|content\.ts$/.test(file)) continue
      const src = readFileSync(file, 'utf8')
      for (const m of src.matchAll(SPOKEN)) if (CJK.test(m[2])) bad.push(`${relative(root, file)}: ${m[0]}`)
    }
    expect(bad).toEqual([])
  })
})
