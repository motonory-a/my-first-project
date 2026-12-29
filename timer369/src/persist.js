// 保存の形(このスマホの中だけ。AsyncStorage に1つの鍵でまとめて置く)。
// 読み込むときに壊れた値を直す。画面の部品を使わないので、テストから直接確かめられる。
import { sanitizeState } from "./timer.js";
import { sanitizeSessions } from "./stats.js";
import { clampRhythm, DEFAULT_RHYTHM } from "./timer.js";
import { THEMES } from "./access.js";

export const STORAGE_KEY = "timer369:v1";

export const DEFAULT_SETTINGS = Object.freeze({ lang: "auto", mode: "dark", themeId: "night", notif: true, askedNotif: false, proCache: false, rhythm: DEFAULT_RHYTHM });

export function sanitizeSettings(x) {
  const s = x && typeof x === "object" ? x : {};
  return {
    lang: ["auto", "ja", "en"].includes(s.lang) ? s.lang : DEFAULT_SETTINGS.lang,
    mode: ["auto", "dark", "light"].includes(s.mode) ? s.mode : DEFAULT_SETTINGS.mode,
    themeId: THEMES.some((t) => t.id === s.themeId) ? s.themeId : DEFAULT_SETTINGS.themeId,
    notif: typeof s.notif === "boolean" ? s.notif : DEFAULT_SETTINGS.notif,
    askedNotif: s.askedNotif === true,
    // 前回確かめた「369 プロ」の状態。起動直後、RevenueCat の返事が来るまでの間だけ使う(リズムが一瞬もとに戻らないように)
    proCache: s.proCache === true,
    rhythm: clampRhythm(s.rhythm || DEFAULT_RHYTHM),
  };
}

export function parseSaved(text) {
  let o = null;
  try { o = typeof text === "string" ? JSON.parse(text) : null; } catch { o = null; }
  return { timer: sanitizeState(o?.timer), sessions: sanitizeSessions(o?.sessions), settings: sanitizeSettings(o?.settings) };
}

// rev は、時計だけの保存と本体が合っているかを見る印(src/store.js)
export const serialize = ({ timer, sessions, settings }, rev) => JSON.stringify({ v: 1, rev, timer, sessions, settings });
