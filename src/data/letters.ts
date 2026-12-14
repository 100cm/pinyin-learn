/**
 * Every 声母 / 韵母 / 整体认读音节 with its teaching material.
 *
 * Speech markup used in `rhyme` and elsewhere:
 *   [b]   → recorded sound of a letter (呼读音)
 *   {ma3} → recorded syllable
 *   other text → read by the device's Chinese voice
 */

export type LetterKind = 'initial' | 'final' | 'whole'
export type FinalGroup = 'single' | 'compound' | 'special' | 'nasal'

export interface Letter {
  id: string
  kind: LetterKind
  group?: FinalGroup
  /** Station that introduces it. */
  station: number
  /** Syllable recording used as its sound, e.g. 'bo1' for b. */
  sound: string
  /** Strip the leading consonant from the recording (used for ong ← hong). */
  trim?: boolean
  /** Base (without tone) used for the four-tone recordings, if it has tones. */
  toneBase?: string
  emoji: string
  word: string
  wordPy: string
  rhyme: string
  confuse: string[]
  note?: string
}

const L = (l: Letter) => l

export const LETTERS: Letter[] = [
  // ── 单韵母 ──────────────────────────────────────────
  L({ id: 'a', kind: 'final', group: 'single', station: 1, sound: 'a1', toneBase: 'a', emoji: '👧', word: '阿姨', wordPy: 'ā yí', rhyme: '圆圆脸蛋扎小辫，张大嘴巴 [a] [a] [a]', confuse: ['o', 'e'] }),
  L({ id: 'o', kind: 'final', group: 'single', station: 1, sound: 'o1', toneBase: 'o', emoji: '🐓', word: '公鸡打鸣', wordPy: 'gōng jī dǎ míng', rhyme: '公鸡打鸣喔喔叫，圆圆嘴巴 [o] [o] [o]', confuse: ['e', 'a', 'ou'] }),
  L({ id: 'e', kind: 'final', group: 'single', station: 1, sound: 'e1', toneBase: 'e', emoji: '🦢', word: '白鹅', wordPy: 'bái é', rhyme: '白鹅河里照镜子，扁扁嘴巴 [e] [e] [e]', confuse: ['o', 'a', 'er'] }),
  L({ id: 'i', kind: 'final', group: 'single', station: 2, sound: 'yi1', toneBase: 'yi', emoji: '👕', word: '衣服', wordPy: 'yī fu', rhyme: '一件衣服晾起来，牙齿对齐 [i] [i] [i]', confuse: ['ü', 'ie', 'ei'], note: 'i 上标声调，要把小圆点去掉。' }),
  L({ id: 'u', kind: 'final', group: 'single', station: 2, sound: 'wu1', toneBase: 'wu', emoji: '🐢', word: '乌龟', wordPy: 'wū guī', rhyme: '小乌龟慢慢爬，嘴巴突出 [u] [u] [u]', confuse: ['ü', 'o', 'ou'] }),
  L({ id: 'ü', kind: 'final', group: 'single', station: 2, sound: 'yu1', toneBase: 'yu', emoji: '🐠', word: '小鱼', wordPy: 'xiǎo yú', rhyme: '小鱼吐泡泡，嘴巴圆圆 [ü] [ü] [ü]', confuse: ['u', 'i', 'üe'] }),

  // ── 声母 ────────────────────────────────────────────
  L({ id: 'b', kind: 'initial', station: 3, sound: 'bo1', emoji: '📻', word: '广播', wordPy: 'guǎng bō', rhyme: '右下半圆 [b] [b] [b]，听广播 [b] [b] [b]', confuse: ['d', 'p', 'q'] }),
  L({ id: 'p', kind: 'initial', station: 3, sound: 'po1', emoji: '💦', word: '泼水', wordPy: 'pō shuǐ', rhyme: '右上半圆 [p] [p] [p]，泼泼水 [p] [p] [p]', confuse: ['q', 'b', 'd'] }),
  L({ id: 'm', kind: 'initial', station: 3, sound: 'mo1', emoji: '🤚', word: '摸一摸', wordPy: 'mō yi mō', rhyme: '两个门洞 [m] [m] [m]，摸一摸 [m] [m] [m]', confuse: ['n', 'w'] }),
  L({ id: 'f', kind: 'initial', station: 3, sound: 'fo1', emoji: '✈️', word: '飞机', wordPy: 'fēi jī', rhyme: '一根拐杖 [f] [f] [f]，飞机飞 [f] [f] [f]', confuse: ['t', 'h', 'l'] }),
  L({ id: 'd', kind: 'initial', station: 4, sound: 'de1', emoji: '🐴', word: '马蹄', wordPy: 'mǎ tí', rhyme: '左下半圆 [d] [d] [d]，马蹄嘚嘚 [d] [d] [d]', confuse: ['b', 't', 'p'] }),
  L({ id: 't', kind: 'initial', station: 4, sound: 'te1', emoji: '🐰', word: '兔子', wordPy: 'tù zi', rhyme: '伞把朝上 [t] [t] [t]，小兔跳 [t] [t] [t]', confuse: ['f', 'd', 'l'] }),
  L({ id: 'n', kind: 'initial', station: 4, sound: 'ne1', emoji: '🥛', word: '牛奶', wordPy: 'niú nǎi', rhyme: '一个门洞 [n] [n] [n]，喝牛奶 [n] [n] [n]', confuse: ['m', 'l', 'h'] }),
  L({ id: 'l', kind: 'initial', station: 4, sound: 'le1', emoji: '🍐', word: '梨', wordPy: 'lí', rhyme: '一根小棍 [l] [l] [l]，大鸭梨 [l] [l] [l]', confuse: ['n', 'r', 't'] }),
  L({ id: 'g', kind: 'initial', station: 6, sound: 'ge1', emoji: '🕊️', word: '鸽子', wordPy: 'gē zi', rhyme: '像个九字 [g] [g] [g]，白鸽子 [g] [g] [g]', confuse: ['k', 'q', 'h'] }),
  L({ id: 'k', kind: 'initial', station: 6, sound: 'ke1', emoji: '🐸', word: '蝌蚪', wordPy: 'kē dǒu', rhyme: '小蝌蚪 [k] [k] [k]，游呀游 [k] [k] [k]', confuse: ['g', 'h'] }),
  L({ id: 'h', kind: 'initial', station: 6, sound: 'he1', emoji: '🥤', word: '喝水', wordPy: 'hē shuǐ', rhyme: '像把椅子 [h] [h] [h]，喝口水 [h] [h] [h]', confuse: ['f', 'k', 'n'] }),
  L({ id: 'j', kind: 'initial', station: 7, sound: 'ji1', emoji: '🐔', word: '母鸡', wordPy: 'mǔ jī', rhyme: '母鸡咯咯 [j] [j] [j]，竖左弯加点 [j] [j] [j]', confuse: ['q', 'x', 'zh'] }),
  L({ id: 'q', kind: 'initial', station: 7, sound: 'qi1', emoji: '🎈', word: '气球', wordPy: 'qì qiú', rhyme: '左上半圆 [q] [q] [q]，大气球 [q] [q] [q]', confuse: ['p', 'j', 'ch'] }),
  L({ id: 'x', kind: 'initial', station: 7, sound: 'xi1', emoji: '🍉', word: '西瓜', wordPy: 'xī guā', rhyme: '切开西瓜 [x] [x] [x]，一个叉叉 [x] [x] [x]', confuse: ['j', 'q', 'sh'] }),
  L({ id: 'z', kind: 'initial', station: 8, sound: 'zi1', emoji: '💺', word: '坐', wordPy: 'zuò', rhyme: '像个 2 字 [z] [z] [z]，坐一坐 [z] [z] [z]', confuse: ['zh', 'c', 's'] }),
  L({ id: 'c', kind: 'initial', station: 8, sound: 'ci1', emoji: '🌿', word: '小草', wordPy: 'xiǎo cǎo', rhyme: '半个圆圈 [c] [c] [c]，小草绿 [c] [c] [c]', confuse: ['ch', 'z', 's'] }),
  L({ id: 's', kind: 'initial', station: 8, sound: 'si1', emoji: '☂️', word: '雨伞', wordPy: 'yǔ sǎn', rhyme: '半个 8 字 [s] [s] [s]，小雨伞 [s] [s] [s]', confuse: ['sh', 'z', 'c'] }),
  L({ id: 'zh', kind: 'initial', station: 9, sound: 'zhi1', emoji: '🕷️', word: '蜘蛛', wordPy: 'zhī zhū', rhyme: '[z] 加 [h]，舌头翘 [zh] [zh] [zh]，蜘蛛织网 [zh] [zh] [zh]', confuse: ['z', 'ch', 'sh'] }),
  L({ id: 'ch', kind: 'initial', station: 9, sound: 'chi1', emoji: '🚂', word: '火车', wordPy: 'huǒ chē', rhyme: '[c] 加 [h]，舌头翘 [ch] [ch] [ch]，坐火车 [ch] [ch] [ch]', confuse: ['c', 'zh', 'sh'] }),
  L({ id: 'sh', kind: 'initial', station: 9, sound: 'shi1', emoji: '📖', word: '读书', wordPy: 'dú shū', rhyme: '[s] 加 [h]，舌头翘 [sh] [sh] [sh]，爱读书 [sh] [sh] [sh]', confuse: ['s', 'zh', 'ch'] }),
  L({ id: 'r', kind: 'initial', station: 9, sound: 'ri1', emoji: '☀️', word: '红日', wordPy: 'hóng rì', rhyme: '一棵小苗 [r] [r] [r]，红红太阳 [r] [r] [r]', confuse: ['l', 'sh', 'n'] }),
  L({ id: 'y', kind: 'initial', station: 10, sound: 'yi1', emoji: '🦆', word: '鸭子', wordPy: 'yā zi', rhyme: '像个树杈 [y] [y] [y]，小鸭子 [y] [y] [y]', confuse: ['w', 'j'] }),
  L({ id: 'w', kind: 'initial', station: 10, sound: 'wu1', emoji: '🏠', word: '房屋', wordPy: 'fáng wū', rhyme: '屋顶尖尖 [w] [w] [w]，小房屋 [w] [w] [w]', confuse: ['y', 'm'] }),

  // ── 复韵母 / 特殊韵母 ───────────────────────────────
  L({ id: 'ai', kind: 'final', group: 'compound', station: 12, sound: 'ai1', toneBase: 'ai', emoji: '❤️', word: '爱心', wordPy: 'ài xīn', rhyme: '相亲又相爱 [ai] [ai] [ai]', confuse: ['ei', 'ao', 'an'] }),
  L({ id: 'ei', kind: 'final', group: 'compound', station: 12, sound: 'ei1', toneBase: 'ei', emoji: '🏆', word: '奖杯', wordPy: 'jiǎng bēi', rhyme: '捧起大奖杯 [ei] [ei] [ei]', confuse: ['ai', 'ui', 'ie'] }),
  L({ id: 'ui', kind: 'final', group: 'compound', station: 12, sound: 'wei1', toneBase: 'wei', emoji: '🧣', word: '围巾', wordPy: 'wéi jīn', rhyme: '围巾围一围 [ui] [ui] [ui]', confuse: ['iu', 'ei', 'un'] }),
  L({ id: 'ao', kind: 'final', group: 'compound', station: 13, sound: 'ao1', toneBase: 'ao', emoji: '🧥', word: '棉袄', wordPy: 'mián ǎo', rhyme: '穿上小棉袄 [ao] [ao] [ao]', confuse: ['ou', 'ai', 'ang'] }),
  L({ id: 'ou', kind: 'final', group: 'compound', station: 13, sound: 'ou1', toneBase: 'ou', emoji: '🐦', word: '海鸥', wordPy: 'hǎi ōu', rhyme: '海鸥飞呀飞 [ou] [ou] [ou]', confuse: ['ao', 'iu', 'o'] }),
  L({ id: 'iu', kind: 'final', group: 'compound', station: 13, sound: 'you1', toneBase: 'you', emoji: '🏊', word: '游泳', wordPy: 'yóu yǒng', rhyme: '游泳游泳 [iu] [iu] [iu]', confuse: ['ui', 'ou', 'in'] }),
  L({ id: 'ie', kind: 'final', group: 'compound', station: 14, sound: 'ye1', toneBase: 'ye', emoji: '🥥', word: '椰子', wordPy: 'yē zi', rhyme: '高高椰子树 [ie] [ie] [ie]', confuse: ['üe', 'ei', 'i'] }),
  L({ id: 'üe', kind: 'final', group: 'compound', station: 14, sound: 'yue1', toneBase: 'yue', emoji: '🌙', word: '月牙', wordPy: 'yuè yá', rhyme: '弯弯小月牙 [üe] [üe] [üe]', confuse: ['ie', 'ü', 'ün'] }),
  L({ id: 'er', kind: 'final', group: 'special', station: 14, sound: 'er1', toneBase: 'er', emoji: '👂', word: '耳朵', wordPy: 'ěr duo', rhyme: '竖起小耳朵 [er] [er] [er]', confuse: ['e', 'ei'], note: 'er 是特殊韵母，它不和声母拼。' }),

  // ── 鼻韵母 ──────────────────────────────────────────
  L({ id: 'an', kind: 'final', group: 'nasal', station: 15, sound: 'an1', toneBase: 'an', emoji: '⛰️', word: '大山', wordPy: 'dà shān', rhyme: '高高大山 [an] [an] [an]', confuse: ['ang', 'en', 'ai'] }),
  L({ id: 'en', kind: 'final', group: 'nasal', station: 15, sound: 'en1', toneBase: 'en', emoji: '🔔', word: '摁门铃', wordPy: 'èn mén líng', rhyme: '摁摁门铃 [en] [en] [en]', confuse: ['eng', 'an', 'in'] }),
  L({ id: 'in', kind: 'final', group: 'nasal', station: 15, sound: 'yin1', toneBase: 'yin', emoji: '🎵', word: '音乐', wordPy: 'yīn yuè', rhyme: '听听音乐 [in] [in] [in]', confuse: ['ing', 'en', 'ün'] }),
  L({ id: 'un', kind: 'final', group: 'nasal', station: 15, sound: 'wen1', toneBase: 'wen', emoji: '🦟', word: '蚊子', wordPy: 'wén zi', rhyme: '小小蚊子 [un] [un] [un]', confuse: ['ün', 'en', 'ong'] }),
  L({ id: 'ün', kind: 'final', group: 'nasal', station: 15, sound: 'yun1', toneBase: 'yun', emoji: '👗', word: '裙子', wordPy: 'qún zi', rhyme: '漂亮花裙子 [ün] [ün] [ün]', confuse: ['un', 'in', 'üe'] }),
  L({ id: 'ang', kind: 'final', group: 'nasal', station: 16, sound: 'ang1', toneBase: 'ang', emoji: '🐑', word: '山羊', wordPy: 'shān yáng', rhyme: '咩咩小山羊 [ang] [ang] [ang]', confuse: ['an', 'eng', 'ong'] }),
  L({ id: 'eng', kind: 'final', group: 'nasal', station: 16, sound: 'eng1', toneBase: 'eng', emoji: '💡', word: '台灯', wordPy: 'tái dēng', rhyme: '台灯亮亮 [eng] [eng] [eng]', confuse: ['en', 'ang', 'ing'] }),
  L({ id: 'ing', kind: 'final', group: 'nasal', station: 16, sound: 'ying1', toneBase: 'ying', emoji: '🦅', word: '老鹰', wordPy: 'lǎo yīng', rhyme: '老鹰飞呀飞 [ing] [ing] [ing]', confuse: ['in', 'eng', 'iu'] }),
  L({ id: 'ong', kind: 'final', group: 'nasal', station: 16, sound: 'hong1', trim: true, emoji: '⏰', word: '闹钟', wordPy: 'nào zhōng', rhyme: '闹钟响啦 [ong] [ong] [ong]', confuse: ['eng', 'un', 'ang'], note: 'ong 不单独成音节，要和声母拼：东 {dong1}，红 {hong2}。' }),

  // ── 整体认读音节 ────────────────────────────────────
  L({ id: 'zhi', kind: 'whole', station: 9, sound: 'zhi1', toneBase: 'zhi', emoji: '📄', word: '纸', wordPy: 'zhǐ', rhyme: '整体认读 [zhi]，一张白纸 {zhi3}', confuse: ['zi', 'chi', 'shi'] }),
  L({ id: 'chi', kind: 'whole', station: 9, sound: 'chi1', toneBase: 'chi', emoji: '🍽️', word: '吃饭', wordPy: 'chī fàn', rhyme: '整体认读 [chi]，吃饭啦 {chi1}', confuse: ['ci', 'zhi', 'shi'] }),
  L({ id: 'shi', kind: 'whole', station: 9, sound: 'shi1', toneBase: 'shi', emoji: '🦁', word: '狮子', wordPy: 'shī zi', rhyme: '整体认读 [shi]，大狮子 {shi1}', confuse: ['si', 'zhi', 'chi'] }),
  L({ id: 'ri', kind: 'whole', station: 9, sound: 'ri1', toneBase: 'ri', emoji: '📅', word: '日历', wordPy: 'rì lì', rhyme: '整体认读 [ri]，翻日历 {ri4}', confuse: ['shi', 'yi'] }),
  L({ id: 'zi', kind: 'whole', station: 8, sound: 'zi1', toneBase: 'zi', emoji: '✍️', word: '写字', wordPy: 'xiě zì', rhyme: '整体认读 [zi]，写写字 {zi4}', confuse: ['zhi', 'ci', 'si'] }),
  L({ id: 'ci', kind: 'whole', station: 8, sound: 'ci1', toneBase: 'ci', emoji: '🦔', word: '刺猬', wordPy: 'cì wei', rhyme: '整体认读 [ci]，小刺猬 {ci4}', confuse: ['chi', 'zi', 'si'] }),
  L({ id: 'si', kind: 'whole', station: 8, sound: 'si1', toneBase: 'si', emoji: '🐛', word: '蚕丝', wordPy: 'cán sī', rhyme: '整体认读 [si]，吐蚕丝 {si1}', confuse: ['shi', 'zi', 'ci'] }),
  L({ id: 'yi', kind: 'whole', station: 10, sound: 'yi1', toneBase: 'yi', emoji: '1️⃣', word: '一', wordPy: 'yī', rhyme: '整体认读 [yi]，数字一 {yi1}', confuse: ['yu', 'wu', 'ye'] }),
  L({ id: 'wu', kind: 'whole', station: 10, sound: 'wu1', toneBase: 'wu', emoji: '5️⃣', word: '五', wordPy: 'wǔ', rhyme: '整体认读 [wu]，数字五 {wu3}', confuse: ['yu', 'yi'] }),
  L({ id: 'yu', kind: 'whole', station: 10, sound: 'yu1', toneBase: 'yu', emoji: '🌧️', word: '下雨', wordPy: 'xià yǔ', rhyme: '整体认读 [yu]，下雨啦 {yu3}', confuse: ['yi', 'wu', 'yue'] }),
  L({ id: 'ye', kind: 'whole', station: 14, sound: 'ye1', toneBase: 'ye', emoji: '🍃', word: '树叶', wordPy: 'shù yè', rhyme: '整体认读 [ye]，绿树叶 {ye4}', confuse: ['yue', 'yi'] }),
  L({ id: 'yue', kind: 'whole', station: 14, sound: 'yue1', toneBase: 'yue', emoji: '🌕', word: '月亮', wordPy: 'yuè liang', rhyme: '整体认读 [yue]，圆月亮 {yue4}', confuse: ['ye', 'yun', 'yu'] }),
  L({ id: 'yuan', kind: 'whole', station: 15, sound: 'yuan1', toneBase: 'yuan', emoji: '⭕', word: '圆圈', wordPy: 'yuán quān', rhyme: '整体认读 [yuan]，画圆圈 {yuan2}', confuse: ['yun', 'yin'] }),
  L({ id: 'yin', kind: 'whole', station: 15, sound: 'yin1', toneBase: 'yin', emoji: '🥈', word: '银牌', wordPy: 'yín pái', rhyme: '整体认读 [yin]，亮银牌 {yin2}', confuse: ['ying', 'yun'] }),
  L({ id: 'yun', kind: 'whole', station: 15, sound: 'yun1', toneBase: 'yun', emoji: '☁️', word: '白云', wordPy: 'bái yún', rhyme: '整体认读 [yun]，白云飘 {yun2}', confuse: ['yin', 'yuan', 'yue'] }),
  L({ id: 'ying', kind: 'whole', station: 16, sound: 'ying1', toneBase: 'ying', emoji: '🍒', word: '樱桃', wordPy: 'yīng táo', rhyme: '整体认读 [ying]，红樱桃 {ying1}', confuse: ['yin', 'yi'] }),
]

export const LETTER_MAP: Record<string, Letter> = Object.fromEntries(LETTERS.map((l) => [l.id, l]))

/** Textbook order of the 声母表 (used by the train game). */
export const INITIAL_ORDER = ['b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'zh', 'ch', 'sh', 'r', 'z', 'c', 's', 'y', 'w']
export const FINAL_ORDER = ['a', 'o', 'e', 'i', 'u', 'ü', 'ai', 'ei', 'ui', 'ao', 'ou', 'iu', 'ie', 'üe', 'er', 'an', 'en', 'in', 'un', 'ün', 'ang', 'eng', 'ing', 'ong']
export const WHOLE_ORDER = ['zhi', 'chi', 'shi', 'ri', 'zi', 'ci', 'si', 'yi', 'wu', 'yu', 'ye', 'yue', 'yuan', 'yin', 'yun', 'ying']

export const GROUP_NAMES: Record<string, string> = {
  initial: '声母',
  single: '单韵母',
  compound: '复韵母',
  special: '特殊韵母',
  nasal: '鼻韵母',
  whole: '整体认读',
}

export function letterGroup(l: Letter): string {
  if (l.kind === 'final') return l.group ?? 'single'
  return l.kind
}

/** Key used to avoid offering two options that sound the same (e.g. i / yi). */
export function soundKey(l: Letter): string {
  return l.sound + (l.trim ? '~' : '')
}
