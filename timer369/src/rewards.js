// 369シリーズらしい小さなごほうび(文字と色だけ。絵は使わない)。
// 「3・6・9」にちなんだ節目で、ことばと色の札がもらえる。言葉は src/i18n.js の reward_* にある。
import { totals, longestStreak, todayDone } from "./stats.js";

export const REWARD_COLORS = Object.freeze({ 3: "#7FA7C9", 6: "#8DBF9A", 9: "#D9B45A", 36: "#B39DDB", 69: "#E59A8C", 369: "#F2D16B" });

// 種類ごとの節目
export const MILESTONES = Object.freeze({
  day: [3, 6, 9],                 // 1日に終えた回数
  streak: [3, 6, 9, 36, 69, 369], // 連続日数
  total: [9, 36, 69, 369],        // これまでに終えた回数
});

export const rewardId = (kind, n) => `${kind}_${n}`;
export const colorOf = (n) => REWARD_COLORS[n] || REWARD_COLORS[9];

// これまでに手に入れた札(一度手に入れたら消えない:最高記録で判断する)
export function unlocked(sessions) {
  const t = totals(sessions), ls = longestStreak(sessions);
  const out = [];
  for (const n of MILESTONES.day) if (t.bestDay >= n) out.push(rewardId("day", n));
  for (const n of MILESTONES.streak) if (ls >= n) out.push(rewardId("streak", n));
  for (const n of MILESTONES.total) if (t.done >= n) out.push(rewardId("total", n));
  return out;
}

// 新しく手に入れた札(前と後の記録を比べる)
export function newlyUnlocked(before, after) {
  const a = new Set(unlocked(before));
  return unlocked(after).filter((x) => !a.has(x));
}

// 今日の回数に合わせた、タイマー画面の小さなひとこと(3・6・9・ゴールの時だけ)
export function todayCheer(sessions, now, goal) {
  const n = todayDone(sessions, now);
  if (n >= goal) return { key: "cheerGoal", n, color: colorOf(9) };
  if (n === 6 || n === 3) return { key: "cheer" + n, n, color: colorOf(n) };
  return null;
}

export const allRewards = () => Object.entries(MILESTONES).flatMap(([kind, ns]) => ns.map((n) => ({ id: rewardId(kind, n), kind, n, color: colorOf(n) })));
