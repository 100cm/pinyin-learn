/**
 * Guided tours and "how to play" cards. All narration markup lives in this file
 * (no React imports) so src/voice/catalog.ts can pre-record it.
 *
 * Narration rules: plain Chinese, short sentences (one clip per 。！？), sounds only
 * as tokens ([b] letter, {ba1} syllable), never a name or a number that changes.
 */
import type { GameId } from '../data/stations'

export interface TourStep {
  /** data-tour anchor to spotlight; none = a centred bubble. Missing anchors are skipped. */
  at?: string
  /** Speech markup, shown with markupText(). */
  say: string
}

export interface Tour {
  /** Stored in profile.seen once finished or skipped. */
  id: string
  steps: TourStep[]
}

const tour = (id: string, steps: TourStep[]): Tour => ({ id, steps })

export const TOURS = {
  map: tour('tour:map', [
    { say: '你好，我是熊猫站长！欢迎来到拼音地铁！' },
    { at: 'intro-entry', say: '第一次学拼音吗？先来上入门课吧！' },
    { at: 'map-station', say: '这是你现在的车站。点它就能出发！' },
    { at: 'map-quests', say: '这是今天的小任务。做完就能开宝箱！' },
    { at: 'coins', say: '这是你的金币。能给宠物买好吃的！' },
    { at: 'nav-pet', say: '这是宠物的家。常去看看它吧！' },
    { at: 'nav-achievements', say: '这里有成就奖杯。多学多练，就能拿到！' },
    { at: 'nav-review', say: '学过的拼音，要常来复习哦！' },
    { at: 'parent', say: '这是给爸爸妈妈看的。好啦，我们出发吧！' },
  ]),
  hub: tour('tour:hub', [
    { at: 'hub-learn', say: '先来这里，认一认新字母！' },
    { at: 'hub-games', say: '再玩玩小游戏，练一练！' },
    { at: 'hub-quiz', say: '学会了就来闯关。通过了，就能去下一站！' },
    { at: 'hub-tip', say: '这是小贴士。点开听一听！' },
  ]),
  learn: tour('tour:learn', [
    { at: 'learn-card', say: '这是新字母。仔细看一看！' },
    { at: 'learn-listen', say: '点小喇叭，听听它怎么读。' },
    { at: 'learn-record', say: '点这里，录下你读的。听听像不像！' },
    { at: 'learn-trace', say: '看看它怎么写，跟着描一描！' },
    { at: 'learn-next', say: '学会了，就点这里学下一个！' },
  ]),
  pet: tour('tour:pet', [
    { at: 'pet-room', say: '这是宠物的小家。摸摸它，它会很开心！' },
    { at: 'pet-food', say: '这里有好吃的。它饿了，就喂喂它！' },
    { at: 'pet-wear', say: '这里能给它打扮，穿上漂亮衣服！' },
    { at: 'pet-shop', say: '去商店，用金币买新东西吧！' },
  ]),
  review: tour('tour:review', [
    { say: '这里是每日复习。学过的拼音，常来练一练！' },
    { say: '每天第一次复习，能拿金币哦！' },
  ]),
  camp: tour('tour:camp', [
    { say: '欢迎来到特训营！这里专门练容易读错的音。' },
    { say: '通过新的车站，就能打开新的特训！' },
  ]),
}

/** The tour for exactly this screen (not its sub-pages), if any. */
export function tourFor(route: string): Tour | null {
  const s = route.split(/[/?#]/).filter(Boolean)
  if (s.length === 1) {
    if (s[0] === 'map') return TOURS.map
    if (s[0] === 'pet') return TOURS.pet
    if (s[0] === 'review') return TOURS.review
    if (s[0] === 'camp') return TOURS.camp
    return null
  }
  if (s[0] === 'station' && /^\d+$/.test(s[1] ?? '')) {
    if (s.length === 2) return TOURS.hub
    if (s.length === 3 && s[2] === 'learn') return TOURS.learn
  }
  return null
}

export interface HowToText {
  /** Speech markup. */
  say: string
  /** Shown instead of markupText(say) when the spoken version carries sounds. */
  text?: string
}

const NOT_CLEAR = '没听清，就点小喇叭。'

/** First-play "how to play" card per game (seen id `howto:<game>`). */
export const HOWTO: Record<GameId, HowToText> = {
  balloon: { say: `听一听，戳破对的气球！${NOT_CLEAR}` },
  fish: { say: `听一听，钓起对的小鱼！${NOT_CLEAR}` },
  mole: { say: `听一听，敲一敲对的地鼠！${NOT_CLEAR}` },
  tone: { say: '听一听，它是第几声？选出对的过山车！' },
  blend: {
    say: '声母和韵母碰一碰，拼成音节。[b] [a] {ba1}。选出拼好的那个！',
    text: '声母和韵母碰一碰，拼成音节。选出拼好的那个！',
  },
  picture: { say: '看看图，听听词。选出它的拼音！' },
  read: { say: '自己读一读拼音。再找出对的图片！' },
  sort: { say: '看看它是哪一类。把它送进对的篮子！' },
  split: { say: '把音节拆开来。找出声母或韵母！' },
  grid: { say: '四线三格里，字母要站对位置。选出写对的那个！' },
  story: { say: '读一读句子，选出对的图！不会读的音节，点一下听一听。' },
  memory: { say: '每次翻开两张卡片。拼音和它的图片，是一对好朋友！' },
  train: { say: '按顺序点一点车厢。把它们接到火车后面！' },
  trace: { say: '从绿色圆点开始，用手指描一描！沿着线条描，不要描歪哦。' },
}

export const howtoId = (game: string) => `howto:${game}`

/** Every speech markup string the tours and how-to cards can say. */
export function tourVoiceLines(): string[] {
  return [...Object.values(TOURS).flatMap((t) => t.steps.map((s) => s.say)), ...Object.values(HOWTO).map((h) => h.say)]
}
