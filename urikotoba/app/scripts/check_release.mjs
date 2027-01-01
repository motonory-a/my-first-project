// 本番ビルドの前の点検。EAS のビルドが始まる前に自動で動く(package.json の eas-build-pre-install)。
// 本番(EAS_BUILD_PROFILE=production)のときだけ、仮の値のままなら止める。試し(preview)のときは注意を出すだけ。
// 手で試す: EAS_BUILD_PROFILE=production node scripts/check_release.mjs
import fs from "fs";
import path from "path";
import zlib from "zlib";
import { fileURLToPath } from "url";

const APP = process.env.UK_APP_ROOT ? path.resolve(process.env.UK_APP_ROOT) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(APP, f), "utf8");
const cfg = read("src/config.js"), pur = read("src/purchases.js"), app = JSON.parse(read("app.json")).expo;
const prod = process.env.EAS_BUILD_PROFILE === "production";

// アイコンが仮の単色のままか(PNG の色が1色だけなら仮)
function singleColor(file) {
  try {
    const b = fs.readFileSync(file); let q = 8, w = 0, h = 0, type = 0; const idat = [];
    while (q < b.length) { const len = b.readUInt32BE(q), t = b.toString("ascii", q + 4, q + 8), d = b.subarray(q + 8, q + 8 + len); if (t === "IHDR") { w = d.readUInt32BE(0); h = d.readUInt32BE(4); type = d[9]; } if (t === "IDAT") idat.push(d); q += 12 + len; }
    const raw = zlib.inflateSync(Buffer.concat(idat)); const bpp = type === 6 ? 4 : 3, stride = w * bpp + 1;
    // 行ごとの絞り込み(filter)が 0 の行だけで足りるときの簡単な判定。0 以外が混ざっていれば仮ではない(描いた絵)とみなす
    let first = null;
    for (let y = 0; y < h; y++) {
      if (raw[y * stride] !== 0) return false;
      for (let x = 0; x < w; x++) { const o = y * stride + 1 + x * bpp; const c = raw.readUIntBE(o, 3); if (first === null) first = c; else if (c !== first) return false; }
    }
    return true;
  } catch { return false; }
}

const problems = [];
const url = (cfg.match(/^export const API_URL = "([^"\n]*)";$/m) || [])[1] ?? null;
if (url === null) problems.push("src/config.js に API_URL の行がない");
else if (!url) problems.push("中継サーバーの住所(API_URL)が空のまま → node scripts/set_api_url.mjs https://... で入れる");
else if (!/^https:\/\/[^/?#]+$/.test(url)) problems.push("API_URL の形がおかしい(https:// で始まり、最後に / を付けない)");
// EAS は EAS_BUILD_PLATFORM(ios / android)を渡す。分からないとき(手で試すとき)は両方を見る
const only = process.env.EAS_BUILD_PLATFORM || "";
const forIos = only !== "android", forAndroid = only !== "ios";
const rc = (os) => (pur.match(new RegExp(`RC_KEYS = \\{[^}]*\\b${os}: "([^"]*)"`)) || [])[1] ?? "";
if (forAndroid && !/^goog_[A-Za-z0-9]+$/.test(rc("android"))) problems.push("RevenueCat の公開キー(goog_…)が src/purchases.js の RC_KEYS.android に入っていない");
const fg = app.android?.adaptiveIcon?.foregroundImage;
if (forAndroid && (!fg || fg === app.icon || singleColor(path.join(APP, fg)))) problems.push("Android用のアイコンの前景(adaptiveIcon.foregroundImage)が仮のまま → dot(ChatGPT)に作ってもらう(まわりに余白、背景は透明)");
if (forIos && !/^appl_[A-Za-z0-9]+$/.test(rc("ios"))) problems.push("RevenueCat の公開キー(appl_…)が src/purchases.js の RC_KEYS.ios に入っていない");
if (!app?.extra?.eas?.projectId) problems.push("app.json に EAS のプロジェクト番号(extra.eas.projectId)がない → npx eas init");
for (const f of ["privacy.html", "terms.html", "tokushoho.html"]) {
  const lp = path.join(APP, "..", "legal", f);
  const t = fs.existsSync(lp) ? fs.readFileSync(lp, "utf8") : "";
  if (!t) problems.push(`legal/${f} がない`);
  else if (/下書き|【代表が記入】/.test(t)) problems.push(`legal/${f} が下書きのまま(「下書き」の表示や【代表が記入】が残っている)`);
}
if (singleColor(path.join(APP, app.icon || "assets/icon.png"))) problems.push("アイコンが仮の単色のまま → dot(ChatGPT)に作ってもらった本番のアイコンに差し替える");

if (!problems.length) { console.log("OK  本番ビルドの準備ができています"); process.exit(0); }
for (const x of problems) console.log((prod ? "NG  " : "注意 ") + x);
if (prod) { console.log("\n本番ビルドを止めました(仮の値のまま ストアに出さないため)"); process.exit(1); }
console.log("\n(試しのビルドなので続けます)");
