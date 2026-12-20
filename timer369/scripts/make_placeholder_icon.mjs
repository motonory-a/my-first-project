// 仮のアイコン(単色の四角)を作る。 node scripts/make_placeholder_icon.mjs
// 会社の決まりで、本番の絵(アイコン・ストア画像)は dot(ChatGPT)が作る。これは届くまでのつなぎ。
// 1024×1024・透明なし(Apple の決まり)。色は「夜の藍」の背景色。
import fs from "fs";
import zlib from "zlib";
export const PLACEHOLDER_COLOR = [0x0e, 0x12, 0x20];
const W = 1024, H = 1024;
const row = Buffer.alloc(1 + W * 3);
for (let x = 0; x < W; x++) PLACEHOLDER_COLOR.forEach((c, i) => (row[1 + x * 3 + i] = c));
const raw = Buffer.concat(Array.from({ length: H }, () => row));
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type, "ascii"), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
if (process.argv[1] && process.argv[1].endsWith("make_placeholder_icon.mjs")) {
  fs.writeFileSync(new URL("../assets/icon.png", import.meta.url), png);
  console.log("assets/icon.png を作りました(仮の単色)");
}
