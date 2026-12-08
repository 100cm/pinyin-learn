export type GameId =
  | 'balloon'
  | 'fish'
  | 'mole'
  | 'tone'
  | 'blend'
  | 'picture'
  | 'read'
  | 'memory'
  | 'sort'
  | 'grid'
  | 'trace'
  | 'train'
  | 'split'
  | 'story'

export type StationKind = 'learn' | 'review' | 'final'

export interface Station {
  n: number
  name: string
  py: string
  emoji: string
  kind: StationKind
  /** Letters introduced here (review stations: the letters being reviewed). */
  letters: string[]
  /** Practice syllable bases; all tones found in the audio manifest are used. */
  bases: string[]
  games: GameId[]
  tips: string[]
  fact: string
}

const S = (
  n: number,
  name: string,
  py: string,
  emoji: string,
  kind: StationKind,
  letters: string,
  bases: string,
  games: GameId[],
  tips: string[],
  fact: string,
): Station => ({
  n,
  name,
  py,
  emoji,
  kind,
  letters: letters.split(' ').filter(Boolean),
  bases: bases.split(' ').filter(Boolean),
  games,
  tips,
  fact,
})

const BASES_3 = 'ba pa ma fa bo po mo fo bi pi mi bu pu mu fu'
const BASES_4 = 'da ta na la de te ne le di ti ni li du tu nu lu nü lü'
const BASES_6 = 'ga ka ha ge ke he gu ku hu gua kua hua guo kuo huo'
const BASES_7 = 'ji qi xi ju qu xu jia qia xia'
const BASES_8 = 'za ca sa ze ce se zu cu su zi ci si zuo cuo suo'
const BASES_9 = 'zha cha sha zhe che she re zhu chu shu ru zhi chi shi ri zhua shua zhuo chuo shuo ruo'
const BASES_10 = 'ya wa wo yi wu yu'
const BASES_12 =
  'ai bai pai mai dai tai nai lai gai kai hai zai cai sai zhai chai shai ei bei pei mei fei nei lei gei hei dui tui gui kui hui zui cui sui zhui chui shui rui wai wei guai huai kuai shuai'
const BASES_13 =
  'ao bao pao mao dao tao nao lao gao kao hao zao cao sao zhao chao shao rao yao ou pou mou fou dou tou lou gou kou hou zou cou sou zhou chou shou rou you diu niu liu jiu qiu xiu biao piao miao diao tiao niao liao jiao qiao xiao'
const BASES_14 = 'bie pie mie die tie nie lie jie qie xie ye nüe lüe jue que xue yue er'
const BASES_15 =
  'an ban pan man fan dan tan nan lan gan kan han zan can san zhan chan shan ran yan wan en ben pen men fen gen ken hen zhen chen shen ren wen bin pin min lin jin qin xin yin dun tun lun gun kun hun zun cun sun zhun chun shun run jun qun xun yun yuan bian pian mian dian tian nian lian jian qian xian duan tuan luan guan kuan huan zhuan chuan shuan ruan juan quan xuan'
const BASES_16 =
  'ang bang pang mang fang dang tang lang gang kang hang zang cang sang zhang chang shang rang yang wang eng beng peng meng feng deng teng neng leng geng keng heng zeng ceng seng zheng cheng sheng reng weng bing ping ming ding ting ning ling jing qing xing ying dong tong nong long gong kong hong zong cong song zhong chong rong yong liang niang jiang qiang xiang guang kuang huang zhuang chuang shuang jiong qiong xiong'

export const STATIONS: Station[] = [
  S(1, '人民广场', 'rén mín guǎng chǎng', '🕊️', 'learn', 'a o e', '', ['balloon', 'tone', 'memory', 'trace'], ['tones'],
    '人民广场有好多白鸽子。拼音地铁从这里出发啦！'),
  S(2, '南京路', 'nán jīng lù', '🛍️', 'learn', 'i u ü', '', ['fish', 'tone', 'memory', 'trace'], ['i-dot', 'tones'],
    '南京路是热闹的步行街，有好多好多商店。'),
  S(3, '外滩', 'wài tān', '🌃', 'learn', 'b p m f', BASES_3, ['balloon', 'blend', 'read', 'trace'], ['two-part'],
    '外滩的夜景亮晶晶，江边有好多漂亮的老房子。'),
  S(4, '东方明珠', 'dōng fāng míng zhū', '🗼', 'learn', 'd t n l', BASES_4, ['fish', 'blend', 'grid', 'trace'], ['bdpq', 'nl-dots'],
    '东方明珠像一串大珠子，站在上面能看到整个上海。'),
  S(5, '陆家嘴', 'lù jiā zuǐ', '🏙️', 'review', 'a o e i u ü b p m f d t n l', `${BASES_3} ${BASES_4}`, ['mole', 'train', 'memory', 'read'], [],
    '陆家嘴的高楼一座比一座高。我们来复习一下吧！'),
  S(6, '豫园', 'yù yuán', '🏯', 'learn', 'g k h', BASES_6, ['blend', 'picture', 'read', 'trace'], ['three-part'],
    '豫园里有九曲桥和小池塘，还能吃到热乎乎的小笼包。'),
  S(7, '城隍庙', 'chéng huáng miào', '🏮', 'learn', 'j q x', BASES_7, ['blend', 'split', 'balloon', 'trace'], ['ü-rule'],
    '过年的时候，城隍庙一带挂满了红灯笼。'),
  S(8, '静安寺', 'jìng ān sì', '🔔', 'learn', 'z c s zi ci si', BASES_8, ['fish', 'blend', 'mole', 'trace'], ['flat-tongue', 'whole'],
    '静安寺金光闪闪，就在热闹的马路旁边。'),
  S(9, '徐家汇', 'xú jiā huì', '📚', 'learn', 'zh ch sh r zhi chi shi ri', BASES_9, ['blend', 'split', 'picture', 'trace'], ['curled-tongue', 'shanghai-r'],
    '徐家汇有一座很老的藏书楼，里面有好多好多书。'),
  S(10, '新天地', 'xīn tiān dì', '🏘️', 'learn', 'y w yi wu yu', BASES_10, ['train', 'read', 'memory', 'trace'], ['y-w', 'whole'],
    '新天地有很多石库门老房子，这是上海特别的房子。'),
  S(11, '上海体育场', 'shàng hǎi tǐ yù chǎng', '🏟️', 'review', 'g k h j q x z c s zh ch sh r y w zi ci si zhi chi shi ri yi wu yu',
    `${BASES_6} ${BASES_7} ${BASES_8} ${BASES_9} ${BASES_10}`, ['sort', 'mole', 'train', 'picture'], [],
    '上海体育场像一只大碗。声母大闯关，加油！'),
  S(12, '中山公园', 'zhōng shān gōng yuán', '🌳', 'learn', 'ai ei ui', BASES_12, ['blend', 'read', 'balloon', 'tone'], ['tone-mark'],
    '中山公园里有大树、草地，还有好玩的游乐场。'),
  S(13, '上海动物园', 'shàng hǎi dòng wù yuán', '🐼', 'learn', 'ao ou iu', BASES_13, ['blend', 'picture', 'fish', 'split'], ['tone-mark'],
    '上海动物园里有大熊猫、长颈鹿和大象。'),
  S(14, '世纪公园', 'shì jì gōng yuán', '🌷', 'learn', 'ie üe er ye yue', BASES_14, ['blend', 'read', 'memory', 'story'], ['er', 'ü-rule'],
    '世纪公园春天开满了郁金香，还可以放风筝。'),
  S(15, '上海科技馆', 'shàng hǎi kē jì guǎn', '🔬', 'learn', 'an en in un ün yuan yin yun', BASES_15, ['blend', 'split', 'picture', 'story'], ['front-nasal', 'whole'],
    '上海科技馆里有机器人，还能做好玩的科学实验。'),
  S(16, '海洋水族馆', 'hǎi yáng shuǐ zú guǎn', '🐠', 'learn', 'ang eng ing ong ying', BASES_16, ['sort', 'blend', 'read', 'story'], ['back-nasal'],
    '海洋水族馆有一条长长的海底隧道，鱼儿在头顶上游来游去。'),
  S(17, '浦东机场', 'pǔ dōng jī chǎng', '✈️', 'review', 'ai ei ui ao ou iu ie üe er an en in un ün ang eng ing ong ye yue yuan yin yun ying',
    `${BASES_12} ${BASES_13} ${BASES_14} ${BASES_15} ${BASES_16}`, ['train', 'story', 'read', 'mole'], [],
    '浦东机场的飞机飞向世界各地。韵母大复习，准备起飞！'),
  S(18, '上海中心', 'shàng hǎi zhōng xīn', '🏆', 'final', '', '', [], [],
    '上海中心是上海最高的大楼。通过终点考试，就能成为拼音小博士！'),
]

export const STATION_COUNT = STATIONS.length

export function stationOf(n: number): Station {
  const s = STATIONS[n - 1]
  if (!s) throw new Error(`no station ${n}`)
  return s
}

export const QUIZ_LENGTH: Record<StationKind, number> = { learn: 10, review: 15, final: 20 }
export const PASS_RATIO = 0.7

export function starsFor(ratio: number): number {
  if (ratio >= 0.95) return 3
  if (ratio >= 0.85) return 2
  if (ratio >= PASS_RATIO) return 1
  return 0
}

export interface Tip {
  id: string
  title: string
  emoji: string
  lines: string[]
  /** Speech markup read aloud for the tip. */
  say: string
}

export const TIPS: Record<string, Tip> = {
  tones: {
    id: 'tones',
    title: '声调歌',
    emoji: '🎢',
    lines: ['ā 一声平平走', 'á 二声爬上坡', 'ǎ 三声下坡又上坡', 'à 四声从高滑下来'],
    say: '一声平平走 {a1}。二声爬上坡 {a2}。三声下坡又上坡 {a3}。四声从高滑下来 {a4}。',
  },
  'i-dot': {
    id: 'i-dot',
    title: 'i 的小圆点',
    emoji: '🎩',
    lines: ['i 上标声调，', '小圆点要去掉：', 'ī  í  ǐ  ì'],
    say: '[i] 上标声调，小圆点要去掉。{yi1} {yi2} {yi3} {yi4}',
  },
  'two-part': {
    id: 'two-part',
    title: '两拼音节',
    emoji: '🤝',
    lines: ['前音轻短后音重，', '两音相连猛一碰。', 'b — ā → bā'],
    say: '前音轻短后音重，两音相连猛一碰。[b] {a1} {ba1}。[m] {a1} {ma1}。',
  },
  bdpq: {
    id: 'bdpq',
    title: 'b d p q 不混淆',
    emoji: '🪞',
    lines: ['右下半圆 b b b', '左下半圆 d d d', '右上半圆 p p p', '左上半圆 q q q'],
    say: '右下半圆 [b] [b] [b]。左下半圆 [d] [d] [d]。右上半圆 [p] [p] [p]。左上半圆 [q] [q] [q]。',
  },
  'nl-dots': {
    id: 'nl-dots',
    title: 'n l 和 ü',
    emoji: '🐟',
    lines: ['小 ü 遇到 n 和 l，', '两点可不能省：', 'nǚ  lǜ', '不加点就变成 nǔ  lù 啦！'],
    say: '[ü] 遇到 [n] 和 [l]，两点可不能省。{nv3} {lv4}。不加点就变成 {nu3} {lu4} 啦！',
  },
  'three-part': {
    id: 'three-part',
    title: '三拼音节',
    emoji: '🥟',
    lines: ['声轻介快韵母响，', '三音连读很顺当。', 'g — u — ā → guā'],
    say: '声轻介快韵母响，三音连读很顺当。[g] [u] {a1} {gua1}。[h] [u] {a1} {hua1}。',
  },
  'ü-rule': {
    id: 'ü-rule',
    title: '小 ü 见了 j q x',
    emoji: '👀',
    lines: ['小 ü 见了 j q x，', '去掉两点还念 ü。', 'j+ü→ju  q+ü→qu  x+ü→xu'],
    say: '[ü] 见了 [j] [q] [x]，去掉两点还念 [ü]。{ju2} {qu4} {xu1}。',
  },
  'flat-tongue': {
    id: 'flat-tongue',
    title: '平舌音',
    emoji: '👅',
    lines: ['z c s 是平舌音，', '舌尖平平抵住牙齿背。', 'zi  ci  si'],
    say: '[z] [c] [s] 是平舌音，舌尖平平地抵住牙齿背。{zi1} {ci1} {si1}。',
  },
  'curled-tongue': {
    id: 'curled-tongue',
    title: '翘舌音',
    emoji: '🌀',
    lines: ['zh ch sh r 是翘舌音，', '舌尖往上翘起来。', 'zi — zhi   ci — chi   si — shi'],
    say: '[zh] [ch] [sh] [r] 是翘舌音，舌尖要往上翘起来。听：{zi1} {zhi1}，{ci1} {chi1}，{si1} {shi1}。',
  },
  'shanghai-r': {
    id: 'shanghai-r',
    title: '上海小朋友注意 r',
    emoji: '🏙️',
    lines: ['r 不是 l，也不是 z，', '舌尖翘起，声音不断：', '日 rì   热 rè'],
    say: '上海的小朋友要注意，[r] 不是 [l]，也不是 [z]。舌尖翘起来，声音不要断。{ri4} {re4}。',
  },
  whole: {
    id: 'whole',
    title: '整体认读音节',
    emoji: '🧩',
    lines: ['整体认读音节，', '不用拼，', '看到就直接读出来！'],
    say: '整体认读音节，不用拼，看到就直接读出来！',
  },
  'y-w': {
    id: 'y-w',
    title: 'y 和 w',
    emoji: '👫',
    lines: ['y w 是一对好朋友，', 'yi  wu  yu', '整体认读真好记。'],
    say: '[y] [w] 是一对好朋友。{yi1} {wu1} {yu1}，整体认读真好记。',
  },
  'tone-mark': {
    id: 'tone-mark',
    title: '标调歌',
    emoji: '🎯',
    lines: ['有 a 不放过，', '没 a 找 o e，', 'i u 并列标在后。', 'hǎo  xiě  liú  duì'],
    say: '有 [a] 不放过，没 [a] 找 [o] [e]，[i] [u] 并列标在后。{hao3} {xie3} {liu2} {dui4}。',
  },
  er: {
    id: 'er',
    title: '特殊韵母 er',
    emoji: '👂',
    lines: ['er 是特殊韵母，', '它不和声母拼，', '自己就能当音节：ěr  èr'],
    say: '[er] 是特殊韵母，它不和声母拼，自己就能当音节。{er3} {er4}。',
  },
  'front-nasal': {
    id: 'front-nasal',
    title: '前鼻韵母',
    emoji: '👃',
    lines: ['an en in un ün', '最后舌尖顶住上牙床，', '声音从鼻子出来。'],
    say: '前鼻韵母，最后舌尖顶住上牙床，声音从鼻子里出来。{an1} {en1} {yin1} {wen1} {yun1}。',
  },
  'back-nasal': {
    id: 'back-nasal',
    title: '后鼻韵母',
    emoji: '🐑',
    lines: ['ang eng ing ong', '舌根往后缩，嘴巴张开，', '声音更响亮。', 'an — ang   in — ing'],
    say: '后鼻韵母，舌根往后缩，声音更响亮。听：{an1} {ang1}，{yin1} {ying1}，{en1} {eng1}。',
  },
}
