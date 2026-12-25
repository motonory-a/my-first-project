// 無料と「369 プロ」(買い切り)の分かれ目。画面(App.js)とテストの両方がここを使う。
// own は { pro: 369 プロを持っているか }
import { DEFAULT_RHYTHM, clampRhythm } from "./timer.js";

// 買い切りの商品(RevenueCat の形。鍵はまだ入れない)
export const PRODUCT = Object.freeze({ id: "jp.co.ryuride.timer369.pro", priceJa: "480円", priceUs: "$3.99" });
export const ENTITLEMENT = "pro";

export const isPro = (own) => !!(own && own.pro);

// リズム:無料は 3・6・9 のリズムだけ。プロは保存した設定(範囲内に直したもの)
export const effectiveRhythm = (own, saved) => (isPro(own) ? clampRhythm(saved || DEFAULT_RHYTHM) : { ...DEFAULT_RHYTHM });
export const canCustomizeRhythm = (own) => isPro(own);

// 記録の書き出し:プロだけ
export const canExport = (own) => isPro(own);

// テーマ色(暗い画面を基本に、明るい画面も用意)。free: true のものは無料で使える
export const THEMES = Object.freeze([
  { id: "night", free: true, accent: "#8FA8D8", dark: { bg: "#0E1220", card: "#171C2E", text: "#E6E9F2", sub: "#8D94AB", line: "#262C42" }, light: { bg: "#F4F5F9", card: "#FFFFFF", text: "#1B2035", sub: "#5E6680", line: "#E0E3EC" } },
  { id: "ink", free: false, accent: "#B8B8B8", dark: { bg: "#0B0B0C", card: "#161618", text: "#EDEDED", sub: "#8E8E93", line: "#26262A" }, light: { bg: "#F5F5F4", card: "#FFFFFF", text: "#1C1C1E", sub: "#6B6B70", line: "#E2E2E0" } },
  { id: "matcha", free: false, accent: "#8DBF9A", dark: { bg: "#0D1411", card: "#16201B", text: "#E5EEE8", sub: "#8BA195", line: "#24322A" }, light: { bg: "#F3F7F4", card: "#FFFFFF", text: "#1A2A20", sub: "#5C7064", line: "#DCE7E0" } },
  { id: "sakura", free: false, accent: "#E3A6B4", dark: { bg: "#160F12", card: "#21171B", text: "#F2E7EA", sub: "#A88F97", line: "#33242A" }, light: { bg: "#FBF5F6", card: "#FFFFFF", text: "#2E1D22", sub: "#7A6268", line: "#EFDFE3" } },
  { id: "gold", free: false, accent: "#D9B45A", dark: { bg: "#12100B", card: "#1D1A12", text: "#F1EBDD", sub: "#A39A84", line: "#2F2A1E" }, light: { bg: "#FAF7EF", card: "#FFFFFF", text: "#2A2414", sub: "#736A54", line: "#ECE4D0" } },
]);

export const canUseTheme = (own, id) => {
  const th = THEMES.find((x) => x.id === id);
  return !!th && (th.free || isPro(own));
};

// 「記録を全部消す」の赤(どのテーマでも同じ)。明るい地では、読めるように濃くする
export const DANGER = Object.freeze({ dark: "#D98080", light: "#A84343" });

// 実際に使うテーマ:使えないもの(プロでない・存在しない)は「夜の藍」に戻す
export function effectiveTheme(own, id, mode) {
  const th = canUseTheme(own, id) ? THEMES.find((x) => x.id === id) : THEMES[0];
  const pal = mode === "light" ? th.light : th.dark;
  return { id: th.id, accent: th.accent, mode: mode === "light" ? "light" : "dark", ...pal, danger: mode === "light" ? DANGER.light : DANGER.dark };
}

// 画面の明るさ:"auto" ならスマホの設定に合わせる。分からないときは暗い画面(受験生の夜の勉強向け)
export const resolveMode = (pref, system) => (pref === "light" || pref === "dark" ? pref : system === "light" ? "light" : "dark");
