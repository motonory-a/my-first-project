// 系統の絵(サイトの soul/ にある bNN.webp=胸から上 と tNN.webp=小さい丸)を assets/soul/ に写し、
// アプリから読み込む一覧 src/images.js を作る。React Native は require の中に変数を使えないため、一覧を書き出す。
//   node scripts/build_images.mjs
import fs from "fs";
import { SOULS, SOUL_BUST, SOUL_IMG } from "../src/engine.js";
const ROOT = new URL("../", import.meta.url);
const SITE = new URL("../", ROOT);
fs.mkdirSync(new URL("assets/soul/", ROOT), { recursive: true });
const line = (p) => {
  const f = p.split("/").pop();
  fs.copyFileSync(new URL(p, SITE), new URL(`assets/soul/${f}`, ROOT));
  return `require("../assets/soul/${f}")`;
};
const bust = SOULS.map((s) => line(SOUL_BUST[s.name]));
const thumb = SOULS.map((s) => line(SOUL_IMG[s.name]));
const out = `// scripts/build_images.mjs が自動で作ったファイルです。手で直さないでください。
// 並び順は SOULS と同じ(0〜93)
export const BUST = [\n  ${bust.join(",\n  ")},\n];
export const THUMB = [\n  ${thumb.join(",\n  ")},\n];
`;
fs.writeFileSync(new URL("src/images.js", ROOT), out);
console.log(`src/images.js を作りました(${SOULS.length}種 × 2枚)`);
