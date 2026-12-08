/**
 * Narrated lines that aren't part of the content data.
 *
 * Everything the game says must come from here or from src/data, so that
 * src/voice/catalog.ts can list it for `npm run voice`. Rules:
 *  - never speak a child's or pet's name (it can't be pre-recorded);
 *  - no Latin letters in narration: put sounds in tokens, e.g. `下一节是 [${x}]`;
 *  - builders take values from a known, finite set (stations, levels…), and the
 *    catalog enumerates that set.
 */
import { LETTER_MAP } from '../data/letters'
import { STAGE_NAMES, type SpeciesMeta, type Stage } from '../data/pets'
import type { Station } from '../data/stations'
import type { PetFeeling } from '../store/selectors'

export const VOICE = {
  welcome: '欢迎来到拼音地铁！',
  welcomeBack: '欢迎回来！',
  newProfileStart: '拼音地铁出发啦！你的宠物蛋会一直陪着你。学得越多，它就长得越快哦！',
  certificate: '恭喜你，成为拼音小博士！',
  eyeBreak: '休息一下，看看远处的绿树吧！',
  timeUp: '今天的学习时间到啦！明天再来吧。',
  chest: '打开宝箱！金币和好吃的都归你啦！',
  memoryWords: '翻开两张卡片，找到拼音和它的图片',
  memoryLetters: '翻开两张卡片，找到字母和它的图片',
  petEgg: '我还是一颗蛋。你多答对题目，我就能出来啦！',
  petEggPat: '咚咚咚……我快要出来啦！',
  petPlay: '好好玩！',
} as const

/** Results headings (read aloud when a round ends). */
export const CHEERS = ['太棒了！', '真厉害！', '你真行！', '了不起！'] as const
export const RESULT_HEADS = {
  good: '做得好！',
  done: '完成啦！',
  retry: '再试一次吧！',
  passed: '过关啦！',
  almost: '差一点点！',
  drillPerfect: '全对！特训成功！',
} as const

export const PET_LINES: Record<PetFeeling, string[]> = {
  hungry: ['肚子咕咕叫，我饿啦……', '好想吃小笼包呀！', '给我一点好吃的吧！'],
  bored: ['陪我玩一会儿吧！', '我有点无聊……', '我们一起玩球好不好？'],
  happy: ['今天真开心！', '我们去学拼音吧！', '你是我最好的朋友！'],
  ok: ['我们一起学拼音吧！', '答对题目，我就会长大哦！', '今天学什么拼音呀？'],
}

export const PAT_LINES = ['嘻嘻，好痒！', '最喜欢你啦！', '再摸摸我的头！', '我们是好朋友！']

/** Shop item names are a fixed set. */
export const petAteSay = (itemName: string) => `${itemName}真好吃！`
export const petWearSay = (itemName: string) => `我戴上${itemName}啦，好看吗？`

export const speciesSay = (s: SpeciesMeta) => `${s.name}，${s.desc}`

export const stationIntroSay = (s: Station) => `${s.name}站到了。${s.fact}`
export const lettersDoneSay = (s: Station) => `太棒了！${s.name}站的字母都认识啦！`
export const quizIntroSay = (s: Station, total: number, need: number) =>
  `${s.name}站闯关考试！一共${total}道题，每道题只能选一次。答对${need}道就能过关。加油！`

/** Letters written in plain text ("n 和 l") → recorded letter sounds ("[n] 和 [l]"). */
export const letterTokens = (s: string) =>
  s.replace(/(?<![A-Za-zü[])[a-zü]{1,4}(?![A-Za-zü\]])/g, (m) => (LETTER_MAP[m] ? `[${m}]` : m))

/** What a celebration card reads aloud. */
export const celebrationSay = (c: { title: string; text: string; say?: string }) =>
  c.say ?? letterTokens(/[。！？!?]$/.test(c.title) ? `${c.title}${c.text}` : `${c.title}。${c.text}`)

/** Celebration speech for cards whose titles carry names. */
export const hatchSay = () => '你的宠物出生啦！快去家园看看它吧。'
export const SPOKEN_LEVELS = 60
export const levelSay = (level: number, grownInto: Stage | null) =>
  (level <= SPOKEN_LEVELS ? `宠物升到 ${level} 级啦！` : '宠物又升级啦！') +
  (grownInto ? `长成${STAGE_NAMES[grownInto]}啦，样子变了哦！` : '多学拼音，它会越长越大！')

export const trainStartSay = (title: string, first: string) => `按${title}的顺序接车厢。第一节是 [${first}]`
export const trainNextSay = (letter: string) => `下一节是 [${letter}]`

export const traceStartSay = (letter: string) => `从绿色圆点开始，跟着小点写 [${letter}]`
export const traceDoneSay = (letter: string) => `[${letter}] 写好啦`
