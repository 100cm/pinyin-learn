import { describe, expect, it } from 'vitest'
import {
  composeBase,
  decompose,
  idToMarked,
  markTone,
  markedToId,
  parseId,
  phraseToIds,
  toneMarkIndex,
} from '../src/lib/pinyin'

describe('markTone follows 标调规则', () => {
  it.each([
    ['guang', 1, 'guāng'],
    ['xie', 3, 'xiě'],
    ['shui', 3, 'shuǐ'],
    ['liu', 4, 'liù'],
    ['zhou', 1, 'zhōu'],
    ['guo', 3, 'guǒ'],
    ['xiong', 2, 'xióng'],
    ['lüe', 4, 'lüè'],
    ['nü', 3, 'nǚ'],
    ['er', 2, 'ér'],
    ['yun', 2, 'yún'],
    ['ju', 2, 'jú'],
    ['ma', 5, 'ma'],
    ['i', 1, 'ī'],
  ] as const)('%s + %i → %s', (base, tone, out) => {
    expect(markTone(base, tone)).toBe(out)
  })

  it('reports the marked vowel position', () => {
    expect(toneMarkIndex('shui')).toBe(3)
    expect(toneMarkIndex('liu')).toBe(2)
    expect(toneMarkIndex('hao')).toBe(1)
  })
})

describe('id conversion', () => {
  it('round-trips ü syllables', () => {
    expect(idToMarked('lv4')).toBe('lǜ')
    expect(markedToId('lǜ')).toBe('lv4')
    expect(idToMarked('nve4')).toBe('nüè')
    expect(markedToId('jú')).toBe('ju2')
    expect(parseId('jv4')).toEqual({ base: 'ju', tone: 4 })
  })

  it('splits phrases', () => {
    expect(phraseToIds('píng guǒ')).toEqual(['ping2', 'guo3'])
    expect(phraseToIds('mā ma')).toEqual(['ma1', 'ma5'])
    expect(phraseToIds('Wǒ ài shàng hǎi。')).toEqual(['wo3', 'ai4', 'shang4', 'hai3'])
  })
})

describe('decompose', () => {
  it('handles two- and three-part syllables', () => {
    expect(decompose('ba')).toMatchObject({ initial: 'b', medial: '', final: 'a' })
    expect(decompose('hua')).toMatchObject({ initial: 'h', medial: 'u', final: 'a' })
    expect(decompose('xiong')).toMatchObject({ initial: 'x', medial: 'i', final: 'ong' })
    expect(decompose('zhuang')).toMatchObject({ initial: 'zh', medial: 'u', final: 'ang' })
    expect(decompose('juan')).toMatchObject({ initial: 'j', medial: 'ü', final: 'an' })
  })

  it('applies the ü rule for j q x', () => {
    expect(decompose('ju')).toMatchObject({ initial: 'j', final: 'ü' })
    expect(decompose('xue')).toMatchObject({ initial: 'x', final: 'üe' })
    expect(decompose('qun')).toMatchObject({ initial: 'q', final: 'ün' })
    expect(decompose('lü')).toMatchObject({ initial: 'l', final: 'ü' })
    expect(decompose('lu')).toMatchObject({ initial: 'l', final: 'u' })
  })

  it('recognises 整体认读 and zero-initial syllables', () => {
    expect(decompose('zhi')?.whole).toBe('zhi')
    expect(decompose('yuan')?.whole).toBe('yuan')
    expect(decompose('ang')).toMatchObject({ initial: '', final: 'ang' })
    expect(decompose('er')).toMatchObject({ initial: '', final: 'er' })
    expect(decompose('wang')).toMatchObject({ initial: 'w', final: 'ang' })
    expect(decompose('you')).toMatchObject({ initial: 'y', final: 'ou' })
  })

  it('rejects junk', () => {
    expect(decompose('bx')).toBeNull()
    expect(decompose('zh')).toBeNull()
  })

  it('composes back with the dots rule', () => {
    expect(composeBase('j', '', 'ü')).toBe('ju')
    expect(composeBase('x', 'ü', 'an')).toBe('xuan')
    expect(composeBase('n', '', 'ü')).toBe('nü')
    expect(composeBase('g', 'u', 'a')).toBe('gua')
  })
})
