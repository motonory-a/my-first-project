// app.json に、アプリ名・bundleId・アイコンなどがきちんと入っているかを確かめる。 node test/check_app_json.mjs
// アイコンは仮の単色(本番の絵は dot が作る)。単色のままのときは「注意」を出す(不合格にはしない)。
import fs from "fs";
import zlib from "zlib";
const ROOT = new URL("../", import.meta.url);
const app = JSON.parse(fs.readFileSync(new URL("app.json", ROOT), "utf8")).expo;
let ok = true;
const check = (n, c, extra = "") => { console.log((c ? "OK  " : "NG  ") + n + extra); ok &&= !!c; };

check("アプリ名が「みろく自習室」(代表の決定 2026-12-20)", app.name === "みろく自習室");
check("bundleIdentifier が jp.co.ryuride.timer369", app.ios?.bundleIdentifier === "jp.co.ryuride.timer369");
check("ホーム画面の表示名(日本語「みろく自習室」・英語「Miroku Study Room」)", app.ios?.infoPlist?.CFBundleDisplayName === "みろく自習室"
  && JSON.parse(fs.readFileSync(new URL(app.locales.ja, ROOT), "utf8")).CFBundleDisplayName === "みろく自習室"
  && JSON.parse(fs.readFileSync(new URL(app.locales.en, ROOT), "utf8")).CFBundleDisplayName === "Miroku Study Room");
check("日本語と英語の両方に対応と申告", JSON.stringify(app.ios?.infoPlist?.CFBundleLocalizations) === '["ja","en"]');
check("暗い画面・明るい画面の両方に対応(userInterfaceStyle: automatic)", app.userInterfaceStyle === "automatic");
check("暗号化の申告(ITSAppUsesNonExemptEncryption=false)がある", app.ios?.infoPlist?.ITSAppUsesNonExemptEncryption === false);
check("お知らせの部品(expo-notifications)を登録している", JSON.stringify(app.plugins || []).includes("expo-notifications"));
check("iPhone だけ(iPad なし)・縦向き", app.platforms?.join() === "ios" && app.ios?.supportsTablet === false && app.orientation === "portrait");
check("バージョンが package.json・画面の表示とそろっている", app.version === JSON.parse(fs.readFileSync(new URL("package.json", ROOT), "utf8")).version && fs.readFileSync(new URL("App.js", ROOT), "utf8").includes(`const VERSION = "${app.version}"`));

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
  return { w, h, depth, type, raw };
}
for (const [label, path] of [["アイコン(expo.icon)", app.icon], ["アイコン(ios.icon)", app.ios?.icon]]) {
  const exists = typeof path === "string" && fs.existsSync(new URL(path, ROOT));
  check(`${label} のファイルがある(${path})`, exists);
  if (!exists) continue;
  const im = png(path);
  check(`${label} は PNG・1024×1024・透明なし(Apple の決まり)`, !!im && im.w === 1024 && im.h === 1024 && im.type === 2 && im.depth === 8);
  if (!im) continue;
  // 四隅が白いと、角を丸く切られたとき白が出る
  const px = (x, y) => { const o = y * (1024 * 3 + 1) + 1 + x * 3; return im.raw[o] + im.raw[o + 1] + im.raw[o + 2]; };
  check(`${label} の四隅が白くない`, [px(0, 0), px(1023, 0), px(0, 1023), px(1023, 1023)].every((v) => v < 600));
  const first = im.raw.subarray(1, 4);
  let single = true;
  for (let y = 0; y < 1024 && single; y += 37) for (let x = 0; x < 1024; x += 41) { const o = y * (1024 * 3 + 1) + 1 + x * 3; if (im.raw[o] !== first[0] || im.raw[o + 1] !== first[1] || im.raw[o + 2] !== first[2]) { single = false; break; } }
  if (single) console.log(`注意 ${label} は仮の単色です。公開の前に dot の本番アイコンに差し替えること(不合格にはしない)`);
}
check("起動画面の背景色が「夜の藍」", app.splash?.backgroundColor === "#0E1220");
console.log(ok ? "\nすべて合格" : "\n不合格あり");
process.exit(ok ? 0 : 1);
