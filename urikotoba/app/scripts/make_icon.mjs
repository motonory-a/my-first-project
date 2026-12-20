// 仮のアイコンと起動画面の絵(単色)を作る。 node scripts/make_icon.mjs
// 会社の決まりで、本物の画像素材(アイコン・ストア画像)は dot(ChatGPT)が作る。ここで作るのは「仮の単色」だけ。
// 本番ビルドは、アイコンが仮の単色のままだと scripts/check_release.mjs が止める(仮のまま App Store に出さないため)。
import fs from "fs";
import path from "path";
import zlib from "zlib";
import { fileURLToPath } from "url";

export const PLACEHOLDER_COLOR = [232, 118, 43]; // 仮の色(だいだい色)。本番のアイコンが来たら差し替える
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function crcTable() { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; }
const CRC = crcTable();
const crc32 = (b) => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type, "ascii"), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, c]); };

export function solidPng(w, h, [r, g, b]) {
  const row = Buffer.alloc(w * 3 + 1); row[0] = 0;
  for (let x = 0; x < w; x++) { row[1 + x * 3] = r; row[2 + x * 3] = g; row[3 + x * 3] = b; }
  const raw = Buffer.concat(Array.from({ length: h }, () => row));
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2; // 8bit RGB(透明なし)
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  fs.writeFileSync(path.join(APP, "assets/icon.png"), solidPng(1024, 1024, PLACEHOLDER_COLOR));
  fs.writeFileSync(path.join(APP, "assets/splash-icon.png"), solidPng(1024, 1024, PLACEHOLDER_COLOR));
  console.log("OK  仮のアイコン・起動画面の絵(単色)を作りました");
}
