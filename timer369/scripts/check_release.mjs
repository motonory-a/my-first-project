// 本番の組み立ての前の点検。EAS の組み立てが始まる前に自動で動く(package.json の eas-build-pre-install)。
// 本番(EAS_BUILD_PROFILE=production)のときだけ、仮の絵・空の鍵・番号なしなら止める。試し(preview)のときは注意を出すだけ。
// 手で試す: EAS_BUILD_PROFILE=production node scripts/check_release.mjs (鍵の中身は表示しない)
import fs from "fs";
import path from "path";
import zlib from "zlib";
import { fileURLToPath } from "url";

const APP = process.env.TIMER369_APP_ROOT ? path.resolve(process.env.TIMER369_APP_ROOT) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(APP, f), "utf8");
const app = JSON.parse(read("app.json")).expo, pur = read("src/purchases.js");
const prod = process.env.EAS_BUILD_PROFILE === "production";
const only = process.env.EAS_BUILD_PLATFORM; // "ios"・"android"。空なら両方を見る
const need = (os) => !only || only === os;
const problems = [];

// PNG が1色だけか(仮の単色)。行の絞り込み(filter)が 0 以外の行があれば、描いた絵とみなす
function singleColor(file) {
  const b = fs.readFileSync(file); let q = 8, w = 0, h = 0, type = 0; const idat = [];
  while (q < b.length) { const len = b.readUInt32BE(q), t = b.toString("ascii", q + 4, q + 8), d = b.subarray(q + 8, q + 8 + len); if (t === "IHDR") { w = d.readUInt32BE(0); h = d.readUInt32BE(4); type = d[9]; } if (t === "IDAT") idat.push(d); q += 12 + len; }
  if (type !== 2 && type !== 6) return false;
  const raw = zlib.inflateSync(Buffer.concat(idat)), n = type === 6 ? 4 : 3, stride = w * n + 1, first = raw.readUIntBE(1, 3);
  for (let y = 0; y < h; y++) { if (raw[y * stride] !== 0) return false; for (let x = 0; x < w; x++) if (raw.readUIntBE(y * stride + 1 + x * n, 3) !== first) return false; }
  return true;
}
function art(label, file, { solid = false } = {}) {
  const p = file && path.join(APP, file);
  if (!p || !fs.existsSync(p)) problems.push(`${label}のファイルがない(${file || "app.json に書いていない"})`);
  else if (/placeholder/.test(path.basename(p))) problems.push(`${label}が仮の絵のまま(${file})`);
  else if (solid) { let one = true; try { one = singleColor(p); } catch { problems.push(`${label}を PNG として読めない(${file})`); return; } if (one) problems.push(`${label}が仮の単色のまま(${file})`); }
}
const plug = (n) => (app.plugins || []).map((x) => (Array.isArray(x) ? x : [x, {}])).find(([x]) => x === n)?.[1] || {};

art("アイコン", app.icon, { solid: true });
art("起動画面の絵", plug("expo-splash-screen").image, { solid: true });
if (need("ios") && app.ios?.icon !== app.icon) art("iPhone のアイコン", app.ios?.icon, { solid: true });
if (need("android")) {
  art("Android のアイコンの前景", app.android?.adaptiveIcon?.foregroundImage);
  art("Android のアイコンの単色版", app.android?.adaptiveIcon?.monochromeImage);
  art("お知らせのアイコン", plug("expo-notifications").icon);
}
const mode = pur.match(/^export const OFFER_MODE = "(free|oneTime)";[ \t]*$/m)?.[1];
if (!mode) problems.push("販売方式が未確定です。代表の決定後に無料または買い切りを選択してください");
for (const [os, prefix, label] of [["ios", "appl", "iPhone"], ["android", "goog", "Android"]]) {
  if (!need(os) || mode === "free") continue;
  const key = (pur.match(new RegExp(`RC_KEYS = \\{[^}]*\\b${os}: "([^"]*)"`)) || [])[1] ?? "";
  if (!new RegExp(`^${prefix}_[A-Za-z0-9]+$`).test(key)) problems.push(`${label} の購入の公開キー(${prefix}_…)が src/purchases.js の RC_KEYS.${os} に${key ? "正しい形で" : ""}入っていない`);
}
if (!app.extra?.eas?.projectId) problems.push("app.json に EAS のプロジェクト番号(extra.eas.projectId)がない");

if (!problems.length) { console.log("OK  本番を組み立てる準備ができています"); process.exit(0); }
for (const x of problems) console.log((prod ? "NG  " : "注意 ") + x);
if (prod) { console.log("\n本番の組み立てを止めました(仮の物のままストアに出さないため)"); process.exit(1); }
console.log("\n(本番の組み立てではないので続けます)");
