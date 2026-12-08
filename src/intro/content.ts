/**
 * 认识拼音 lesson content. All narration markup for the starter course lives in
 * this file (no React imports) so src/voice/catalog.ts can pre-record it.
 *
 * Every spoken string sits under a key starting with `say` (a string, or an
 * array spoken part by part so a step can light things up as each part plays).
 * Narration is plain Chinese; sounds go in tokens: [m] letter, {mao1} syllable,
 * {w:ma1_ma5} word.
 */
import { FINAL_ORDER, INITIAL_ORDER } from '../data/letters'

/** Speech markup; an array is spoken part by part. */
export type Line = string | readonly string[]

/** Something to tap that says one recorded syllable (or word). */
export interface Sound {
  /** Syllable id (ma3) or word id (ma1_ma5). */
  id: string
  /** 汉字 shown under the pinyin. */
  hz?: string
  /** Picture key (rendered with <Pic>). */
  pic?: string
  say: string
}

const syl = (id: string, hz?: string, pic?: string): Sound => ({ id, hz, pic, say: `{${id}}` })

/** A syllable taken apart: tapping it says 声母, 韵母 (with its tone), then the whole syllable. */
export interface Parted extends Sound {
  sayIni: string
  sayFin: string
}

const parted = (id: string, ini: string, fin: string, hz?: string, pic?: string): Parted => ({
  id,
  hz,
  pic,
  sayIni: `[${ini}]`,
  sayFin: `{${fin}}`,
  say: `[${ini}] {${fin}} {${id}}`,
})

const TONE_WORD = ['', '一声', '二声', '三声', '四声'] as const

/** How a sound token is written on screen when it stands for a 韵母 (ǔ is voiced with the wǔ recording). */
export const SHOW: Record<string, string> = { wu3: 'ǔ', wu4: 'ù' }

// ── list page & finish card ─────────────────────────────────────────────────

export const LIST_SAY = {
  sayHello: '欢迎来到拼音入门课！跟着熊猫站长，一站一站学。',
  sayBack: '欢迎回来！接着学下一课吧。',
  sayAll: '六节课都学完啦！想复习哪一课，就点一点。',
  sayLocked: '先学完前面的课吧。',
}

export const FINISH_SAY = {
  sayDone: '太棒了！这一课学完啦！',
  sayCoins: '奖励你五个金币！',
  sayAll: '你已经认识拼音啦！快去坐拼音地铁吧！',
}

// ── 1 拼音是什么 ─────────────────────────────────────────────────────────────

export const WHAT = {
  hi: {
    say: ['你好！我是熊猫站长。', '今天，我们来认识拼音。'],
    sign: { hz: '拼音', ids: ['pin1', 'yin1'], say: '{pin1} {yin1}' },
  },
  mystery: {
    say: ['看，这个字念什么？', '汉字不会自己说话。'],
    hz: '鹿',
    sayTap: '它不会出声，怎么办呢？',
  },
  magic: {
    say: ['别担心，拼音来帮忙！', '点一点上面的拼音。'],
    word: syl('lu4', '鹿', '🦌'),
    sayAfter: '{lu4}，原来是小鹿！',
  },
  horn: {
    say: ['拼音像个小喇叭，帮汉字说话。', '点一点，听一听。'],
    words: [syl('yu2', '鱼', '🐟'), syl('ma3', '马', '🐴'), syl('hua1', '花', '🌸')],
  },
  read: {
    /** Parts 1–4 read the four characters one by one. */
    say: ['有了拼音，我们自己就能读。', '{mao1}', '{ai4}', '{chi1}', '{yu2}', '学会拼音，不认识的字也能读出来！'],
    words: [syl('mao1', '猫'), syl('ai4', '爱'), syl('chi1', '吃'), syl('yu2', '鱼')],
  },
  check: {
    say: '考考你：哪个是拼音？',
    word: syl('mao1', '猫', '🐱'),
    sayRight: '答对了！这就是拼音。',
    sayHanzi: '这是汉字。拼音是一串字母。',
    sayPic: '这是图画。再找一找拼音吧。',
  },
  bye: {
    say: ['拼音是认字的小钥匙。', '下一课，我们把拼音拆开看看！'],
  },
}

// ── 2 声母和韵母 ─────────────────────────────────────────────────────────────

export const PARTS = {
  syl: {
    say: ['每个字的拼音，叫一个音节。', '{mao1}，就是一个音节。'],
    word: syl('mao1', '猫', '🐱'),
  },
  split: {
    say: ['音节可以拆开！', '点一点，拆开看看。'],
    word: parted('mao1', 'm', 'ao1', '猫', '🐱'),
    sayAfter: ['前面的 [m]，叫声母。', '后面的 {ao1}，叫韵母。'],
  },
  hat: {
    say: ['韵母头上，戴着一顶小帽子。', '这顶帽子，叫声调。', '点一点帽子，换一顶试试！'],
    /** Tapping the hat goes round the four tones. */
    tones: [syl('mao1'), syl('mao2'), syl('mao3'), syl('mao4')],
    sayAfter: '换一顶帽子，读音就变了！',
  },
  more: {
    say: ['再来拆几个！', '点一点，把它们拆开。'],
    words: [parted('ma3', 'm', 'a3', '马', '🐴'), parted('tu4', 't', 'wu4', '兔', '🐰'), parted('gou3', 'g', 'ou3', '狗', '🐶')],
  },
  check1: {
    say: '{ba4}，哪一块是声母？',
    word: parted('ba4', 'b', 'a4'),
    sayRight: '对啦！[b] 在前面，是声母。',
    sayWrong: '{a4} 在后面，是韵母。声母在前面哦。',
  },
  check2: {
    say: '{hu3}，哪一块是韵母？',
    word: parted('hu3', 'h', 'wu3'),
    sayRight: '对啦！{wu3} 在后面，是韵母。',
    sayWrong: '[h] 在前面，是声母。韵母在后面哦。',
  },
  peek: {
    say: ['声母一共有二十三个。', '韵母一共有二十四个。', '不用背，坐地铁慢慢学！'],
    initials: INITIAL_ORDER.map((id) => ({ id, say: `[${id}]` })),
    finals: FINAL_ORDER.map((id) => ({ id, say: `[${id}]` })),
  },
  whole: {
    say: ['还有一些音节，不用拆开。', '要整个读，叫整体认读音节。'],
    words: [syl('zhi1'), syl('shi1'), syl('yi1'), syl('wu1')],
  },
  bye: {
    say: ['记住：声母在前，韵母在后。', '声调像小帽子，戴在韵母头上。'],
    word: parted('mao1', 'm', 'ao1'),
  },
}

// ── 3 四个声调 ───────────────────────────────────────────────────────────────

export const TONES = {
  hats: {
    say: ['韵母的小帽子，一共有四种。', '它们就是四个声调。'],
    marks: ([1, 2, 3, 4] as const).map((t) => ({ tone: t, name: TONE_WORD[t], id: `a${t}`, say: `${TONE_WORD[t]} {a${t}}` })),
  },
  mama: {
    say: ['声调不一样，意思就不一样。', '点一点，听一听。'],
    words: [syl('ma1', '妈', '👩'), syl('ma2', '麻', '🥨'), syl('ma3', '马', '🐴'), syl('ma4', '骂', '😠')],
  },
  roads: {
    say: ['声调就像四条小路。', '点一点，让小车开一开！'],
    roads: [
      { tone: 1, name: TONE_WORD[1], say: '一声，是平平的路。{a1}' },
      { tone: 2, name: TONE_WORD[2], say: '二声，是上坡路。{a2}' },
      { tone: 3, name: TONE_WORD[3], say: '三声，先下坡，再上坡。{a3}' },
      { tone: 4, name: TONE_WORD[4], say: '四声，是下坡路。{a4}' },
    ],
  },
  rhyme: {
    /** Parts 1–4: one tone each. */
    say: ['伸出小手，跟我一起比一比！', '一声平。', '二声扬。', '三声拐弯。', '四声降。'],
    words: ['一声平', '二声扬', '三声拐弯', '四声降'],
  },
  check1: {
    say: ['听一听，这是几声？', '{ma3}'],
    word: syl('ma3'),
    tone: 3,
    sayRight: '对啦！{ma3}，是三声。',
    sayWrong: '再听一听：{ma3}。声音先下去，再上来。',
  },
  check2: {
    say: ['再听一个，这是几声？', '{yu2}'],
    word: syl('yu2'),
    tone: 2,
    sayRight: '真棒！{yu2}，是二声。',
    sayWrong: '再听一听：{yu2}。声音往上扬。',
  },
  light: {
    say: ['有的字读得又轻又短，叫轻声。', '轻声不戴帽子，比如 {w:ma1_ma5}。'],
    words: [
      { id: 'ma1_ma5', hz: '妈妈', pic: '👩', say: '{w:ma1_ma5}' },
      { id: 'ba4_ba5', hz: '爸爸', pic: '👨', say: '{w:ba4_ba5}' },
    ] as Sound[],
  },
  bye: {
    say: ['读准声调，意思才对！', '下一课，去拼音的小房子看看。'],
  },
}

// ── 4 四线三格 ───────────────────────────────────────────────────────────────

export const GRID = {
  house: {
    say: ['拼音字母，住在四线三格里。', '四条线，分出三个格。', '点一点每一格。'],
    floors: [
      { z: 0, name: '上格', say: '这是上格。' },
      { z: 1, name: '中格', say: '这是中格。' },
      { z: 2, name: '下格', say: '这是下格。' },
    ],
  },
  middle: {
    say: ['[a] [o] [e]，住在中格。', '中格要写得满满的。'],
    letters: ['a', 'o', 'e'],
    sayTap: '[a] [o] [e]',
  },
  tall: {
    say: ['有的字母个子高，住上格和中格。', '比如 [b] [d] [h]。'],
    letters: ['b', 'd', 'h'],
    sayTap: '[b] [d] [h]',
  },
  tail: {
    say: ['有的字母拖着小尾巴。', '它们住中格和下格，比如 [g] [p] [y]。'],
    letters: ['g', 'p', 'y'],
    sayTap: '[g] [p] [y]',
  },
  check1: {
    say: '这是 [b]。它往上伸，伸到了哪一格？',
    letter: 'b',
    answer: 0,
    sayRight: '对啦！[b] 伸到了上格。',
    sayWrong: '再看一看，它的竖是往上伸的哦。',
  },
  check2: {
    say: '这是 [p]。它的尾巴，拖到了哪一格？',
    letter: 'p',
    answer: 2,
    sayRight: '对啦！它的尾巴拖到了下格。',
    sayWrong: '再看一看，尾巴是往下拖的哦。',
  },
  check3: {
    say: '哪个 [a] 住对了地方？',
    letter: 'a',
    sayRight: '对啦！[a] 住在中格。',
    sayWrong: '[a] 要住在中格里哦。',
  },
  bye: {
    say: ['高的往上伸，尾巴往下拖。', '字母住对格，拼音才漂亮！'],
    letters: ['a', 'b', 'g'],
  },
}

// ── 5 拼一拼 ─────────────────────────────────────────────────────────────────

export const BLEND = {
  rhyme: {
    /** Parts 1–2 are the two halves of the rhyme. */
    say: ['声母和韵母，可以拼起来。', '前音轻短后音重，', '两音相连猛一碰！'],
  },
  demo1: {
    /** Parts 1–3: 声母, 韵母, then they bump into the syllable. */
    say: ['看我拼一拼！', '[b]', '{a1}', '{ba1}'],
    word: parted('ba1', 'b', 'a1'),
  },
  demo2: {
    say: ['再来一个！', '[m]', '{a1}', '{ma1}'],
    word: parted('ma1', 'm', 'a1'),
  },
  you1: {
    say: ['轮到你啦！', '先点蓝色的，再点红色的。'],
    word: parted('hu3', 'h', 'wu3', '虎', '🐯'),
    sayAfter: '{hu3}，是老虎的虎！',
    sayOrder: '先点蓝色的声母哦。',
  },
  you2: {
    say: ['再拼一个！', '先点蓝色的，再点红色的。'],
    word: parted('tu4', 't', 'wu4', '兔', '🐰'),
    sayAfter: '{tu4}，是小兔的兔！',
    sayOrder: '先点蓝色的声母哦。',
  },
  check1: {
    say: '[m]，{a3}，拼一拼，是哪个？',
    ini: 'm',
    fin: 'a3',
    answer: 'ma3',
    options: ['ma3', 'ba3', 'ma1'],
    sayRight: '对啦！[m]，{a3}，{ma3}！',
    sayWrong: '再听：[m]，{a3}，{ma3}。',
  },
  check2: {
    say: '[b]，{a4}，拼一拼，是哪个？',
    ini: 'b',
    fin: 'a4',
    answer: 'ba4',
    options: ['pa4', 'ba4', 'ba1'],
    sayRight: '对啦！[b]，{a4}，{ba4}！',
    sayWrong: '再听：[b]，{a4}，{ba4}。',
  },
  bye: {
    say: ['你会拼音节啦！', '地铁上有好多音节，等你来拼！'],
    words: ['ba1', 'ma3', 'hu3', 'tu4', 'yu2', 'hua1', 'mao1', 'lu4'],
  },
}

// ── 6 小测验 ─────────────────────────────────────────────────────────────────

export const QUIZ = {
  start: {
    say: ['小测验开始啦！', '一共六道题，加油！'],
  },
  q1: {
    say: '哪个是拼音？',
    word: syl('hua1', '花', '🌸'),
    sayRight: '对！这就是拼音。',
    sayWrong: '拼音是用字母写的哦。',
  },
  q2: {
    say: '{ma1}，声母是哪个？',
    id: 'ma1',
    part: 'ini' as const,
    /** Written options; the first is right. */
    options: ['m', 'ā', 'b'],
    sayRight: '对！声母是 [m]。',
    sayWrong: '声母在音节的前面哦。',
  },
  q3: {
    say: ['听一听，这是几声？', '{ma4}'],
    word: syl('ma4'),
    tone: 4,
    sayRight: '对！{ma4}，是四声。',
    sayWrong: '再听一听：{ma4}。声音往下降。',
  },
  q4: {
    say: '这是 [g]。它的尾巴，住在哪一格？',
    letter: 'g',
    answer: 2,
    sayRight: '对！它的尾巴在下格。',
    sayWrong: '尾巴是往下拖的哦。',
  },
  q5: {
    say: '[d]，{a4}，拼一拼，是哪个？',
    ini: 'd',
    fin: 'a4',
    answer: 'da4',
    options: ['da4', 'ta4', 'da1'],
    sayRight: '对！[d]，{a4}，{da4}！',
    sayWrong: '再听：[d]，{a4}，{da4}。',
  },
  q6: {
    say: '{tu4}，韵母是哪个？',
    id: 'tu4',
    part: 'fin' as const,
    /** Written options; the first is right. */
    options: ['ù', 't', 'ā'],
    sayRight: '对！韵母是 {wu4}。',
    sayWrong: '韵母在音节的后面哦。',
  },
  /** Spoken on the finish card, by stars. */
  score: {
    say3: '全对了！你是拼音小达人！',
    say2: '真不错！你已经认识拼音啦！',
    say1: '完成啦！多练一练，会更棒！',
  },
}

// ── all lines ────────────────────────────────────────────────────────────────

function collect(x: unknown, out: string[], spoken = false) {
  if (typeof x === 'string') {
    if (spoken) out.push(x)
  } else if (Array.isArray(x)) {
    for (const v of x) collect(v, out, spoken)
  } else if (x && typeof x === 'object') {
    for (const [k, v] of Object.entries(x)) collect(v, out, spoken || k.startsWith('say'))
  }
}

/** Every speech markup string the starter course can say. */
export function introVoiceLines(): string[] {
  const out: string[] = []
  collect([LIST_SAY, FINISH_SAY, WHAT, PARTS, TONES, GRID, BLEND, QUIZ], out)
  return [...new Set(out)]
}
