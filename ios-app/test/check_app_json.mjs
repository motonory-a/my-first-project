// app.json に、アプリ名・bundleId・アイコンがきちんと入っているかを確かめる。 node test/check_app_json.mjs
// 再発防止:Japan Power Spot Journey でアイコン未設定(白い四角)のまま出してしまった失敗(2026-12)を二度と起こさない。
import fs from "fs";
import zlib from "zlib";
const ROOT = new URL("../", import.meta.url);
const app = JSON.parse(fs.readFileSync(new URL("app.json", ROOT), "utf8")).expo;
let ok = true;
const check = (n, c, extra = "") => { console.log((c ? "OK  " : "NG  ") + n + extra); ok &&= !!c; };

check("アプリ名が「魂の系統鑑定」", app.name === "魂の系統鑑定");
check("ホーム画面の表示名も「魂の系統鑑定」", app.ios?.infoPlist?.CFBundleDisplayName === "魂の系統鑑定");
check("bundleIdentifier が jp.co.ryuride.tamashii", app.ios?.bundleIdentifier === "jp.co.ryuride.tamashii");
check("暗号化の申告(ITSAppUsesNonExemptEncryption=false)がある", app.ios?.infoPlist?.ITSAppUsesNonExemptEncryption === false);
check("お知らせの部品(expo-notifications)を登録している", JSON.stringify(app.plugins || []).includes("expo-notifications"));

// PNG を読んで、大きさ・透明の有無・中身(白一色でないか)を確かめる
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
  // 行ごとのフィルタを戻して、画素の値を取り出す(8bit RGB/RGBA のみ)
  const bpp = type === 6 ? 4 : type === 2 ? 3 : 0;
  const stride = w * bpp, px = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? px[y * stride + x - bpp] : 0, up = y ? px[(y - 1) * stride + x] : 0, c = x >= bpp && y ? px[(y - 1) * stride + x - bpp] : 0;
      let v = row[x];
      if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1;
      else if (f === 4) { const pp = a + up - c, pa = Math.abs(pp - a), pb = Math.abs(pp - up), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      px[y * stride + x] = v & 255;
    }
  }
  return { w, h, depth, type, px, bpp };
}
for (const [label, path] of [["アイコン(expo.icon)", app.icon], ["アイコン(ios.icon)", app.ios?.icon]]) {
  check(`${label} が設定されている`, typeof path === "string" && path.length > 0);
  const exists = path && fs.existsSync(new URL(path, ROOT));
  check(`${label} のファイルがある(${path})`, exists);
  if (!exists) continue;
  const im = png(path);
  check(`${label} は PNG`, !!im);
  if (!im) continue;
  check(`${label} は 1024×1024`, im.w === 1024 && im.h === 1024, `(今は ${im.w}×${im.h})`);
  check(`${label} に透明がない(Apple の決まり)`, im.type === 2 && im.depth === 8);
  // 白い四角・一色だけの絵になっていないか
  let white = 0, n = 0; const colors = new Set();
  for (let i = 0; i < im.px.length; i += im.bpp * 97) {
    const r = im.px[i], g = im.px[i + 1], b = im.px[i + 2]; n++;
    if (r > 240 && g > 240 && b > 240) white++;
    colors.add((r >> 4) * 256 + (g >> 4) * 16 + (b >> 4));
  }
  check(`${label} が白い四角ではない(白っぽい所 ${Math.round((white / n) * 100)}%)`, white / n < 0.5);
  check(`${label} が一色だけの絵ではない(色の数 ${colors.size})`, colors.size > 20);
  // 明るい桃色は合計値だけだと白と誤判定する。納品版Bの四隅をRGBで厳密に照合。
  const corners = [0, 1023, 1024*1023, 1024*1024-1].map(i => im.px.toString("hex", i*im.bpp, i*im.bpp+3));
  check(label+" の四隅が正式Bの桃色", corners.join(",")==="facfc4,edc0b8,f6d5d2,f6d2cb");
}
check("起動画面の絵(splash)がある", !!app.splash?.image && fs.existsSync(new URL(app.splash.image, ROOT)));
console.log(ok ? "\nすべて合格" : "\n不合格あり");
process.exit(ok ? 0 : 1);
