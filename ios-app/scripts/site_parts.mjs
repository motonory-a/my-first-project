import * as acorn from "acorn";
import fs from "fs";

const ROOT = new URL("../", import.meta.url);
const html = fs.readFileSync(new URL("../index.html", ROOT), "utf8");

// いちばん大きい <script> がサイト本体
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
const src = scripts.sort((a, b) => b.length - a.length)[0];
const ast = acorn.parse(src, { ecmaVersion: "latest" });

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

// 取得済みの部品は engine.js から使用。画面依存の混入を拒否。
export function extract(WANT, {provided = [], canvas = false} = {}) {
  const BANNED = canvas ? /\b(document|localStorage|location|navigator|fetch|render)\b/
    : /\b(document|window|localStorage|location|navigator|fetch|render)\b/;
  const picked = new Set();
  const queue = [...WANT];
  while (queue.length) {
    const name = queue.shift();
    if (provided.includes(name)) continue;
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
  return {body,nodes};
}
