// 見た目の決まり(DESIGN.md)が守られているかを確かめる。 node test/check_design.mjs
// 2026-12-21 代表の決定:全アプリに DESIGN.md を置き、画面の色・文字・角の丸みはそこに書いたものだけを使う。
// ・DESIGN.md があり、先頭の決まり(front matter)に colors・typography・rounded・spacing がある
// ・アプリのソース(App.js・index.js・src/・app.json)で使っている色番号(#rgb・#rrggbb・#rrggbbaa)が、
//   全部 DESIGN.md の colors に書いてある(新しい色を使うときは、先に DESIGN.md に足す)
//   調べないもの:node_modules・test/・scripts/(アイコンを作る道具)・assets/・locales/(文字だけ)・legal/(ウェブのページ)
import fs from "fs";
import path from "path";
import { THEMES, effectiveTheme } from "../src/access.js";

const ROOT = new URL("../", import.meta.url).pathname;
let ok = true;
const check = (n, c, extra = "") => { console.log((c ? "OK  " : "NG  ") + n + extra); ok &&= !!c; };

// #abc → #aabbcc、#abcd → #aabbccdd。大文字・小文字は区別しない
export const norm = (h) => { h = h.toLowerCase().replace("#", ""); if (h.length <= 4) h = [...h].map((c) => c + c).join(""); return "#" + h; };
export const hexes = (text) => [...text.matchAll(/#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![0-9a-zA-Z_])/g)].map((m) => norm(m[0]));

// DESIGN.md の先頭の決まり(--- と --- の間)を読み、上の段の名前と colors の中の色を取り出す
export function readDesign(file) {
  const text = fs.readFileSync(file, "utf8");
  const m = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) return null;
  const keys = new Set(), colors = new Set();
  let cur = null;
  for (const line of m[1].split("\n")) {
    const top = line.match(/^([A-Za-z][\w-]*):/);
    if (top) { cur = top[1]; keys.add(cur); continue; }
    if (cur === "colors" && /^\s+[\w-]+:/.test(line)) hexes(line.replace(/#\s.*$/, "")).forEach((h) => colors.add(h));
  }
  return { keys, colors };
}

const DESIGN = path.join(ROOT, "DESIGN.md");
check("DESIGN.md がある", fs.existsSync(DESIGN));
const d = fs.existsSync(DESIGN) ? readDesign(DESIGN) : null;
check("DESIGN.md の先頭に決まり(--- で囲んだ front matter)がある", !!d);
for (const k of ["colors", "typography", "rounded", "spacing"]) check(`DESIGN.md の決まりに ${k} がある`, d?.keys.has(k));
check(`DESIGN.md の colors に色が書いてある(${d?.colors.size || 0}色)`, (d?.colors.size || 0) > 0);

// 調べるファイル
const files = ["App.js", "index.js", "app.json"].filter((f) => fs.existsSync(path.join(ROOT, f)));
const walk = (dir) => { for (const f of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) { const p = path.join(dir, f.name); if (f.isDirectory()) walk(p); else if (/\.(js|jsx|json)$/.test(f.name)) files.push(p); } };
walk("src");
check(`調べるファイルが見つかる(${files.length}個)`, files.includes("App.js") && files.includes("app.json") && files.some((f) => f.startsWith("src/")));

const used = new Map();
for (const f of files) for (const h of hexes(fs.readFileSync(path.join(ROOT, f), "utf8"))) used.set(h, [...(used.get(h) || []), f]);
check(`ソースで使っている色が見つかる(${used.size}色)`, used.size > 0);
const missing = [...used].filter(([h]) => !d?.colors.has(h));
check("ソースで使っている色が、全部 DESIGN.md の colors に書いてある", missing.length === 0,
  missing.map(([h, fs_]) => `\n    ${h}(${[...new Set(fs_)].join("・")})→ DESIGN.md の colors に足すこと`).join(""));

// 「記録を全部消す」の赤が、どのテーマの暗い画面・明るい画面でも読める(文字と地の差が 4.5 以上)
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const pale = THEMES.flatMap((x) => ["dark", "light"].map((m) => effectiveTheme({ pro: true }, x.id, m))).filter((x) => !(contrast(x.danger, x.bg) >= 4.5));
check("消す操作の赤と地の差が、どのテーマでも 4.5 以上", !pale.length, pale.map((x) => `\n    ${x.id}/${x.mode} ${contrast(x.danger, x.bg).toFixed(2)}`).join(""));

// 点検そのものの点検:書いていない色をわざと混ぜると見つかるか・3桁の色を6桁にそろえるか
check("点検の点検:書いていない色(#123456)は「書いていない」と判定される", !d?.colors.has(norm("#123456")) && hexes("x: '#123456'").length === 1);
check("点検の点検:#FFF と #ffffff を同じ色として扱う", norm("#FFF") === "#ffffff" && norm("#AbC") === "#aabbcc");

console.log(ok ? "\nすべて合格" : "\n不合格あり");
process.exit(ok ? 0 : 1);
