// 単色や図形の PNG を作る道具。本番前の点検の確認(test/check_release.mjs)でにせ物の絵を作るのに使う。
// アプリの正式な絵は assets/ にあり、ここでは作らない(上書きしない)。
import zlib from "zlib";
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
