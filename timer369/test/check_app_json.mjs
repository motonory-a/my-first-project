// app.json に、アプリ名・bundleId・アイコンなどがきちんと入っているかを確かめる。 node test/check_app_json.mjs
// アイコンは仮の単色(本番の絵は dot が作る)。単色のままのときは「注意」を出す(不合格にはしない)。
import fs from "fs";
import zlib from "zlib";
const ROOT = new URL("../", import.meta.url);
const app = JSON.parse(fs.readFileSync(new URL("app.json", ROOT), "utf8")).expo;
const loc = (l) => JSON.parse(fs.readFileSync(new URL(app.locales[l], ROOT), "utf8"));
let ok = true;
const check = (n, c, extra = "") => { console.log((c ? "OK  " : "NG  ") + n + extra); ok &&= !!c; };

check("アプリ名が「みろく自習室」(代表の決定 2026-12-20)", app.name === "みろく自習室");
check("bundleIdentifier が jp.co.ryuride.timer369", app.ios?.bundleIdentifier === "jp.co.ryuride.timer369");
check("ホーム画面の表示名(日本語「みろく自習室」・英語「Miroku Study Room」)", app.ios?.infoPlist?.CFBundleDisplayName === "みろく自習室"
  && loc("ja").ios?.CFBundleDisplayName === "みろく自習室" && loc("en").ios?.CFBundleDisplayName === "Miroku Study Room");
check("Android のホーム画面の名前も日英に分かれる(locales の android.app_name)", loc("ja").android?.app_name === "みろく自習室" && loc("en").android?.app_name === "Miroku Study Room");
check("locales の一番上には ios・android だけを置く(ほかの物を置くと、両方のOSに混ざる)", ["ja", "en"].every((l) => Object.keys(loc(l)).sort().join() === "android,ios"));
check("日本語と英語の両方に対応と申告", JSON.stringify(app.ios?.infoPlist?.CFBundleLocalizations) === '["ja","en"]');
check("暗い画面・明るい画面の両方に対応(userInterfaceStyle: automatic)", app.userInterfaceStyle === "automatic");
check("暗号化の申告(ITSAppUsesNonExemptEncryption=false)がある", app.ios?.infoPlist?.ITSAppUsesNonExemptEncryption === false);
check("お知らせの部品(expo-notifications)を登録している", JSON.stringify(app.plugins || []).includes("expo-notifications"));
check("iPhone と Android の両方(iPad なし)・縦向き", [...(app.platforms || [])].sort().join() === "android,ios" && app.ios?.supportsTablet === false && app.orientation === "portrait");
check("バージョンが package.json・画面の表示とそろっている", app.version === JSON.parse(fs.readFileSync(new URL("package.json", ROOT), "utf8")).version && fs.readFileSync(new URL("App.js", ROOT), "utf8").includes(`const VERSION = "${app.version}"`));


// ---- Android ----
const an = app.android || {};
const exists = (f) => typeof f === "string" && fs.existsSync(new URL(f, ROOT));
check("Android の package が jp.co.ryuride.timer369", an.package === "jp.co.ryuride.timer369");
const BLOCK = ["SYSTEM_ALERT_WINDOW", "READ_EXTERNAL_STORAGE", "WRITE_EXTERNAL_STORAGE", "RECORD_AUDIO"].map((x) => "android.permission." + x);
check("Android:使わない許可(ほかのアプリの上に表示・ファイルの読み書き・録音)を外している", BLOCK.every((x) => an.blockedPermissions?.includes(x)));
check("Android:本人が許可する正確なアラームのみ", an.permissions?.includes("android.permission.SCHEDULE_EXACT_ALARM") && !an.permissions.some(x => x.endsWith("USE_EXACT_ALARM")));
check("Android:記録をクラウドの控えに入れない(「記録はスマホの中だけ」の約束。iPhone 側と同じ)", an.allowBackup === false);
const ad = an.adaptiveIcon || {};
check("Android:アイコンの前景・単色版・背景色がある", exists(ad.foregroundImage) && exists(ad.monochromeImage) && ad.backgroundColor === "#0E1220");
const plug = (n) => (app.plugins || []).map((x) => (Array.isArray(x) ? x : [x, {}])).find(([x]) => x === n)?.[1];
const nIcon = plug("expo-notifications")?.icon;
check("Android:お知らせのアイコンは専用の絵(アプリのアイコンのままだと白い四角になる)", exists(nIcon) && nIcon !== app.icon);
const sp = plug("expo-splash-screen");
check("起動画面は expo-splash-screen で決める(無いと Android は真っ白で始まる)", sp?.backgroundColor === "#0E1220" && exists(sp?.image) && !!JSON.parse(fs.readFileSync(new URL("package.json", ROOT), "utf8")).dependencies["expo-splash-screen"]);
const eas = JSON.parse(fs.readFileSync(new URL("eas.json", ROOT), "utf8"));
check("eas.json:Android の試し版は apk、本番は app-bundle、提出先は内部テスト", eas.build?.preview?.android?.buildType === "apk" && eas.build?.production?.android?.buildType === "app-bundle" && eas.submit?.production?.android?.track === "internal");

function png(path) {
  const b = fs.readFileSync(new URL(path, ROOT));
  if (b.readUInt32BE(0) !== 0x89504e47) return null;
  let p = 8, w, h, depth, type; const idat = [];
  while (p < b.length) {
    const len = b.readUInt32BE(p), t = b.toString("ascii", p + 4, p + 8), d = b.subarray(p + 8, p + 8 + len);
    if (t === "IHDR") { w = d.readUInt32BE(0); h = d.readUInt32BE(4); depth = d[8]; type = d[9]; }
    if (t === "IDAT") idat.push(d);
    p += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  // 行ごとの圧縮の工夫(filter)を戻してから色を読む
  const n = type === 6 ? 4 : 3, stride = w * n + 1;
  for (let y = 0; y < h; y++) {
    const f = raw[y * stride];
    for (let i = 0; i < w * n; i++) {
      const o = y * stride + 1 + i, l = i >= n ? raw[o - n] : 0, u = y ? raw[o - stride] : 0, ul = y && i >= n ? raw[o - stride - n] : 0;
      const q = l + u - ul, pa = Math.abs(q - l), pb = Math.abs(q - u), pc = Math.abs(q - ul);
      raw[o] += [0, l, u, (l + u) >> 1, pa <= pb && pa <= pc ? l : pb <= pc ? u : ul][f];
    }
    raw[y * stride] = 0;
  }
  return { w, h, depth, type, raw };
}
for (const [label, path] of [["アイコン(expo.icon)", app.icon], ["アイコン(ios.icon)", app.ios?.icon]]) {
  check(`${label} のファイルがある(${path})`, exists(path));
  if (!exists(path)) continue;
  const im = png(path);
  check(`${label} は PNG・1024×1024・透明なし(Apple の決まり)`, !!im && im.w === 1024 && im.h === 1024 && im.type === 2 && im.depth === 8);
  if (!im) continue;
  // 四隅が白いと、角を丸く切られたとき白が出る
  const px = (x, y) => { const o = y * (1024 * 3 + 1) + 1 + x * 3; return im.raw[o] + im.raw[o + 1] + im.raw[o + 2]; };
  // 正式な絵Aは左上が明るいミント色で、合計値だけでは白と区別できない。色ごとの差で確かめる(白は3色がそろう)。
  const rgb = (x, y) => { const o = y * (1024 * 3 + 1) + 1 + x * 3; return [im.raw[o], im.raw[o + 1], im.raw[o + 2]]; };
  check(`${label} の四隅が白くない`, [rgb(0, 0), rgb(1023, 0), rgb(0, 1023), rgb(1023, 1023)].every((c) => Math.max(...c) - Math.min(...c) > 20 || c[0] + c[1] + c[2] < 600));
  const first = im.raw.subarray(1, 4);
  let single = true;
  for (let y = 0; y < 1024 && single; y += 37) for (let x = 0; x < 1024; x += 41) { const o = y * (1024 * 3 + 1) + 1 + x * 3; if (im.raw[o] !== first[0] || im.raw[o + 1] !== first[1] || im.raw[o + 2] !== first[2]) { single = false; break; } }
  if (single) console.log(`注意 ${label} は仮の単色です。公開の前に dot の本番アイコンに差し替えること(不合格にはしない)`);
}
// Android の絵は透明つき(type 6)で、四隅が透明(白い四角にならない)
for (const [label, path] of [["アイコンの前景", ad.foregroundImage], ["アイコンの単色版", ad.monochromeImage], ["お知らせのアイコン", nIcon]]) {
  const im = exists(path) ? png(path) : null;
  check(`Android:${label}は PNG・正方形・透明つきで、隅が透明`, !!im && im.w === im.h && im.type === 6 && im.raw[1 + 3] === 0);
}
check("app.json の古い書き方(splash)を残していない", app.splash === undefined);
console.log(ok ? "\nすべて合格" : "\n不合格あり");
process.exit(ok ? 0 : 1);
