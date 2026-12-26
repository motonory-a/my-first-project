// 仮の絵を作る。 node scripts/make_placeholder_icon.mjs
// 会社の決まりで、本番の絵(アイコン・ストア画像)は dot(ChatGPT)が作る。これは届くまでのつなぎ。
// ・assets/icon.png:単色の四角。1024×1024・透明なし(Apple の決まり)。色は「夜の藍」の背景色
// ・assets/placeholder-android-*.png:Android 用。ただの輪(透明つき)。
//   名前に placeholder が付いた絵が残っていると、scripts/check_release.mjs が本番の組み立てを止める
import fs from "fs";
import zlib from "zlib";
export const PLACEHOLDER_COLOR = [0x0e, 0x12, 0x20];
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type, "ascii"), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };

// 正方形の PNG を作る。color(x, y) は [赤, 緑, 青, 不透明度]。alpha が false なら透明なし
export function makePng(size, color, alpha) {
  const n = alpha ? 4 : 3, raw = Buffer.alloc(size * (size * n + 1));
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const c = color(x, y), o = y * (size * n + 1) + 1 + x * n; for (let i = 0; i < n; i++) raw[o + i] = c[i]; }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = alpha ? 6 : 2;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}
// ただの輪(中心から r0〜r1 の割合。ふちは1点分だけぼかす)
const ring = (size, rgb, r0, r1) => (x, y) => { const d = Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2); const a = Math.min(1, Math.max(0, d - r0 * size)) * Math.min(1, Math.max(0, r1 * size - d)); return [...rgb, Math.round(a * 255)]; };

if (process.argv[1] && process.argv[1].endsWith("make_placeholder_icon.mjs")) {
  const save = (name, png) => { fs.writeFileSync(new URL("../assets/" + name, import.meta.url), png); console.log(`assets/${name} を作りました(つなぎの絵)`); };
  save("icon.png", makePng(1024, () => PLACEHOLDER_COLOR, false));
  const ACCENT = [0x8f, 0xa8, 0xd8], WHITE = [255, 255, 255];
  // Android のアイコンは外側が丸や四角に切られるので、真ん中の 66/108 に収める
  save("placeholder-android-foreground.png", makePng(1024, ring(1024, ACCENT, 0.17, 0.23), true));
  save("placeholder-android-monochrome.png", makePng(1024, ring(1024, WHITE, 0.17, 0.23), true));
  save("placeholder-android-notification.png", makePng(96, ring(96, WHITE, 0.3, 0.42), true));
}
