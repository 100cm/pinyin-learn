import { existsSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LETTERS, LETTER_MAP } from '../src/data/letters'
import { QUIZ_LENGTH, STATIONS, TIPS } from '../src/data/stations'
import { hasGlyphs } from '../src/data/strokes'
import { SENTENCES, VOCAB, sentenceTokens } from '../src/data/vocab'
import { parseSpeech, speechBounds, syllableUrl } from '../src/lib/audio'
import {
  SYLLABLE_SET,
  baseStation,
  expandBase,
  sentenceStation,
  sentencesUpTo,
  stationRange,
  stationSyllables,
  syllableStation,
  wordStation,
} from '../src/lib/items'
import { baseOf, toneOf } from '../src/lib/pinyin'

const MARKUP = /\[([^\]]+)\]|\{([^}]+)\}/g

function checkMarkup(text: string, where: string) {
  for (const m of text.matchAll(MARKUP)) {
    if (m[1]) expect(LETTER_MAP[m[1]], `${where}: [${m[1]}]`).toBeDefined()
    if (m[2]) expect(SYLLABLE_SET.has(m[2]), `${where}: {${m[2]}}`).toBe(true)
  }
}

describe('letters', () => {
  it('have recorded sounds and four tones', () => {
    for (const l of LETTERS) {
      expect(SYLLABLE_SET.has(l.sound), `${l.id} sound ${l.sound}`).toBe(true)
      if (l.toneBase) expect(expandBase(l.toneBase), l.id).toHaveLength(4)
    }
  })

  it('use unique pictures and drawable glyphs', () => {
    const emojis = LETTERS.map((l) => l.emoji)
    expect(new Set(emojis).size).toBe(emojis.length)
    for (const l of LETTERS) expect(hasGlyphs(l.id), l.id).toBe(true)
  })

  it('have valid rhymes and confusions', () => {
    for (const l of LETTERS) {
      checkMarkup(l.rhyme, l.id)
      if (l.note) checkMarkup(l.note, l.id)
      for (const c of l.confuse) expect(LETTER_MAP[c], `${l.id} confuse ${c}`).toBeDefined()
    }
  })

  it('are each introduced at exactly the station that lists them', () => {
    for (const l of LETTERS) {
      const learn = STATIONS.filter((s) => s.kind === 'learn' && s.letters.includes(l.id))
      expect(learn.map((s) => s.n), l.id).toEqual([l.station])
    }
  })

  it('o plays the steady-o re-edits, not the recordings that slide into u', () => {
    const urls = ['[o]', '{o1}', '{o2}', '{o3}', '{o4}', '{ou1}'].map((m) => {
      const [seg] = parseSpeech(m)
      return seg?.t === 'clip' ? seg.url.replace(/^.*audio\//, '') : null
    })
    expect(urls).toEqual(['s-edit/o1.mp3', 's-edit/o1.mp3', 's-edit/o2.mp3', 's-edit/o3.mp3', 's-edit/o4.mp3', 's/ou1.mp3'])
    for (const url of urls) expect(existsSync(new URL(`../public/audio/${url}`, import.meta.url)), url!).toBe(true)
  })
})

describe('recordings', () => {
  it('play every fixed copy in audio/s-edit, and only those', () => {
    const files = readdirSync(new URL('../public/audio/s-edit/', import.meta.url)).map((f) => f.replace(/\.mp3$/, ''))
    const routed = [...SYLLABLE_SET].filter((id) => syllableUrl(id).includes('/s-edit/'))
    expect(routed.sort()).toEqual(files.sort())
  })

  it('keep the quiet hiss before a vowel when trimmed, but not a click in the silence', () => {
    const rate = 48000
    let s = 1
    const noise = () => {
      s ^= s << 13
      s ^= s >>> 17
      s ^= s << 5
      return (s >>> 0) / 2 ** 31 - 1
    }
    const x = new Float32Array(rate)
    for (let i = 0; i < x.length; i++) {
      const t = i / rate
      x[i] = 0.0002 * noise()
      if (t >= 0.1 && t < 0.101) x[i] += 0.05 * noise()
      if (t >= 0.3 && t < 0.42) x[i] += 0.01 * noise()
      if (t >= 0.42 && t < 0.8) x[i] += 0.5 * Math.sin(2 * Math.PI * 200 * t)
    }
    const { start } = speechBounds(x, rate, false)
    expect(start).toBeGreaterThan(0.25)
    expect(start).toBeLessThanOrEqual(0.3)
  })
})

describe('stations', () => {
  it('only practise syllables the child can already read', () => {
    for (const s of STATIONS) {
      for (const b of s.bases) {
        expect(expandBase(b).length, `${s.n} ${b} recorded`).toBeGreaterThan(0)
        expect(baseStation(b), `${s.n} ${b}`).toBeLessThanOrEqual(s.n)
      }
      for (const id of s.letters) expect(LETTER_MAP[id], `${s.n} ${id}`).toBeDefined()
      for (const t of s.tips) expect(TIPS[t], `${s.n} tip ${t}`).toBeDefined()
    }
  })

  it('review the right ranges', () => {
    expect(stationRange(5)).toEqual([1, 4])
    expect(stationRange(11)).toEqual([6, 10])
    expect(stationRange(17)).toEqual([12, 16])
    expect(stationRange(18)).toEqual([1, 17])
    expect(stationRange(7)).toEqual([7, 7])
  })

  it('have enough practice syllables from station 3 on', () => {
    for (const s of STATIONS.filter((x) => x.n >= 3)) {
      expect(stationSyllables(s.n).length, `${s.n}`).toBeGreaterThanOrEqual(12)
    }
  })

  it('have quiz lengths for every kind', () => {
    for (const s of STATIONS) expect(QUIZ_LENGTH[s.kind]).toBeGreaterThan(0)
  })

  it('tips use valid speech markup', () => {
    for (const t of Object.values(TIPS)) checkMarkup(t.say, t.id)
  })
})

describe('vocabulary', () => {
  it('has unique ids and pictures', () => {
    const ids = VOCAB.map((w) => w.id)
    const emojis = VOCAB.map((w) => w.emoji)
    expect(new Set(ids).size).toBe(ids.length)
    expect(new Set(emojis).size, emojis.filter((e, i) => emojis.indexOf(e) !== i).join(' ')).toBe(emojis.length)
  })

  it('only uses recorded, teachable syllables', () => {
    for (const w of VOCAB) {
      for (const id of w.syllables) {
        if (toneOf(id) === 5) expect(expandBase(baseOf(id)).length, `${w.hanzi} ${id}`).toBeGreaterThan(0)
        else expect(SYLLABLE_SET.has(id), `${w.hanzi} ${id}`).toBe(true)
      }
      expect(wordStation(w), w.hanzi).toBeLessThanOrEqual(16)
    }
  })

  it('has picture words from the first initials station', () => {
    for (const n of [3, 4, 6, 7, 8, 9, 10, 12, 13, 14, 15, 16]) {
      const own = VOCAB.filter((w) => wordStation(w) === n)
      expect(own.length, `station ${n}`).toBeGreaterThanOrEqual(5)
    }
  })
})

describe('sentences', () => {
  it('are readable and have distinct scenes', () => {
    for (const s of SENTENCES) {
      const toks = sentenceTokens(s.py)
      expect(toks.length).toBeGreaterThan(1)
      for (const t of toks) {
        const ok = toneOf(t.id) === 5 ? expandBase(baseOf(t.id)).length > 0 : SYLLABLE_SET.has(t.id)
        expect(ok, `${s.hanzi} ${t.text}`).toBe(true)
        expect(syllableStation(t.id), `${s.hanzi} ${t.text}`).toBeLessThan(Infinity)
      }
      expect(new Set(s.scenes).size, s.hanzi).toBe(3)
      expect(sentenceStation(s)).toBeLessThanOrEqual(16)
    }
  })

  it('has enough sentences for every story station', () => {
    for (const st of STATIONS.filter((x) => x.games.includes('story'))) {
      expect(sentencesUpTo(st.n).length, `station ${st.n}`).toBeGreaterThanOrEqual(5)
    }
  })
})
