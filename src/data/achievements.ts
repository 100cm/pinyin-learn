import { FOODS } from './shop'
import { petLevel } from './pets'
import { STATIONS } from './stations'
import { ALL_GAME_IDS } from './games'
import { DRILLS } from '../lib/questions'
import { cardStats, isPassed, passedCount, totalStars } from '../store/selectors'
import type { Profile } from '../store/types'
import { INTRO_IDS } from './intro'

export type AchievementGroup = 'learn' | 'practice' | 'drill' | 'habit' | 'collect' | 'pet'

export interface Achievement {
  id: string
  group: AchievementGroup
  emoji: string
  title: string
  desc: string
  coins: number
  /** Item granted on unlock. */
  reward?: string
  /** [current, target] */
  goal: (p: Profile) => [number, number]
}

export const GROUP_NAMES: Record<AchievementGroup, string> = {
  learn: '拼音之路',
  practice: '勤学苦练',
  drill: '上海小朋友特训',
  habit: '天天坚持',
  collect: '卡片收藏',
  pet: '宠物伙伴',
}

const passed = (n: number) => (p: Profile): [number, number] => [isPassed(p, n) ? 1 : 0, 1]
const count = (f: (p: Profile) => number, target: number) => (p: Profile): [number, number] => [Math.min(f(p), target), target]
const threeStars = (p: Profile) => STATIONS.filter((s) => (p.stations[s.n]?.quiz ?? 0) >= 3).length
const drillPerfect = (id: string) => (p: Profile): [number, number] => [(p.stats.drills[id] ?? 0) >= 100 ? 1 : 0, 1]
const level = (p: Profile) => petLevel(p.pet.xp).level

export const ACHIEVEMENTS: Achievement[] = [
  // 拼音之路
  { id: 'intro', group: 'learn', emoji: '🐣', title: '拼音启蒙', desc: '学完「认识拼音」', coins: 20, goal: (p) => [p.intro.filter((x) => (INTRO_IDS as readonly string[]).includes(x)).length, INTRO_IDS.length] },
  { id: 'first-station', group: 'learn', emoji: '🚇', title: '出发啦', desc: '通过第 1 站', coins: 10, goal: passed(1) },
  { id: 'singles', group: 'learn', emoji: '🔤', title: '单韵母宝宝', desc: '学会 6 个单韵母', coins: 20, goal: passed(2) },
  { id: 'stations-5', group: 'learn', emoji: '🎫', title: '小乘客', desc: '通过 5 个站', coins: 30, goal: count(passedCount, 5) },
  { id: 'initials', group: 'learn', emoji: '🌟', title: '声母全明星', desc: '通过声母大复习（第 11 站）', coins: 50, goal: passed(11) },
  { id: 'finals', group: 'learn', emoji: '💫', title: '韵母全明星', desc: '通过韵母大复习（第 17 站）', coins: 50, goal: passed(17) },
  { id: 'graduate', group: 'learn', emoji: '🎓', title: '拼音小博士', desc: '通过终点考试', coins: 100, reward: 'hat-doctor', goal: passed(18) },
  { id: 'three-stars-5', group: 'learn', emoji: '⭐', title: '闯关高手', desc: '5 个站闯关拿到 3 颗星', coins: 30, goal: count(threeStars, 5) },
  { id: 'all-gold', group: 'learn', emoji: '🏅', title: '满分王', desc: '所有站闯关都拿到 3 颗星', coins: 100, reward: 'neck-medal', goal: count(threeStars, STATIONS.length) },
  { id: 'stars-100', group: 'learn', emoji: '🌠', title: '摘星星', desc: '一共拿到 100 颗星', coins: 50, goal: count(totalStars, 100) },

  // 勤学苦练
  { id: 'correct-50', group: 'practice', emoji: '✅', title: '小试牛刀', desc: '答对 50 题', coins: 10, goal: count((p) => p.stats.correct, 50) },
  { id: 'correct-300', group: 'practice', emoji: '💪', title: '越来越棒', desc: '答对 300 题', coins: 30, goal: count((p) => p.stats.correct, 300) },
  { id: 'correct-1000', group: 'practice', emoji: '🦸', title: '拼音小英雄', desc: '答对 1000 题', coins: 80, goal: count((p) => p.stats.correct, 1000) },
  { id: 'combo-10', group: 'practice', emoji: '🔥', title: '连对 10 题', desc: '一口气答对 10 题', coins: 20, goal: count((p) => p.stats.bestCombo, 10) },
  { id: 'combo-25', group: 'practice', emoji: '⚡', title: '连对 25 题', desc: '一口气答对 25 题', coins: 50, goal: count((p) => p.stats.bestCombo, 25) },
  { id: 'perfect', group: 'practice', emoji: '💯', title: '全对啦', desc: '一局游戏全部第一次就答对', coins: 15, goal: count((p) => p.stats.perfectGames, 1) },
  { id: 'perfect-10', group: 'practice', emoji: '🎯', title: '神射手', desc: '10 局游戏全部答对', coins: 40, goal: count((p) => p.stats.perfectGames, 10) },
  { id: 'all-games', group: 'practice', emoji: '🎮', title: '游戏达人', desc: `${ALL_GAME_IDS.length} 种游戏都玩过`, coins: 50, goal: count((p) => p.stats.gameKinds.length, ALL_GAME_IDS.length) },
  { id: 'trace-20', group: 'practice', emoji: '✏️', title: '小书法家', desc: '描红 20 个字母', coins: 20, goal: count((p) => p.stats.traced, 20) },
  { id: 'record-10', group: 'practice', emoji: '🎤', title: '小播音员', desc: '跟读录音 10 次', coins: 20, goal: count((p) => p.stats.recordings, 10) },

  // 上海小朋友特训
  { id: 'drill-first', group: 'drill', emoji: '🏕️', title: '特训营新兵', desc: '完成 1 次特训', coins: 10, goal: count((p) => Object.keys(p.stats.drills).length, 1) },
  { id: 'drill-flat', group: 'drill', emoji: '👅', title: '平翘舌小能手', desc: '平翘舌特训全部答对', coins: 40, goal: drillPerfect('flat-curled') },
  { id: 'drill-nasal', group: 'drill', emoji: '👃', title: '前后鼻小能手', desc: '前后鼻韵特训全部答对', coins: 40, goal: drillPerfect('front-back') },
  { id: 'drill-nl', group: 'drill', emoji: '🐮', title: 'n、l 分得清', desc: 'n 和 l 特训全部答对', coins: 40, goal: drillPerfect('n-l') },
  { id: 'drill-all', group: 'drill', emoji: '🏆', title: '特训毕业', desc: '每种特训都完成过', coins: 50, goal: count((p) => Object.keys(p.stats.drills).length, DRILLS.length) },

  // 天天坚持
  { id: 'review-1', group: 'habit', emoji: '🔁', title: '温故知新', desc: '完成 1 次每日复习', coins: 10, goal: count((p) => p.stats.reviews, 1) },
  { id: 'review-20', group: 'habit', emoji: '🧠', title: '记忆大师', desc: '完成 20 次每日复习', coins: 50, goal: count((p) => p.stats.reviews, 20) },
  { id: 'streak-3', group: 'habit', emoji: '📅', title: '连续 3 天', desc: '连续 3 天学拼音', coins: 15, goal: count((p) => p.streak.best, 3) },
  { id: 'streak-7', group: 'habit', emoji: '🗓️', title: '连续 7 天', desc: '连续 7 天学拼音', coins: 40, goal: count((p) => p.streak.best, 7) },
  { id: 'streak-21', group: 'habit', emoji: '🌈', title: '好习惯养成', desc: '连续 21 天学拼音', coins: 100, goal: count((p) => p.streak.best, 21) },
  { id: 'days-30', group: 'habit', emoji: '🌳', title: '积少成多', desc: '一共学习 30 天', coins: 80, goal: count((p) => p.stats.daysActive, 30) },
  { id: 'quests-10', group: 'habit', emoji: '🎁', title: '任务小达人', desc: '打开 10 个每日宝箱', coins: 40, goal: count((p) => p.stats.chests, 10) },

  // 卡片收藏
  { id: 'cards-20', group: 'collect', emoji: '🃏', title: '集卡新手', desc: '收集 20 张卡片', coins: 15, goal: count((p) => cardStats(p).collected, 20) },
  { id: 'cards-100', group: 'collect', emoji: '📒', title: '集卡高手', desc: '收集 100 张卡片', coins: 50, goal: count((p) => cardStats(p).collected, 100) },
  { id: 'gold-initials', group: 'collect', emoji: '🥇', title: '声母金卡', desc: '23 个声母都变成金卡', coins: 60, goal: count((p) => cardStats(p).goldInitials, 23) },
  { id: 'gold-50', group: 'collect', emoji: '👑', title: '金卡大王', desc: '收集 50 张金卡', coins: 80, goal: count((p) => cardStats(p).gold, 50) },

  // 宠物伙伴
  { id: 'hatch', group: 'pet', emoji: '🐣', title: '破壳啦', desc: '宠物蛋孵化了', coins: 10, goal: count(level, 1) },
  { id: 'pet-5', group: 'pet', emoji: '🌱', title: '一起长大', desc: '宠物升到 5 级', coins: 20, goal: count(level, 5) },
  { id: 'pet-10', group: 'pet', emoji: '🌿', title: '好伙伴', desc: '宠物升到 10 级', coins: 40, goal: count(level, 10) },
  { id: 'pet-15', group: 'pet', emoji: '✨', title: '传说伙伴', desc: '宠物升到 15 级', coins: 80, goal: count(level, 15) },
  { id: 'feed-20', group: 'pet', emoji: '🍽️', title: '小厨师', desc: '喂宠物 20 次', coins: 20, goal: count((p) => p.stats.feeds, 20) },
  { id: 'foodie', group: 'pet', emoji: '🥟', title: '上海美食家', desc: '尝遍所有上海小吃', coins: 40, goal: count((p) => FOODS.filter((f) => p.pet.fed[f.id]).length, FOODS.length) },
  { id: 'dress', group: 'pet', emoji: '👗', title: '时尚达人', desc: '给宠物打扮一次', coins: 10, goal: count((p) => p.stats.dressed, 1) },
  { id: 'shopper', group: 'pet', emoji: '🛍️', title: '购物小达人', desc: '在商店买 10 件东西', coins: 20, goal: count((p) => p.stats.purchases, 10) },
  { id: 'room-5', group: 'pet', emoji: '🏡', title: '温馨小家', desc: '家里摆上 5 件家具', coins: 30, goal: count((p) => p.room.deco.length, 5) },
]

export const ACHIEVEMENT_MAP: Record<string, Achievement> = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]))
