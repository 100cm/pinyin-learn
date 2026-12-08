import { phraseToIds } from '../lib/pinyin'

export interface Word {
  id: string
  hanzi: string
  py: string
  emoji: string
  syllables: string[]
}

/** Picture words. Each emoji is unique so picture questions are never ambiguous. */
const RAW: [string, string, string][] = [
  // st1–4
  ['鹅', 'é', '🦢'],
  ['爸爸', 'bà ba', '👨'],
  ['妈妈', 'mā ma', '👩'],
  ['八', 'bā', '8️⃣'],
  ['马', 'mǎ', '🐴'],
  ['笔', 'bǐ', '✏️'],
  ['米', 'mǐ', '🍚'],
  ['木马', 'mù mǎ', '🎠'],
  ['兔', 'tù', '🐰'],
  ['鹿', 'lù', '🦌'],
  ['梨', 'lí', '🍐'],
  ['地图', 'dì tú', '🗺️'],
  ['马路', 'mǎ lù', '🛣️'],
  ['喇叭', 'lǎ ba', '🎺'],
  // st6–7
  ['花', 'huā', '🌸'],
  ['火', 'huǒ', '🔥'],
  ['鼓', 'gǔ', '🥁'],
  ['哭', 'kū', '😭'],
  ['画', 'huà', '🖼️'],
  ['蘑菇', 'mó gu', '🍄'],
  ['菠萝', 'bō luó', '🍍'],
  ['萝卜', 'luó bo', '🥕'],
  ['鸡', 'jī', '🐔'],
  ['旗', 'qí', '🚩'],
  ['七', 'qī', '7️⃣'],
  ['虾', 'xiā', '🦐'],
  ['家', 'jiā', '🏠'],
  ['西瓜', 'xī guā', '🍉'],
  ['菊花', 'jú huā', '🌼'],
  ['企鹅', 'qǐ é', '🐧'],
  ['吉他', 'jí tā', '🎸'],
  // st8–10
  ['四', 'sì', '4️⃣'],
  ['鸽子', 'gē zi', '🕊️'],
  ['橘子', 'jú zi', '🍊'],
  ['胡子', 'hú zi', '🧔'],
  ['裤子', 'kù zi', '👖'],
  ['鼻子', 'bí zi', '👃'],
  ['猪', 'zhū', '🐷'],
  ['书', 'shū', '📖'],
  ['树', 'shù', '🌳'],
  ['十', 'shí', '🔟'],
  ['纸', 'zhǐ', '📄'],
  ['茶', 'chá', '🍵'],
  ['蛇', 'shé', '🐍'],
  ['蜘蛛', 'zhī zhū', '🕷️'],
  ['狮子', 'shī zi', '🦁'],
  ['火车', 'huǒ chē', '🚂'],
  ['尺子', 'chǐ zi', '📏'],
  ['汽车', 'qì chē', '🚗'],
  ['出租车', 'chū zū chē', '🚕'],
  ['日历', 'rì lì', '📅'],
  ['鱼', 'yú', '🐟'],
  ['雨', 'yǔ', '🌧️'],
  ['鸭子', 'yā zi', '🦆'],
  ['衣服', 'yī fu', '👕'],
  ['五', 'wǔ', '5️⃣'],
  ['一', 'yī', '1️⃣'],
  ['牙', 'yá', '🦷'],
  ['蚂蚁', 'mǎ yǐ', '🐜'],
  ['玉米', 'yù mǐ', '🌽'],
  ['礼物', 'lǐ wù', '🎁'],
  // st12
  ['飞机', 'fēi jī', '✈️'],
  ['水', 'shuǐ', '💧'],
  ['海', 'hǎi', '🌊'],
  ['杯子', 'bēi zi', '🥤'],
  ['乌龟', 'wū guī', '🐢'],
  ['奶奶', 'nǎi nai', '👵'],
  ['嘴巴', 'zuǐ ba', '👄'],
  ['玫瑰', 'méi gui', '🌹'],
  ['白菜', 'bái cài', '🥬'],
  ['腿', 'tuǐ', '🦵'],
  // st13
  ['猫', 'māo', '🐱'],
  ['狗', 'gǒu', '🐶'],
  ['牛', 'niú', '🐮'],
  ['桃', 'táo', '🍑'],
  ['手', 'shǒu', '✋'],
  ['猴子', 'hóu zi', '🐵'],
  ['老虎', 'lǎo hǔ', '🐯'],
  ['草', 'cǎo', '🌿'],
  ['鸟', 'niǎo', '🐦'],
  ['气球', 'qì qiú', '🎈'],
  ['帽子', 'mào zi', '🧢'],
  ['报纸', 'bào zhǐ', '📰'],
  ['钥匙', 'yào shi', '🔑'],
  ['足球', 'zú qiú', '⚽'],
  ['跑', 'pǎo', '🏃'],
  ['笑', 'xiào', '😄'],
  ['六', 'liù', '6️⃣'],
  ['九', 'jiǔ', '9️⃣'],
  ['葡萄', 'pú tao', '🍇'],
  ['草莓', 'cǎo méi', '🍓'],
  ['辣椒', 'là jiāo', '🌶️'],
  ['土豆', 'tǔ dòu', '🥔'],
  ['牛奶', 'niú nǎi', '🥛'],
  ['地球', 'dì qiú', '🌍'],
  ['救护车', 'jiù hù chē', '🚑'],
  ['书包', 'shū bāo', '🎒'],
  ['老鼠', 'lǎo shǔ', '🐭'],
  // st14
  ['鞋', 'xié', '👟'],
  ['蝴蝶', 'hú dié', '🦋'],
  ['叶子', 'yè zi', '🍃'],
  ['雪', 'xuě', '❄️'],
  ['耳朵', 'ěr duo', '👂'],
  ['二', 'èr', '2️⃣'],
  ['爷爷', 'yé ye', '👴'],
  ['茄子', 'qié zi', '🍆'],
  ['写字', 'xiě zì', '✍️'],
  ['学校', 'xué xiào', '🏫'],
  ['地铁', 'dì tiě', '🚇'],
  // st15
  ['山', 'shān', '⛰️'],
  ['伞', 'sǎn', '☂️'],
  ['门', 'mén', '🚪'],
  ['云', 'yún', '☁️'],
  ['裙子', 'qún zi', '👗'],
  ['面包', 'miàn bāo', '🍞'],
  ['蛋糕', 'dàn gāo', '🍰'],
  ['鸡蛋', 'jī dàn', '🥚'],
  ['电话', 'diàn huà', '☎️'],
  ['电脑', 'diàn nǎo', '💻'],
  ['电视', 'diàn shì', '📺'],
  ['船', 'chuán', '⛵'],
  ['剪刀', 'jiǎn dāo', '✂️'],
  ['斑马', 'bān mǎ', '🦓'],
  ['海豚', 'hǎi tún', '🐬'],
  ['蚊子', 'wén zi', '🦟'],
  ['雪人', 'xuě rén', '⛄'],
  ['三', 'sān', '3️⃣'],
  ['闪电', 'shǎn diàn', '⚡'],
  ['火山', 'huǒ shān', '🌋'],
  ['篮球', 'lán qiú', '🏀'],
  ['火箭', 'huǒ jiàn', '🚀'],
  ['面条', 'miàn tiáo', '🍜'],
  // st16
  ['羊', 'yáng', '🐑'],
  ['太阳', 'tài yáng', '☀️'],
  ['星星', 'xīng xing', '⭐'],
  ['灯', 'dēng', '💡'],
  ['龙', 'lóng', '🐉'],
  ['熊猫', 'xióng māo', '🐼'],
  ['苹果', 'píng guǒ', '🍎'],
  ['香蕉', 'xiāng jiāo', '🍌'],
  ['樱桃', 'yīng táo', '🍒'],
  ['柠檬', 'níng méng', '🍋'],
  ['青蛙', 'qīng wā', '🐸'],
  ['蜜蜂', 'mì fēng', '🐝'],
  ['彩虹', 'cǎi hóng', '🌈'],
  ['床', 'chuáng', '🛏️'],
  ['钢琴', 'gāng qín', '🎹'],
  ['钟', 'zhōng', '⏰'],
  ['月亮', 'yuè liang', '🌙'],
  ['眼睛', 'yǎn jing', '👀'],
  ['眼镜', 'yǎn jìng', '👓'],
  ['恐龙', 'kǒng lóng', '🦖'],
  ['螃蟹', 'páng xiè', '🦀'],
  ['章鱼', 'zhāng yú', '🐙'],
  ['鲸鱼', 'jīng yú', '🐳'],
  ['公鸡', 'gōng jī', '🐓'],
  ['大象', 'dà xiàng', '🐘'],
  ['长颈鹿', 'cháng jǐng lù', '🦒'],
  ['西红柿', 'xī hóng shì', '🍅'],
  ['花生', 'huā shēng', '🥜'],
  ['糖', 'táng', '🍬'],
  ['小笼包', 'xiǎo lóng bāo', '🥟'],
  ['冰淇淋', 'bīng qí lín', '🍦'],
  ['上海', 'shàng hǎi', '🏙️'],
  ['东方明珠', 'dōng fāng míng zhū', '🗼'],
  ['自行车', 'zì xíng chē', '🚲'],
  ['公交车', 'gōng jiāo chē', '🚌'],
  ['消防车', 'xiāo fáng chē', '🚒'],
  ['警车', 'jǐng chē', '🚓'],
  ['游泳', 'yóu yǒng', '🏊'],
  ['唱歌', 'chàng gē', '🎤'],
  ['睡觉', 'shuì jiào', '😴'],
]

export const VOCAB: Word[] = RAW.map(([hanzi, py, emoji]) => {
  const syllables = phraseToIds(py)
  return { id: syllables.join('_'), hanzi, py, emoji, syllables }
})

export const WORD_MAP: Record<string, Word> = Object.fromEntries(VOCAB.map((w) => [w.id, w]))

export interface Sentence {
  id: string
  hanzi: string
  py: string
  /** Emoji scenes; the first one matches the sentence. */
  scenes: [string, string, string]
}

const SENT: [string, string, [string, string, string]][] = [
  ['小猫吃鱼。', 'xiǎo māo chī yú.', ['🐱🐟', '🐶🦴', '🐰🥕']],
  ['小鸡吃米。', 'xiǎo jī chī mǐ.', ['🐤🍚', '🐱🐟', '🐵🍌']],
  ['兔子爱吃萝卜。', 'tù zi ài chī luó bo.', ['🐰🥕', '🐼🎋', '🐶🦴']],
  ['熊猫吃竹子。', 'xióng māo chī zhú zi.', ['🐼🎋', '🐰🥕', '🐱🐟']],
  ['猴子爱吃香蕉。', 'hóu zi ài chī xiāng jiāo.', ['🐵🍌', '🐼🎋', '🐤🍚']],
  ['小狗跑得快。', 'xiǎo gǒu pǎo de kuài.', ['🐶💨', '🐢🐌', '🐱😴']],
  ['小鸟在树上唱歌。', 'xiǎo niǎo zài shù shang chàng gē.', ['🐦🌳🎵', '🐟🌊', '🐱🏠']],
  ['小鱼在水里游。', 'xiǎo yú zài shuǐ li yóu.', ['🐟🌊', '🐦🌳', '🐶🏠']],
  ['天上有白云。', 'tiān shang yǒu bái yún.', ['☁️☁️', '🌧️☂️', '🌈']],
  ['下雨了，我打伞。', 'xià yǔ le, wǒ dǎ sǎn.', ['🌧️☂️', '☀️😎', '❄️⛄']],
  ['冬天到了，我堆雪人。', 'dōng tiān dào le, wǒ duī xuě rén.', ['❄️⛄', '🌸🦋', '☀️🏊']],
  ['太阳出来了。', 'tài yáng chū lái le.', ['☀️', '🌙⭐', '🌧️']],
  ['月亮弯弯。', 'yuè liang wān wān.', ['🌙', '☀️', '🌈']],
  ['花开了。', 'huā kāi le.', ['🌸🌼', '🍂🍁', '❄️⛄']],
  ['我坐地铁去外滩。', 'wǒ zuò dì tiě qù wài tān.', ['🚇', '🚲', '✈️']],
  ['我爱吃小笼包。', 'wǒ ài chī xiǎo lóng bāo.', ['🥟', '🍦', '🍎']],
  ['东方明珠真高。', 'dōng fāng míng zhū zhēn gāo.', ['🗼', '🏠', '🎠']],
  ['哥哥踢足球。', 'gē ge tī zú qiú.', ['⚽', '🏀', '🎹']],
  ['姐姐弹钢琴。', 'jiě jie tán gāng qín.', ['🎹', '🎸', '🥁']],
  ['妹妹在画画。', 'mèi mei zài huà huà.', ['🎨', '✍️', '🎤']],
  ['我们去动物园。', 'wǒ men qù dòng wù yuán.', ['🦁🐘', '🏫📚', '🌊🐬']],
  ['我爱读书。', 'wǒ ài dú shū.', ['📖', '⚽', '📺']],
  ['爸爸开车。', 'bà ba kāi chē.', ['👨🚗', '👨🚲', '👨⛵']],
  ['妈妈买苹果。', 'mā ma mǎi píng guǒ.', ['👩🍎', '👩🍌', '👩🍉']],
  ['飞机飞上天。', 'fēi jī fēi shàng tiān.', ['✈️☁️', '🚂', '⛵🌊']],
  ['我有一个气球。', 'wǒ yǒu yí gè qì qiú.', ['🎈', '⚽', '🎁']],
  ['青蛙在荷叶上。', 'qīng wā zài hé yè shang.', ['🐸🍃', '🐢🌊', '🦆🌊']],
  ['我和爷爷去公园。', 'wǒ hé yé ye qù gōng yuán.', ['👴🌳', '👵🏫', '👨🚗']],
]

export const SENTENCES: Sentence[] = SENT.map(([hanzi, py, scenes], i) => ({
  id: `s${i + 1}`,
  hanzi,
  py,
  scenes,
}))

/** Tokens of a sentence: syllables with their punctuation for display. */
export function sentenceTokens(py: string): { text: string; id: string; punct: string }[] {
  return py
    .split(/\s+/)
    .filter(Boolean)
    .map((tok) => {
      const m = /^(.*?)([，。！？,.!?]*)$/.exec(tok)!
      const text = m[1]
      return { text, id: phraseToIds(text)[0], punct: m[2].replace(',', '，').replace('.', '。') }
    })
}
