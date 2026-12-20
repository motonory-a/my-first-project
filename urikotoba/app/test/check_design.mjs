// 見た目の決まり(DESIGN.md)が守られているかを確かめる。 node test/check_design.mjs
// 2026-12-21 代表の決定:全アプリに DESIGN.md を置き、画面の色・文字・角の丸みはそこに書いたものだけを使う。
// ・app/DESIGN.md があり、先頭の決まり(front matter)に colors・typography・rounded・spacing がある
// ・アプリのソース(App.js・index.js・src/・app.json)で使っている色番号(#rgb・#rrggbb・#rrggbbaa)が、
//   全部 DESIGN.md の colors に書いてある(新しい色を使うときは、先に DESIGN.md に足す)
//   調べないもの:node_modules・test/・scripts/(アイコンを作る道具)・assets/・server/・legal/(ウェブのページ)
import fs from "fs";
import path from "path";
import { APP, p, checker } from "./_root.mjs";
const { check, done } = checker();

// #abc → #aabbcc、#abcd → #aabbccdd。大文字・小文字は区別しない
const norm = (h) => { h = h.toLowerCase().replace("#", ""); if (h.length <= 4) h = [...h].map((c) => c + c).join(""); return "#" + h; };
const hexes = (text) => [...text.matchAll(/#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![0-9a-zA-Z_])/g)].map((m) => norm(m[0]));

// DESIGN.md の先頭の決まり(--- と --- の間)を読み、上の段の名前と colors の中の色を取り出す
function readDesign(file) {
  const m = fs.readFileSync(file, "utf8").match(/^---\n([\s\S]*?)\n---\n/);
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

const DESIGN = p("DESIGN.md");
check("app/DESIGN.md がある", fs.existsSync(DESIGN));
const d = fs.existsSync(DESIGN) ? readDesign(DESIGN) : null;
check("DESIGN.md の先頭に決まり(--- で囲んだ front matter)がある", !!d);
for (const k of ["colors", "typography", "rounded", "spacing"]) check(`DESIGN.md の決まりに ${k} がある`, d?.keys.has(k));
check(`DESIGN.md の colors に色が書いてある(${d?.colors.size || 0}色)`, (d?.colors.size || 0) > 0);

// 調べるファイル
const files = ["App.js", "index.js", "app.json"].filter((f) => fs.existsSync(p(f)));
const walk = (dir) => { for (const f of fs.readdirSync(p(dir), { withFileTypes: true })) { const x = path.join(dir, f.name); if (f.isDirectory()) walk(x); else if (/\.(js|jsx|json)$/.test(f.name)) files.push(x); } };
walk("src");
check(`調べるファイルが見つかる(${files.length}個)`, files.includes("App.js") && files.includes("app.json") && files.some((f) => f.startsWith("src/")));

const used = new Map();
for (const f of files) for (const h of hexes(fs.readFileSync(path.join(APP, f), "utf8"))) used.set(h, [...(used.get(h) || []), f]);
check(`ソースで使っている色が見つかる(${used.size}色)`, used.size > 0);
const missing = [...used].filter(([h]) => !d?.colors.has(h));
check("ソースで使っている色が、全部 DESIGN.md の colors に書いてある", missing.length === 0,
  missing.map(([h, fs_]) => `\n    ${h}(${[...new Set(fs_)].join("・")})→ DESIGN.md の colors に足すこと`).join(""));

// 点検そのものの点検:3桁の色を6桁にそろえるか
check("点検の点検:#FFF と #ffffff を同じ色として扱う", norm("#FFF") === "#ffffff" && norm("#AbC") === "#aabbcc" && hexes("x: '#123456'").length === 1);

done();
