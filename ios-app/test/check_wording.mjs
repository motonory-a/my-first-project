// 占いの言い切り表現が、アプリの文章に入っていないかを確かめる。 node test/check_wording.mjs
// 調べる範囲:src/texts.js・src/daily_hints_add.js・src/daily.js・src/notify.js・src/purchases.js・App.js の文字列(コメントは除く)、
//   今日のひとことの全組み合わせ、privacy.html の本文、サイトから写した文章(src/engine.js)。
// 2026-12-20 代表の決定:
//   ・言い切り(必ず・絶対・当たる・的中・治る など STRONG)は、新しく書いた文もサイトから写した文も、全部で禁止。
//   ・「〜になります」(SOFT)は、新しく書いた文では今まで通り禁止。サイトから写した文は、サイトと一字一句同じなら許す(直さない)。
import fs from "fs";
import * as acorn from "acorn";
import { transformSync } from "esbuild";
import { GROUP_LEAD, DAILY_HINTS, LUCKY_TODAY, LUCKY_EVE } from "../src/texts.js";
import * as E from "../src/engine.js";

// 禁止語(設計書 5.「言い切り表現を避ける決まり」)。「思い当たる」「当たり前」はサイトの文をそのまま使っている言い回しなので除く
export const STRONG = [/必ず/, /絶対/, /治る/, /治り/, /治ります/, /(?<!思い)当たる/, /当たり(?!前)/, /的中/, /運が上がり/, /運が上がる/, /悪い日/, /厄が落ち/, /保証します/, /確実に/];
export const SOFT = [/になります/];
export const BANNED = [...STRONG, ...SOFT];
const hitOf = (list) => (t) => list.filter((r) => r.test(t)).map((r) => r.source);
const hit = hitOf(BANNED), hitStrong = hitOf(STRONG);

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
for (const f of ["src/texts.js", "src/daily_hints_add.js", "src/access.js", "src/daily.js", "src/billing.js", "src/journal.js", "src/scheduler.js", "src/platform.js", "src/notify.js", "src/purchases.js", "App.js"]) {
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

// サイトから写した文章(書き換えない)
// サイト(../index.html)の本体の文字列を全部取り出して、「一字一句同じ文」があるかを確かめる材料にする
const html = fs.readFileSync(new URL("../../index.html", import.meta.url), "utf8");
const siteSrc = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).sort((a, b) => b.length - a.length)[0];
const SITE = new Set();
const walkSite = (x) => {
  if (!x || typeof x.type !== "string") return;
  if (x.type === "Literal" && typeof x.value === "string") SITE.add(x.value);
  if (x.type === "TemplateElement") SITE.add(x.value.cooked || "");
  for (const k in x) { const v = x[k]; if (Array.isArray(v)) v.forEach(walkSite); else if (v && typeof v.type === "string") walkSite(v); }
};
walkSite(acorn.parse(siteSrc, { ecmaVersion: "latest" }));
const sameAsSite = (t) => SITE.has(t);

const found = [];
const scan = (path, v) => {
  if (typeof v === "string") { const h = hit(v); if (h.length) found.push({ path, words: h, strong: hitStrong(v), text: v }); }
  else if (Array.isArray(v)) v.forEach((x, i) => scan(`${path}[${i}]`, x));
  else if (v && typeof v === "object") for (const k in v) scan(`${path}.${k}`, v[k]);
};
for (const k of Object.keys(E)) if (typeof E[k] !== "function") scan(k, E[k]);
for (let s = 0; s <= 100; s++) scan(`matchMessage(${s})`, E.matchMessage(s));
// engine.js の中の文字列(関数の中に書かれた文も含む)
strings("src/engine.js").forEach((t, i) => scan(`engine.js 文字列${i}`, t));
const uniq = [...found.reduce((m, f) => (m.has(f.text) ? m : m.set(f.text, f)), new Map()).values()]; // 同じ文は最初に見つけた場所で出す

const strongSite = uniq.filter((f) => f.strong.length);
check("サイトから写した文章に、強い言い切り(必ず・絶対・当たる・的中・治る など)がない", strongSite.length === 0,
  strongSite.map((f) => `\n    ${f.path}〔${f.strong.join(",")}〕${f.text}`).join(""));
const notSame = uniq.filter((f) => !f.strong.length && !sameAsSite(f.text));
check("サイトから写した文章の「〜になります」は、どれもサイトと一字一句同じ(アプリ側で書き足した文ではない)", notSame.length === 0,
  notSame.map((f) => `\n    ${f.path}〔${f.words.join(",")}〕${f.text}`).join(""));
const allowed = uniq.filter((f) => !f.strong.length && sameAsSite(f.text));
console.log(`\n(参考)サイトと一字一句同じなので許している「〜になります」:${allowed.length}件(2026-12-20 代表の決定で直さない)`);
for (const f of allowed) console.log(`  - ${f.path}〔${f.words.join(",")}〕${f.text}`);
console.log(ok ? "\nすべて合格" : "\n不合格あり");
process.exit(ok ? 0 : 1);
