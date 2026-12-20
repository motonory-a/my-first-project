// アプリの計算(src/engine.js)が、サイト(../index.html)の計算と1件残らず同じ答えになるかを確かめる。
//   node test/check_site_match.mjs
// サイトのコードは手書きの期待値ではなく、index.html の本体をそのまま node の中で動かして比べる。
// 1900-01-01〜2030-12-31 の全日付で比べる。1件でも違えば不合格。
// 端末の時差でずれないかは run_all.mjs が TZ を変えて何度も実行して確かめる。
import vm from "vm";
import fs from "fs";
import * as E from "../src/engine.js";

const html = fs.readFileSync(new URL("../../index.html", import.meta.url), "utf8");
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
const siteSrc = scripts.sort((a, b) => b.length - a.length)[0];

// 画面の部品(document など)は、何をしても何も起きない作り物で置き換える
const mk = () => {
  const f = function () {};
  return new Proxy(f, {
    get: (t, k) => (k === Symbol.toPrimitive ? () => "" : k === "length" ? 0 : k === Symbol.iterator ? function* () {} : mk()),
    apply: () => mk(), construct: () => mk(), set: () => true, has: () => true,
  });
};
const stub = mk();
const mem = {};
const ctx = {
  document: stub, window: stub, history: stub,
  navigator: { userAgent: "node" },
  location: { search: "", hash: "", href: "https://example.invalid/", pathname: "/" },
  localStorage: { getItem: (k) => mem[k] ?? null, setItem: (k, v) => (mem[k] = String(v)), removeItem: (k) => delete mem[k] },
  sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  matchMedia: () => ({ matches: false, addEventListener() {} }),
  setTimeout: () => 0, clearTimeout() {}, requestAnimationFrame: () => 0, gtag() {}, addEventListener() {}, scrollTo() {},
  Image: function () {}, IntersectionObserver: function () { return { observe() {} }; },
  URLSearchParams, console: { log() {}, warn() {}, error() {} }, Math, Date, JSON, Intl,
  fetch: () => new Promise(() => {}), performance: { now: () => 0 }, screen: { width: 400 }, innerWidth: 400, innerHeight: 800,
};
ctx.self = ctx;
vm.createContext(ctx);
const names = Object.keys(E);
vm.runInContext(siteSrc + `\n;globalThis.__site={${names.join(",")}};`, ctx, { timeout: 20000 });
const S = ctx.__site;

let ok = true, n = 0;
const fails = [];
const same = (label, a, b) => {
  n++;
  const x = JSON.stringify(a), y = JSON.stringify(b);
  if (x !== y) { ok = false; if (fails.length < 10) fails.push(`${label}\n  サイト: ${y?.slice(0, 200)}\n  アプリ: ${x?.slice(0, 200)}`); }
};
const check = (name, cond) => { console.log((cond ? "OK  " : "NG  ") + name); ok &&= !!cond; };

// 1) データ(94系統の文章・石・相性の文など)が一字一句同じ
for (const k of names) if (typeof E[k] !== "function") same(`データ ${k}`, E[k], S[k]);
check(`データ ${names.filter((k) => typeof E[k] !== "function").length} 種が一字一句同じ`, ok);

// 2) 全日付で鑑定の計算が同じ
const pad = (v) => String(v).padStart(2, "0");
const start = Date.UTC(1900, 0, 1), end = Date.UTC(2030, 11, 31);
let days = 0;
const nows = [];
for (let y = 2024; y <= 2029; y++) for (let m = 0; m < 12; m++) for (const d of [1, 3, 4, 5, 6, 7, 8, 9, 15, 28]) nows.push([y, m, d]);
nows.push([2028, 1, 29], [2026, 11, 31], [2027, 0, 1]);
const before = n;
for (let t = start, i = 0; t <= end; t += 864e5, i++) {
  const dt = new Date(t), y = dt.getUTCFullYear(), m = dt.getUTCMonth() + 1, d = dt.getUTCDate();
  const b = `${y}-${pad(m)}-${pad(d)}`;
  days++;
  same(`soulIndexOf ${b}`, E.soulIndexOf(b), S.soulIndexOf(b));
  const nw = nows[i % nows.length];
  const now = new Date(nw[0], nw[1], nw[2], 9, 0, 0);
  const Fa = E.fortune(b, now), Fs = S.fortune(b, now);
  same(`fortune ${b} @${now.toDateString()}`, Fa, Fs);
  Fa.birth = b; Fs.birth = b;
  same(`luckyDays ${b}`, E.luckyDays(Fa, now), S.luckyDays(Fs, now));
  same(`nextYearFortune ${b}`, E.nextYearFortune(Fa), S.nextYearFortune(Fs));
  same(`sanmei ${b}`, E.sanmei(b, now), S.sanmei(b, now));
  same(`maya ${b}`, E.maya(b), S.maya(b));
  same(`sunSign ${b}`, E.sunSign(m, d), S.sunSign(m, d));
  same(`dayIndex ${b}`, E.dayIndex(y, m, d), S.dayIndex(y, m, d));
  if (y >= 1920) same(`shukuOf ${b}`, E.shukuOf(b), S.shukuOf(b));
}
check(`全日付 ${days} 日(1900-01-01〜2030-12-31)で、系統・今年の流れ・ラッキーデー・深掘りの計算が同じ(比較 ${n - before} 回)`, ok);

// 3) 相性:94×94 の全組み合わせ
const b2 = n;
for (let i = 0; i < 94; i++) {
  for (let j = 0; j < 94; j++) same(`soulMatch ${i}-${j}`, E.soulMatch(E.SOULS[i], E.SOULS[j]), S.soulMatch(S.SOULS[i], S.SOULS[j]));
  same(`matchTrio ${i}`, E.matchTrio(E.SOULS[i]).map((x) => [E.SOULS.indexOf(x.b), x.s, x.kind]), S.matchTrio(S.SOULS[i]).map((x) => [S.SOULS.indexOf(x.b), x.s, x.kind]));
  same(`bestMatches ${i}`, E.bestMatches(E.SOULS[i], 5).map((x) => [E.SOULS.indexOf(x.b), x.s]), S.bestMatches(S.SOULS[i], 5).map((x) => [S.SOULS.indexOf(x.b), x.s]));
}
for (let s = 0; s <= 100; s++) same(`matchMessage ${s}`, E.matchMessage(s), S.matchMessage(s));
for (let a = 0; a < 27; a++) for (let b = 0; b < 27; b++) same(`shukuRel ${a}-${b}`, E.shukuRel(a, b), S.shukuRel(a, b));
check(`相性 94×94=8836 組と宿の関係 729 組が同じ(比較 ${n - b2} 回)`, ok);

// 4) 有名な境目の日を名指しで確認(うるう日・月末・年の境目)
for (const b of ["1900-02-28", "1900-03-01", "2000-02-29", "2024-02-29", "1999-12-31", "2000-01-01", "1974-04-30", "2030-12-31"])
  same(`境目 ${b}`, [E.soulIndexOf(b), E.maya(b), E.sanmei(b, new Date(2026, 0, 1))], [S.soulIndexOf(b), S.maya(b), S.sanmei(b, new Date(2026, 0, 1))]);
check("うるう日・月末・年の境目が同じ", ok);

const tz = process.env.TZ || Intl.DateTimeFormat().resolvedOptions().timeZone;
console.log(`(時間帯 ${tz}、比較 合計 ${n} 回、日付 ${days} 日)`);
if (fails.length) console.log("\n食い違い:\n" + fails.join("\n"));
console.log(ok ? "\nすべて合格" : "\n不合格あり");
process.exit(ok ? 0 : 1);
