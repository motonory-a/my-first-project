// サイト(../index.html)の計算とデータを、アプリ用の部品 src/engine.js に写す。
// 手で書き写さず、サイトのコードをそのまま取り出すので、サイトと同じ答えになる。
// サイトの計算を直したら、このあと `node scripts/build_engine.mjs` を実行して engine.js を作り直す。
// (作り直し忘れは test/check_site_match.mjs が見つける)
import * as acorn from "acorn";
import fs from "fs";

const ROOT = new URL("../", import.meta.url);
const html = fs.readFileSync(new URL("../index.html", ROOT), "utf8");

// いちばん大きい <script> がサイト本体
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
const src = scripts.sort((a, b) => b.length - a.length)[0];
const ast = acorn.parse(src, { ecmaVersion: "latest" });

// アプリで使うもの(ここから芋づる式に、使っている部品も全部取り出す)
const WANT = [
  "SOULS", "SOUL_GROUPS", "SOUL_IMG", "SOUL_BUST", "EL_COLOR", "STANCE_COLOR", "STANCE_NOTE",
  "soulIndexOf", "soulMatch", "matchTrio", "bestMatches", "matchMessage",
  "fortune", "nextYearFortune", "luckyDays", "dayIndex",
  "YEAR_READ", "MONTH_READ", "PY_ACTION", "STAR_LUCKY", "CATS", "MALE_TEXT", "COLORS", "STAR_NAMES",
  "STONES", "KAN_STONE",
  "sanmei", "sunSign", "SIGNS", "planetAt", "JUP", "SAT", "maya", "DEEP_TXT",
  "shukuOf", "shukuRel", "SHUKU", "SHUKU_REL",
];
// 画面の部品(document など)に触るものは持ち込まない
const BANNED = /\b(document|window|localStorage|location|navigator|render)\b/;

const decls = new Map(); // 名前 → ノード
for (const n of ast.body) {
  if (n.type === "FunctionDeclaration") decls.set(n.id.name, n);
  else if (n.type === "VariableDeclaration") for (const d of n.declarations) if (d.id.name) decls.set(d.id.name, n);
}
const idsIn = (node) => {
  const out = new Set();
  const walk = (x) => {
    if (!x || typeof x.type !== "string") return;
    if (x.type === "Identifier") out.add(x.name);
    for (const k in x) {
      if (k === "start" || k === "end") continue;
      const v = x[k];
      if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v.type === "string") {
        // a.b の b は名前ではない
        if (x.type === "MemberExpression" && k === "property" && !x.computed) continue;
        if (x.type === "Property" && k === "key" && !x.computed) continue;
        walk(v);
      }
    }
  };
  walk(node);
  return out;
};

const picked = new Set();
const queue = [...WANT];
while (queue.length) {
  const name = queue.shift();
  const node = decls.get(name);
  if (!node) { if (WANT.includes(name)) throw new Error(`サイトに ${name} が見つかりません`); continue; }
  if (picked.has(node)) continue;
  const code = src.slice(node.start, node.end);
  if (BANNED.test(code)) throw new Error(`${name} は画面の部品に触っているので持ち込めません`);
  picked.add(node);
  for (const id of idsIn(node)) if (decls.has(id) && !picked.has(decls.get(id))) queue.push(id);
}
// 「STONES.apatite=…」のような、あとから足している行も一緒に持ってくる
const extra = [];
for (const n of ast.body) {
  if (n.type !== "ExpressionStatement" || n.expression.type !== "AssignmentExpression") continue;
  const l = n.expression.left;
  if (l.type === "MemberExpression" && l.object.type === "Identifier" && decls.has(l.object.name) && picked.has(decls.get(l.object.name))) extra.push(n);
}

const nodes = [...picked, ...extra].sort((a, b) => a.start - b.start);
const body = nodes.map((n) => src.slice(n.start, n.end)).join("\n");
const exported = [...new Set(WANT)];
const out = `// このファイルは scripts/build_engine.mjs が サイトの index.html から自動で作ったものです。手で直さないでください。
// 元: my-first-project/index.html(${nodes.length}個の部品)
/* eslint-disable */
${body}
export { ${exported.join(", ")} };
`;
// ENGINE_OUT を指定すると、そこに書き出す(作り直し忘れの点検用)
fs.writeFileSync(process.env.ENGINE_OUT || new URL("src/engine.js", ROOT), out);
console.log(`src/engine.js を作りました(部品 ${nodes.length} 個、${Math.round(out.length / 1024)}KB)`);
