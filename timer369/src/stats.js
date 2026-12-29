// 記録の集計(連続日数・今日の回数・今週のグラフ・書き出し)。test/check_stats.mjs が、いくつもの時間帯で確かめる。
//
// 記録の形:{ s: 始めた時刻, e: 終えた時刻, done: 最後までやり切ったか }(時刻はミリ秒の数。世界共通の時刻)
// 日付は、見るときのスマホの時間帯で決める。夜0時をまたいだ集中は、それぞれの日に分けて足す。
// 「その日に終えた回数」は、終えた時刻の日に数える。
// 1日の長さは 24時間とは限らない(夏時間の国では 23時間・25時間の日がある)ので、日付の計算に 24時間を足し引きしない。

export const MIN_RECORD_MS = 5000; // 途中でやめた分は、5秒より短ければ記録しない(押しまちがい)。完走した分は、最後の区切りが短くても必ず記録する
export const MAX_SESSIONS = 20000; // 保存しておく記録の上限(1日9回で6年分ほど)

const pad = (n) => String(n).padStart(2, "0");
export const dayKey = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
// その日の夜0時(スマホの時間帯)
export const startOfDay = (ms) => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
export const addDays = (ms, n) => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n).getTime(); };

// タイマーから出てきた出来事を、記録に足す
export function applyEvents(sessions, events) {
  let out = sessions;
  for (const ev of events) {
    if (ev.type !== "focus") continue;
    if (!(Number.isFinite(ev.s) && Number.isFinite(ev.e)) || (!ev.done && !ev.completedPart && ev.e - ev.s < MIN_RECORD_MS)) continue;
    if (out === sessions) out = sessions.slice();
    out.push({ s: ev.s, e: ev.e, done: !!ev.done });
  }
  return out.length > MAX_SESSIONS ? out.slice(out.length - MAX_SESSIONS) : out;
}

// 1つの記録を、夜0時の境目で日ごとに分ける
export function splitByDay(s, e) {
  const out = [];
  let a = s;
  for (let guard = 0; a < e && guard < 400; guard++) {
    const next = addDays(startOfDay(a), 1);
    const b = Math.min(e, next);
    out.push({ day: dayKey(a), ms: b - a });
    a = b;
  }
  return out;
}

// 日ごとの合計 { "YYYY-MM-DD": { ms, done } }
export function dailyTotals(sessions) {
  const m = {};
  for (const x of sessions) {
    for (const p of splitByDay(x.s, x.e)) (m[p.day] ||= { ms: 0, done: 0 }).ms += p.ms;
    if (x.done) (m[dayKey(x.e)] ||= { ms: 0, done: 0 }).done += 1;
  }
  return m;
}

export const todayDone = (sessions, now) => dailyTotals(sessions)[dayKey(now)]?.done || 0;
export const todayMs = (sessions, now) => dailyTotals(sessions)[dayKey(now)]?.ms || 0;

// at の日に終えた回数(from より後に終えた分だけ)。1秒ごとに呼ぶので、記録ごとの日付の計算はしない
export function doneOn(sessions, at, from = -Infinity) {
  const a = startOfDay(at), b = addDays(at, 1);
  let n = 0;
  for (const x of sessions) if (x.done && x.e >= a && x.e < b && x.e > from) n++;
  return n;
}

// タイマーに、その日の回数を入れる。today = 画面の「今日の回数」と同じ数、round = そのうち「やり直す」のあとの分(長い休憩までの数)。
// 集中が動いている間は、終わる時刻の日で数える(終えた回数は、終えた日に入るため)
export function withRounds(tm, sessions, now) {
  const at = tm.phase === "focus" && tm.status === "running" ? tm.endsAt : now;
  const from = tm.cycleFrom != null && tm.cycleFrom <= at ? tm.cycleFrom : undefined;
  return { ...tm, today: doneOn(sessions, at), round: doneOn(sessions, at, from) };
}

// 連続日数:1回以上やり切った日が何日続いているか。今日まだなら、昨日までの続きを数える(今日のうちは途切れない)。
export function streak(sessions, now) {
  const m = dailyTotals(sessions);
  const has = (ms) => (m[dayKey(ms)]?.done || 0) > 0;
  let d = startOfDay(now);
  if (!has(d)) d = addDays(d, -1);
  let n = 0;
  while (has(d) && n < 100000) { n++; d = addDays(d, -1); }
  return n;
}

// これまでで一番長い連続日数
export function longestStreak(sessions) {
  const days = Object.entries(dailyTotals(sessions)).filter(([, v]) => v.done > 0).map(([k]) => k).sort();
  let best = 0, cur = 0, prev = null;
  for (const k of days) {
    const [y, mo, d] = k.split("-").map(Number);
    const ms = new Date(y, mo - 1, d).getTime();
    cur = prev != null && dayKey(addDays(prev, 1)) === k ? cur + 1 : 1;
    best = Math.max(best, cur);
    prev = ms;
  }
  return best;
}

// 今週(月曜はじまり)の7日分の集中時間(分)。weekStart: 1=月曜, 0=日曜
export function weekBars(sessions, now, weekStart = 1) {
  const m = dailyTotals(sessions);
  const today = startOfDay(now);
  const back = (new Date(today).getDay() - weekStart + 7) % 7;
  const first = addDays(today, -back);
  const out = [];
  for (let i = 0; i < 7; i++) {
    const d = addDays(first, i);
    const k = dayKey(d);
    out.push({ day: k, weekday: new Date(d).getDay(), minutes: Math.floor((m[k]?.ms || 0) / 60000), done: m[k]?.done || 0, isToday: d === today, future: d > today });
  }
  return out;
}

export function totals(sessions) {
  const m = dailyTotals(sessions);
  let ms = 0, done = 0, bestDay = 0;
  for (const v of Object.values(m)) { ms += v.ms; done += v.done; bestDay = Math.max(bestDay, v.done); }
  return { minutes: Math.floor(ms / 60000), done, bestDay, days: Object.values(m).filter((v) => v.done > 0).length };
}

// 書き出し(CSV)。日時はスマホの時間帯で、時差(+09:00 など)も付ける。
const offset = (d) => { const o = -d.getTimezoneOffset(); const a = Math.abs(o); return `${o >= 0 ? "+" : "-"}${pad(Math.floor(a / 60))}:${pad(a % 60)}`; };
export const localIso = (ms) => { const d = new Date(ms); return `${dayKey(ms)}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}${offset(d)}`; };
export function toCsv(sessions) {
  const rows = ["date,start,end,minutes,completed"];
  for (const x of [...sessions].sort((a, b) => a.s - b.s)) rows.push([dayKey(x.s), localIso(x.s), localIso(x.e), ((x.e - x.s) / 60000).toFixed(1), x.done ? 1 : 0].join(","));
  return rows.join("\n") + "\n";
}

// 保存してあった記録を読み直すとき、壊れたものを外す
export function sanitizeSessions(list) {
  if (!Array.isArray(list)) return [];
  return list.filter((x) => x && Number.isFinite(x.s) && Number.isFinite(x.e) && x.e > x.s && x.e - x.s < 24 * 3600 * 1000)
    .map((x) => ({ s: x.s, e: x.e, done: !!x.done })).slice(-MAX_SESSIONS);
}
