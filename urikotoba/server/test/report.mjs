// AIの文の報告の受け口のテスト。本物のAI・本物の保存場所は使わない。 node server/test/report.mjs
import fs from "fs";
import * as W from "../src/index.js";
let ok = true; const check = (n, c, x = "") => { console.log((c ? "OK  " : "NG  ") + n + (c ? "" : " " + x)); ok &&= !!c; };
// 時計は、いつ走らせても「今日の昼12時(世界標準時)」から始める(日付の変わり目で結果が変わらないように)
const clock = Date.now, startedAt = clock(), noon = (Math.floor(startedAt / 86400000) + 0.5) * 86400000;
const real = () => noon + (clock() - startedAt); let shift = 0; Date.now = () => real() + shift; const DAY = 86400000;
let fetched = 0; globalThis.fetch = async () => { fetched++; return new Response("{}", { status: 500 }); };
const logs = []; for (const k of ["info", "warn", "error", "debug"]) console[k] = (...a) => logs.push(a.join(" "));
const ns = () => {
  const m = new Map(); let alarm = null;
  const storage = { get: async (k) => m.get(k), put: async (k, v) => { m.set(k, v); }, delete: async (k) => { for (const x of [].concat(k)) m.delete(x); }, getAlarm: async () => alarm, setAlarm: async (t) => { alarm = t; },
    list: async ({ prefix = "", end, limit = 1e9, reverse } = {}) => { const a = [...m].filter(([k]) => k.startsWith(prefix) && (!end || k < end)).sort((x, y) => (x[0] < y[0] ? -1 : 1)); return new Map((reverse ? a.reverse() : a).slice(0, limit)); } };
  const inst = W.Reports ? new W.Reports({ storage }) : null;
  return { m, inst, alarm: () => alarm, idFromName: (n) => n, get: () => ({ fetch: (u, o) => inst.fetch(new Request(u, o)) }) };
};
const mk = () => ({ REPORTS: ns(), REPORT_READ_KEY: "test-read-key-0123456789" });
const call = async (env, path, { body, method = "POST", ip = "203.0.113.9", auth } = {}) => { const r = await W.default.fetch(new Request("https://x" + path, { method, headers: { "cf-connecting-ip": ip, ...(auth ? { authorization: `Bearer ${auth}` } : {}) }, body: body && JSON.stringify(body) }), env); return [r.status, await r.json()]; };
const dev = (n) => "device-" + String(n).padStart(12, "0");
const rep = (n, x = {}) => ({ deviceId: dev(n), kind: "line", reason: "wrong", text: "この文はまちがっています", ...x });

const env = mk();
let [s, d] = await call(env, "/report", { body: rep(1) });
check("報告を受け取る(AIの鍵が無くても受け取れる・AIは呼ばない)", s === 200 && d.ok === true && fetched === 0, JSON.stringify(d));
const saved = [...env.REPORTS.m].filter(([k]) => k.startsWith("r:")).map(([, v]) => JSON.parse(v));
check("残すのは、日時・種類・理由・文だけ(端末の番号とIPは残さない)", saved.length === 1 && JSON.stringify(Object.keys(saved[0]).sort()) === '["at","kind","reason","text"]' && !JSON.stringify([...env.REPORTS.m]).includes(dev(1)) && !JSON.stringify([...env.REPORTS.m]).includes("203.0.113.9"));
for (const [n, b] of [["理由が無い", rep(1, { reason: "" })], ["知らない理由", rep(1, { reason: "zzz" })], ["知らない種類", rep(1, { kind: "zzz" })], ["空の文", rep(1, { text: " " })], ["2,000字より長い文", rep(1, { text: "あ".repeat(2001) })], ["知らない欄(入力など)", rep(1, { input: { name: "x" } })], ["おかしい端末の番号", rep(1, { deviceId: "x" })]])
  check(`${n}は断る`, (await call(env, "/report", { body: b }))[0] === 400);
check("2,000字ちょうどは受け取る", (await call(env, "/report", { body: rep(1, { text: "あ".repeat(2000) }) }))[0] === 200);
const e2 = mk(); let last; for (let i = 0; i < 11; i++) last = await call(e2, "/report", { body: rep(2), ip: "198.51.100." + i });
check("1台につき1日10件まで", last[0] === 429 && last[1].error === "report_limit" && [...e2.REPORTS.m.keys()].filter((k) => k.startsWith("r:")).length === 10);
shift = DAY; check("次の日は、また報告できる", (await call(e2, "/report", { body: rep(2) }))[0] === 200); shift = 0;
const e3 = mk(); for (let i = 0; i < 6; i++) last = await call(e3, "/report", { body: rep(100 + i) });
check("同じ所からの連続の報告は、1分に5件まで", last[0] === 429 && last[1].error === "too_fast");
const e4 = { ...mk(), REPORT_GLOBAL_PER_DAY: "2" }; for (let i = 0; i < 3; i++) last = await call(e4, "/report", { body: rep(200 + i), ip: "192.0.2." + i });
check("全員合わせた1日の件数にも上限がある", last[0] === 429 && last[1].error === "report_full");

{
  const e = { ...mk(), REPORT_GLOBAL_PER_DAY: "300" }; let okN = 0, r; const t0 = shift;
  for (let i = 0; i < 40; i++) { shift = t0 + Math.floor(i / 5) * 60000; r = await call(e, "/report", { body: rep(500 + i), ip: "203.0.113.50" }); if (r[0] === 200) okN++; }
  check("1つの所から番号を変えて送っても、1日30件まで(ほかの人の分を埋めない)", okN === 30 && r[1].error === "report_limit", `(${okN}件)`);
  check("ほかの所からは送れる", (await call(e, "/report", { body: rep(700), ip: "203.0.113.51" }))[0] === 200);
  check("送り元の番号は、そのまま残さない", !JSON.stringify([...e.REPORTS.m]).includes("203.0.113.50"));
  shift = t0;
}
{
  const e = mk(), KEY = "test-read-key-0123456789"; const at = (d, i) => `${new Date(Date.now() - d * DAY).toISOString().slice(0, 19)}.${String(i).padStart(3, "0")}Z`;
  const put = (d, i) => { const a = at(d, i); e.REPORTS.m.set(`r:${a}:id${i}`, JSON.stringify({ at: a, kind: "line", reason: "wrong", text: "t" + i })); };
  for (let i = 0; i < 250; i++) put(1, i); put(31, 1);
  const one = (await call(e, "/reports", { method: "GET", auth: KEY }))[1], two = (await call(e, "/reports?before=" + encodeURIComponent(one.next || ""), { method: "GET", auth: KEY }))[1];
  check("200件より多いときは、続きがあると分かり、続きを読める", one.reports.length === 200 && one.more === true && two.reports.length === 50 && two.more === false && new Set([...one.reports, ...two.reports].map((x) => x.text)).size === 250, `${one.reports.length}/${one.more}/${two.reports.length}`);
  check("消す予約が動かなくても、30日より古い報告は読ませない", ![...one.reports, ...two.reports].some((x) => x.at < at(30, 0)));
}
check("読む合言葉が短い(24文字より少ない)と、だれも読めない", (await call({ ...mk(), REPORT_READ_KEY: "a".repeat(20) }, "/reports", { method: "GET", auth: "a".repeat(20) }))[0] === 404);
check("30日たったら消す予約が入る", Math.abs(env.REPORTS.alarm() - (Date.now() + 30 * DAY)) < 60000);
shift = 20 * DAY; await call(env, "/report", { body: rep(3) }); shift = 30 * DAY + 60000; await env.REPORTS.inst?.alarm();
const left = [...env.REPORTS.m.keys()].filter((k) => k.startsWith("r:"));
check("30日たった報告だけを消し、残りの分の予約を入れ直す", left.length === 1 && env.REPORTS.alarm() > Date.now() + 19 * DAY && env.REPORTS.alarm() < Date.now() + 21 * DAY, `${left.length}`);
shift = 0;

check("読むための鍵が無いと、報告は読めない", (await call(env, "/reports", { method: "GET" }))[0] === 404 && (await call(env, "/reports", { method: "GET", auth: "ちがう".length + "x" }))[0] === 404);
[s, d] = await call(env, "/reports", { method: "GET", auth: "test-read-key-0123456789" });
check("鍵があれば、新しい順に読める", s === 200 && d.reports?.length === 1 && d.reports[0].reason === "wrong");
check("鍵を登録していないときは、だれも読めない(空の鍵でも)", (await call({ REPORTS: env.REPORTS }, "/reports", { method: "GET", auth: "undefined" }))[0] === 404);
check("報告の保存場所が無いときは、安全に止まる", (await call({}, "/report", { body: rep(1) }))[0] === 503);
check("報告の中身をログに出さない", logs.length === 0 && !/console\./.test(fs.readFileSync(new URL("../src/index.js", import.meta.url), "utf8")));
const toml = fs.readFileSync(new URL("../wrangler.toml", import.meta.url), "utf8");
check("wrangler.toml に報告の保存場所があり、入口(worker.js)が外に出している", /name = "REPORTS"/.test(toml) && /new_sqlite_classes = \["Reports"\]/.test(toml) && /Reports/.test(fs.readFileSync(new URL("../src/worker.js", import.meta.url), "utf8")));
console.log(ok ? "\nすべて合格" : "\n不合格あり"); process.exit(ok ? 0 : 1);
