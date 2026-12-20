// 占いの言い切り表現が、アプリで新しく書いた文章に入っていないかを確かめる。 node test/check_wording.mjs
// 調べる範囲:src/texts.js・src/daily.js・App.js の文字列(コメントは除く)、今日のひとことの全組み合わせ、privacy.html の本文。
// サイトから写した文章(src/engine.js)は書き換えない決まりなので、ここでは不合格にせず、該当箇所を一覧にして出す(代表の確認用)。
import fs from "fs";
import * as acorn from "acorn";
import { transformSync } from "esbuild";
import { GROUP_LEAD, DAILY_HINTS, LUCKY_TODAY, LUCKY_EVE } from "../src/texts.js";
import * as E from "../src/engine.js";

// 禁止語(設計書 5.「言い切り表現を避ける決まり」)。「思い当たる」はサイトの文をそのまま使っている言い回しなので除く
export const BANNED = [/必ず/, /絶対/, /治る/, /治り/, /治ります/, /(?<!思い)当たる/, /当たり(?!前)/, /的中/, /になります/, /運が上がり/, /運が上がる/, /悪い日/, /厄が落ち/, /保証します/, /確実に/];
const hit = (t) => BANNED.filter((r) => r.test(t)).map((r) => r.source);

let ok = true;
const check = (name, cond, extra = "") => { console.log((cond ? "OK  " : "NG  ") + name + extra); ok &&= !!cond; };

// ソースの文字列を取り出す(JSX は esbuild で普通の JS にしてから読む)
const strings = (file) => {
  const src = fs.readFileSync(new URL("../" + file, import.meta.url), "utf8");
  const js = transformSync(src, { loader: "jsx", jsx: "transform", format: "esm" }).code;
  const ast = acorn.parse(js, { ecmaVersion: "latest", sourceType: "module" });
  const out = [];
  const walk = (x) => {
    if (!x || typeof x.type !== "string") return;
    if (x.type === "Literal" && typeof x.value === "string") out.push(x.value);
    if (x.type === "TemplateElement") out.push(x.value.cooked || "");
    for (const k in x) { const v = x[k]; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === "string") walk(v); }
  };
  walk(ast);
  return out;
};
for (const f of ["src/texts.js", "src/daily.js", "src/notify.js", "src/purchases.js", "App.js"]) {
  const bad = strings(f).filter((t) => hit(t).length);
  check(`${f} の文章に言い切り表現がない`, bad.length === 0, bad.length ? `\n    ${bad.map((b) => `「${b}」(${hit(b)})`).join("\n    ")}` : "");
}
// 今日のひとことは、組み合わせを全部作って確かめる
const all = [];
for (const g in GROUP_LEAD) for (const l of GROUP_LEAD[g]) for (const s of E.SOULS) for (const h of DAILY_HINTS) all.push(l.replace("{name}", s.name) + h);
all.push(LUCKY_TODAY, ...E.SOULS.map((s) => LUCKY_EVE(s.name)));
const badDaily = all.filter((t) => hit(t).length);
check(`今日のひとこと・ラッキーデーのお知らせ 全${all.length}通りに言い切り表現がない`, badDaily.length === 0, badDaily.slice(0, 5).join(" / "));
// プライバシーポリシー
const pv = fs.readFileSync(new URL("../privacy.html", import.meta.url), "utf8").replace(/<[^>]+>/g, " ");
check("privacy.html に言い切り表現がない", hit(pv).length === 0, hit(pv).join(","));

// サイトから写した文章(書き換えない)。該当箇所を一覧にする
const found = [];
const scan = (path, v) => {
  if (typeof v === "string") { const h = hit(v); if (h.length) found.push({ path, words: h, text: v }); }
  else if (Array.isArray(v)) v.forEach((x, i) => scan(`${path}[${i}]`, x));
  else if (v && typeof v === "object") for (const k in v) scan(`${path}.${k}`, v[k]);
};
for (const k of Object.keys(E)) if (typeof E[k] !== "function") scan(k, E[k]);
for (let s = 0; s <= 100; s++) scan(`matchMessage(${s})`, E.matchMessage(s));
const uniq = [...new Map(found.map((f) => [f.text, f])).values()];
console.log(`\n(参考)サイトから写した文章で、禁止語に当たる箇所:${uniq.length}件 ※書き換えずに代表の確認待ち`);
for (const f of uniq) console.log(`  - ${f.path}〔${f.words.join(",")}〕${f.text}`);
console.log(ok ? "\nすべて合格" : "\n不合格あり");
process.exit(ok ? 0 : 1);
