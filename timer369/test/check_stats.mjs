// 記録の集計(日付の境目・時間帯・夏時間)とごほうびを確かめる。 node test/check_stats.mjs
// run_all.mjs が、日本・世界標準時・アメリカ西海岸(夏時間あり)・ロード・ハウ島(30分の夏時間)・+14時間・-11時間 などで何度も走らせる。
import { createHash } from "crypto";
import * as St from "../src/stats.js";
import { unlocked, newlyUnlocked, todayCheer, allRewards, MILESTONES } from "../src/rewards.js";

let ok = true;
const check = (n, c, extra = "") => { console.log((c ? "OK  " : "NG  ") + n + extra); ok &&= !!c; };
const M = 60000;
const L = (y, mo, d, h = 12, mi = 0) => new Date(y, mo - 1, d, h, mi).getTime(); // スマホの時間帯での日時
const sess = (s, min, done = true) => ({ s, e: s + min * M, done });

// --- 日付の境目 ---
const cross = sess(L(2027, 1, 14, 23, 30), 60);
const parts = St.splitByDay(cross.s, cross.e);
check("夜0時をまたいだ集中は、前の日30分・次の日30分に分ける", parts.length === 2 && parts[0].day === "2027-01-14" && parts[0].ms === 30 * M && parts[1].day === "2027-01-15" && parts[1].ms === 30 * M);
const tot = St.dailyTotals([cross]);
check("やり切った回数は、終えた日に数える", tot["2027-01-15"].done === 1 && tot["2027-01-14"].done === 0);
check("大みそかから元日をまたいでも分けられる", St.splitByDay(L(2026, 12, 31, 23, 50), L(2027, 1, 1, 0, 20)).map((p) => p.day).join() === "2026-12-31,2027-01-01");
check("うるう年でない年の2月28日の次は3月1日", St.dayKey(St.addDays(L(2027, 2, 28), 1)) === "2027-03-01" && St.dayKey(St.addDays(L(2028, 2, 28), 1)) === "2028-02-29");

// 夏時間の切り替わり(その時間帯に夏時間がなければ、ふつうの日として確かめるだけ)
for (const [y, mo, d] of [[2027, 3, 14], [2027, 11, 7], [2027, 4, 4], [2027, 10, 3], [2027, 3, 28], [2027, 10, 31]]) {
  const a = L(y, mo, d - 1, 22), b = L(y, mo, d, 6);
  const ps = St.splitByDay(a, b);
  const sum = ps.reduce((x, p) => x + p.ms, 0);
  check(`${y}-${mo}-${d} 前後(夏時間の切り替えがある国も)で、分けた時間の合計が元と同じで、日付が2日分`, sum === b - a && ps.length === 2 && ps[1].day === `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
  // 切り替わる日の夜から次の日へまたぐ集中:その日の分は、本当の夜0時までの長さ(23時間・25時間の日でも)
  const a2 = L(y, mo, d, 22), b2 = L(y, mo, d + 1, 2), ps2 = St.splitByDay(a2, b2);
  check(`${y}-${mo}-${d} の夜からまたぐ集中も、本当の夜0時で分ける`, ps2.length === 2 && ps2[0].ms === L(y, mo, d + 1, 0) - a2 && ps2[1].ms === b2 - L(y, mo, d + 1, 0));
  const days = []; for (let i = 0; i < 3; i++) days.push(St.dayKey(St.addDays(L(y, mo, d - 1, 0, 0), i)));
  check(`${y}-${mo}-${d} 前後で、1日ずつ進めた日付が飛ばない・重ならない`, new Set(days).size === 3 && days[1].endsWith(String(d).padStart(2, "0")));
}

// --- 連続日数 ---
const now = L(2027, 1, 20, 21);
const daysAgo = (n, h = 20) => sess(L(2027, 1, 20 - n, h), 30);
check("今日・昨日・おととい やり切った → 連続3日", St.streak([daysAgo(0), daysAgo(1), daysAgo(2)], now) === 3);
check("今日はまだ・昨日とおとといはやった → 連続2日(今日のうちは途切れない)", St.streak([daysAgo(1), daysAgo(2)], now) === 2);
check("おとといまでで昨日がない → 連続0日", St.streak([daysAgo(2), daysAgo(3)], now) === 0);
check("途中でやめた(やり切っていない)だけの日は数えない", St.streak([{ ...daysAgo(0), done: false }, daysAgo(1)], now) === 1);
check("月をまたいでも続く(1月1日〜12月30日)", St.streak([sess(L(2026, 12, 30), 30), sess(L(2026, 12, 31), 30), sess(L(2027, 1, 1), 30)], L(2027, 1, 1, 22)) === 3);
check("一番長い連続日数", St.longestStreak([sess(L(2026, 12, 30), 30), sess(L(2026, 12, 31), 30), sess(L(2027, 1, 1), 30), sess(L(2027, 1, 5), 30)]) === 3);
check("記録がなければ連続0日", St.streak([], now) === 0 && St.longestStreak([]) === 0);

// --- 今週のグラフ ---
const wk = St.weekBars([sess(L(2027, 1, 18, 9), 30), sess(L(2027, 1, 18, 14), 30), sess(L(2027, 1, 20, 9), 45), sess(L(2027, 1, 17, 9), 99)], now, 1);
check("今週は月曜はじまりの7日(2027-01-18〜24)", wk.length === 7 && wk[0].day === "2027-01-18" && wk[6].day === "2027-01-24" && wk[0].weekday === 1);
check("月曜60分・水曜45分、先週の日曜は入らない", wk[0].minutes === 60 && wk[2].minutes === 45 && wk.reduce((a, b) => a + b.minutes, 0) === 105);
check("今日に印・明日以降は未来の印", wk[2].isToday && !wk[1].isToday && wk[3].future && !wk[2].future);
const wkSun = St.weekBars([], now, 0);
check("英語版は日曜はじまり(2027-01-17〜23)", wkSun[0].day === "2027-01-17" && wkSun[0].weekday === 0);
const wkMon = St.weekBars([], L(2027, 1, 18, 0, 5), 1);
check("月曜の夜0時すぎは、その週の初日", wkMon[0].day === "2027-01-18" && wkMon[0].isToday);
const wkDst = St.weekBars([], L(2027, 3, 17), 1);
check("夏時間の切り替わりの週でも7日がつながっている", wkDst.map((b) => b.day).join() === "2027-03-15,2027-03-16,2027-03-17,2027-03-18,2027-03-19,2027-03-20,2027-03-21");
const wkDst2 = St.weekBars([], L(2027, 11, 3), 1);
check("夏時間が終わる週でも7日がつながっている", wkDst2.map((b) => b.day).join() === "2027-11-01,2027-11-02,2027-11-03,2027-11-04,2027-11-05,2027-11-06,2027-11-07");

// --- 記録に足す ---
const evs = [{ type: "focus", s: 1000, e: 1000 + 30 * M, done: true }, { type: "focus", s: 0, e: 3000, done: false }, { type: "breakDone", at: 5 }, { type: "focus", s: NaN, e: 9 }];
const added = St.applyEvents([], evs);
check("記録に足すのは集中だけ。5秒未満・壊れた値は足さない", added.length === 1 && added[0].done === true);
const cut = (ms, done) => St.applyEvents([], [{ type: "focus", s: 0, e: ms, done }]).length;
check("途中でやめた分は、5秒ちょうどから記録する(4.999秒は押しまちがいとして捨てる)", cut(4999, false) === 0 && cut(5000, false) === 1 && cut(59000, false) === 1);
check("完走した分は、最後の区切りが短くても必ず記録する", cut(1, true) === 1 && cut(4999, true) === 1);
const base = [sess(L(2027, 1, 1), 30)];
check("出来事がなければ、記録はそのまま(同じもの)", St.applyEvents(base, [{ type: "breakDone" }]) === base);
check("今日の回数・今日の時間", St.todayDone([daysAgo(0), daysAgo(0, 9), { ...daysAgo(0, 7), done: false }], now) === 2 && St.todayMs([daysAgo(0)], now) === 30 * M);

// --- 合計・書き出し ---
const tt = St.totals([sess(L(2027, 1, 1), 30), sess(L(2027, 1, 1, 15), 30), sess(L(2027, 1, 2), 15, false)]);
check("合計:2回・75分・一番多い日2回・やり切った日1日", tt.done === 2 && tt.minutes === 75 && tt.bestDay === 2 && tt.days === 1);
const csv = St.toCsv([sess(L(2027, 1, 2, 9, 5), 30, false), sess(L(2027, 1, 1, 23, 50), 30)]);
const lines = csv.trim().split("\n");
check("書き出し:見出し+2行・古い順", lines.length === 3 && lines[0] === "date,start,end,minutes,completed" && lines[1].startsWith("2027-01-01,") && lines[2].endsWith(",30.0,0"));
check("書き出しの日時には時差(+09:00 など)が付いていて、読み直すと元の時刻に戻る",
  lines.slice(1).every((l) => /T\d\d:\d\d:\d\d[+-]\d\d:\d\d$/.test(l.split(",")[1])) && new Date(St.localIso(L(2027, 1, 1, 23, 50))).getTime() === L(2027, 1, 1, 23, 50)
  && new Date(St.localIso(L(2027, 7, 1, 8, 0))).getTime() === L(2027, 7, 1, 8, 0));

// --- 保存した記録の読み直し ---
const dirty = [null, 5, { s: 1, e: 0 }, { s: "a", e: 9 }, { s: 0, e: 25 * 3600 * 1000 }, { s: 10, e: 20000, done: 1, extra: "x" }];
const clean = St.sanitizeSessions(dirty);
check("壊れた記録は外し、正しいものだけ残す", clean.length === 1 && clean[0].done === true && !("extra" in clean[0]) && St.sanitizeSessions("x").length === 0);

// --- ごほうび(369の札) ---
check("札は 3・6・9 にちなむ節目だけ", allRewards().every((r) => /^[369]+$/.test(String(r.n))) && MILESTONES.streak.includes(369));
const three = [sess(L(2027, 1, 20, 8), 30), sess(L(2027, 1, 20, 9), 30), sess(L(2027, 1, 20, 10), 30)];
check("1日に3回で「day_3」の札", unlocked(three).includes("day_3") && !unlocked(three.slice(0, 2)).includes("day_3"));
check("新しく手に入れた札だけを知らせる", newlyUnlocked(three.slice(0, 2), three).join() === "day_3" && newlyUnlocked(three, three).length === 0);
check("3日続けて「streak_3」の札、合わせて9回で「total_9」の札",
  unlocked([daysAgo(0), daysAgo(1), daysAgo(2)]).includes("streak_3") && unlocked(Array.from({ length: 9 }, (_, i) => daysAgo(i % 2, 8 + i))).includes("total_9"));
check("一度手に入れた札は、連続が途切れても消えない", unlocked([sess(L(2026, 12, 1), 30), sess(L(2026, 12, 2), 30), sess(L(2026, 12, 3), 30)]).includes("streak_3"));
check("今日のひとこと:3回目・6回目・ゴール", todayCheer(three, now, 9)?.key === "cheer3" && todayCheer(three.slice(0, 2), now, 9) === null
  && todayCheer(Array.from({ length: 9 }, (_, i) => daysAgo(0, 8 + i)), now, 9)?.key === "cheerGoal" && todayCheer(three, now, 3)?.key === "cheerGoal");

// --- タイマーに渡す、その日の回数 ---
const mix = [sess(L(2027, 1, 19, 23, 40), 30), sess(L(2027, 1, 19, 20), 30), sess(L(2027, 1, 20, 0, 30), 30), sess(L(2027, 1, 20, 9), 30, false), sess(L(2027, 1, 20, 23, 0), 59), sess(L(2027, 1, 20, 23, 30), 30)];
check("doneOn は、画面の「今日の回数」(todayDone)と同じ数になる(0時ちょうども)", [L(2027, 1, 19, 21), L(2027, 1, 20, 0, 0), L(2027, 1, 20, 23, 59), L(2027, 1, 21, 0, 0)].every((n) => St.doneOn(mix, n) === St.todayDone(mix, n)) && St.doneOn(mix, now) === 3);
const rt = (x, n = now) => St.withRounds({ phase: "ready", status: "idle", ...x }, mix, n);
check("withRounds:長い休憩までの回数は、「やり直す」のあとの分だけ", rt({}).today === 3 && rt({}).round === 3 && rt({ cycleFrom: L(2027, 1, 20, 12) }).round === 1 && rt({ cycleFrom: L(2027, 1, 20, 12) }).today === 3);
check("withRounds:時計が戻って、やり直した時刻が先になったら使わない", rt({ cycleFrom: L(2027, 2, 1) }).round === 3);
check("withRounds:集中が動いている間は、終わる日で数える", rt({ phase: "focus", status: "running", endsAt: L(2027, 1, 21, 0, 10) }).round === 1);

// --- 時間帯に左右されない(スマホの時間帯での日時で作った記録なら、どの国でも同じ集計) ---
const h = createHash("sha256");
const big = [];
for (let i = 0; i < 400; i++) big.push(sess(L(2026, 1, 1 + Math.floor(i * 1.3), 8 + (i % 10)), 15 + (i % 40), i % 4 !== 0));
for (let d = 0; d < 400; d += 13) { const n = L(2026, 1, 1 + d, 21); h.update(JSON.stringify([St.streak(big, n), St.weekBars(big, n, 1), St.todayDone(big, n)])); }
h.update(JSON.stringify([St.totals(big), St.longestStreak(big), unlocked(big)]));
console.log("FINGERPRINT " + h.digest("hex"));
console.log(ok ? "\nすべて合格" : "\n不合格あり");
process.exit(ok ? 0 : 1);
