// タイマーの計算を確かめる。 node test/check_timer.mjs
// スリープ・裏に回る・アプリを閉じる・時計を手で変える、のどれでも残り時間と記録がずれないこと。
import { createHash } from "crypto";
import { applyEvents, totals, dailyTotals, dayKey } from "../src/stats.js";
import * as T from "../src/timer.js";

let ok = true;
const check = (n, c, extra = "") => { console.log((c ? "OK  " : "NG  ") + n + extra); ok &&= !!c; };
const R = T.DEFAULT_RHYTHM, M = T.MIN, S = 1000;
const t0 = Date.UTC(2027, 0, 15, 10, 0, 0); // 2027-01-15 19:00 日本時間(どの時間帯でも同じ数)
const focusEvents = (evs) => evs.filter((e) => e.type === "focus");

// 短い一時停止を2回。日付をまたいで再起動しても、休止時間は入れない。
{
  const midnight = new Date(2027, 0, 16).getTime();
  let st = T.start(T.initialState(), R, midnight - 5000, null).state;
  let rows = [];
  const step = res => {
    rows = applyEvents(rows, res.events);
    st = T.sanitizeState(JSON.parse(JSON.stringify(res.state)));
  };
  step(T.pause(st, midnight, null));
  step(T.resume(st, midnight + M, null));
  step(T.pause(st, midnight + M + 4999, null));
  check("完走前の短い区間は仮置き", !rows.length);
  step(T.resume(st, midnight + 2*M, null));
  step(T.tick(st, R, st.endsAt, null));
  step(T.tick(st, R, midnight + 33*M, null));
  const days = dailyTotals(rows);
  check("再起動・連続一時停止で合計30分、完走は1回だけ", totals(rows).done === 1 && totals(rows).minutes === 30);
  check("日付をまたぐと前日に5秒、翌日に残りだけ", days[dayKey(midnight-1)]?.ms === 5000 && days[dayKey(midnight)]?.ms === 30*M-5000);
}

// --- 3・6・9 のリズム ---
check("初期のリズムは 集中30分・休憩6分・3回ごとに18分・1日9回", R.focusMin === 30 && R.breakMin === 6 && R.longBreakMin === 18 && R.longEvery === 3 && R.dailyGoal === 9);
check("休憩の長さ:1・2回目のあとは6分、3回目のあとは18分、6回目・9回目も18分",
  T.breakLenMs(R, 1) === 6 * M && T.breakLenMs(R, 2) === 6 * M && T.breakLenMs(R, 3) === 18 * M && T.breakLenMs(R, 6) === 18 * M && T.breakLenMs(R, 9) === 18 * M && T.breakLenMs(R, 4) === 6 * M);
check("リズムの値は決まった範囲に直す(小さすぎ・大きすぎ・文字・NaN)",
  JSON.stringify(T.clampRhythm({ focusMin: 1, breakMin: 999, longBreakMin: "abc", longEvery: NaN, dailyGoal: 9.6 })) === JSON.stringify({ focusMin: 5, breakMin: 30, longBreakMin: 18, longEvery: 3, dailyGoal: 10 })
  && JSON.stringify(T.clampRhythm(null)) === JSON.stringify(R));

// --- 開始・残り時間 ---
let { state: s } = T.start(T.initialState(), R, t0, 0);
check("開始すると集中30分が始まる", s.phase === "focus" && s.status === "running" && T.remainingMs(s, t0) === 30 * M);
check("10分後の残りは20分", T.remainingMs(s, t0 + 10 * M) === 20 * M);
check("進み具合は 1/3", Math.abs(T.progress(s, t0 + 10 * M) - 1 / 3) < 1e-9);
check("残りは 0 より小さくならない", T.remainingMs(s, t0 + 99 * M) === 0);

// --- 1秒ごとの tick を1800回(画面を開いたまま30分) ---
let st = s, evs = [];
for (let i = 1; i <= 1800; i++) { const r = T.tick(st, R, t0 + i * S, i * S); st = r.state; evs.push(...r.events); }
check("画面を開いたまま30分たつと、集中1回が記録され、6分の休憩が始まる",
  st.phase === "break" && st.round === 1 && T.remainingMs(st, t0 + 1800 * S) === 6 * M
  && focusEvents(evs).length === 1 && focusEvents(evs)[0].s === t0 && focusEvents(evs)[0].e === t0 + 30 * M && focusEvents(evs)[0].done === true);
check("時計のずれの直し(clockAdjusted)は起きていない", !evs.some((e) => e.type === "clockAdjusted"));

// --- スリープ・裏に回る(JavaScript が止まる。経過時間 mono も止まる) ---
({ state: s } = T.start(T.initialState(), R, t0, 1000));
let a = T.tick(s, R, t0 + 5 * S, 6000).state;
a = T.suspend(a); // 画面が消えた
// 12分後に戻る。iPhone の経過時間(mono)はスリープ中に進まないので、ほとんど増えていない
let b = T.tick(a, R, t0 + 5 * S + 12 * M, 6500);
check("スリープから12分後に戻ると、残りは 30分−12分5秒(時計どおり)", T.remainingMs(b.state, t0 + 5 * S + 12 * M) === 30 * M - 12 * M - 5 * S && !b.events.length);
// suspend を呼び忘れても、mono の差が 5 秒を超えたら mono を信じない
let a2 = T.tick(s, R, t0 + 5 * S, 6000).state;
let b2 = T.tick(a2, R, t0 + 5 * S + 12 * M, 6000 + 20 * S);
check("止まっていた間の経過時間(mono)が当てにならないときは、時計を使う", T.remainingMs(b2.state, t0 + 5 * S + 12 * M) === 18 * M - 5 * S && !b2.events.length);

// 裏に回っている間に集中も休憩も終わった(アプリを閉じて1時間後に開いた)
({ state: s } = T.start(T.initialState(), R, t0, null));
let c = T.tick(T.suspend(s), R, t0 + 60 * M, null);
const fe = focusEvents(c.events);
check("1時間後に開くと:集中1回(本当に終わった時刻で記録)→ 休憩も終わり → 次の集中を待つ",
  c.state.phase === "ready" && c.state.status === "idle" && c.state.round === 1 && fe.length === 1 && fe[0].e === t0 + 30 * M && fe[0].done
  && c.events.some((e) => e.type === "breakDone" && e.at === t0 + 36 * M));
check("休憩のあと、勝手に次の集中は始まらない(いない間の時間を集中として数えない)", !c.events.some((e) => e.type === "focus" && e.s >= t0 + 36 * M));
// 集中は終わったが休憩はまだ途中
let c2 = T.tick(T.suspend(s), R, t0 + 33 * M, null);
check("33分後に開くと:休憩の残りは3分", c2.state.phase === "break" && T.remainingMs(c2.state, t0 + 33 * M) === 3 * M);

// 3回目のあとは長い休憩
let x = T.initialState(), round3 = null;
for (let i = 0; i < 3; i++) {
  const base = t0 + i * 40 * M;
  x = T.start(x, R, base, null).state;
  const r = T.tick(x, R, base + 30 * M, null); x = r.state;
  if (i === 2) round3 = x;
  x = T.skip(x, R, base + 31 * M, null).state; // 休憩をとばして次へ
}
check("3回目の集中のあとは18分の長い休憩", round3.phase === "break" && round3.round === 3 && round3.phaseLen === 18 * M);

// --- 一時停止・再開 ---
({ state: s } = T.start(T.initialState(), R, t0, null));
let p = T.pause(s, t0 + 10 * M, null);
check("10分で一時停止:残り20分のまま止まる。ここまでの10分は記録に入る(やり切りではない)",
  p.state.status === "paused" && T.remainingMs(p.state, t0 + 50 * M) === 20 * M && focusEvents(p.events)[0].e - focusEvents(p.events)[0].s === 10 * M && !focusEvents(p.events)[0].done);
let q = T.tick(p.state, R, t0 + 500 * M, null);
check("一時停止中は、何時間たっても終わらない", q.state.status === "paused" && !q.events.length);
let rs = T.resume(q.state, t0 + 500 * M, null);
check("再開すると残り20分から", T.remainingMs(rs.state, t0 + 500 * M) === 20 * M && rs.state.segStart === t0 + 500 * M);
let fin = T.tick(rs.state, R, t0 + 520 * M, null);
const ff = focusEvents(fin.events)[0];
check("再開後に終わると、再開からの20分がやり切りとして記録され、合計30分になる", ff.done && ff.e - ff.s === 20 * M && fin.state.round === 1);
check("一時停止中に時計が戻っても、残りは変わらない", T.remainingMs(T.tick(p.state, R, t0 - 5 * 60 * M, null).state, t0) === 20 * M);

// --- とばす・やり直す ---
({ state: s } = T.start(T.initialState(), R, t0, null));
let sk = T.skip(s, R, t0 + 7 * M, null);
check("集中をとばすと:回数は増えず、6分の休憩へ。7分は記録(やり切りではない)",
  sk.state.phase === "break" && sk.state.round === 0 && sk.state.phaseLen === 6 * M && focusEvents(sk.events)[0].e - focusEvents(sk.events)[0].s === 7 * M && !focusEvents(sk.events)[0].done);
const rnd3 = { ...T.start({ ...T.initialState(), round: 3 }, R, t0, null).state };
check("3回終えた後の4回目をとばしても、長い休憩にはならない", T.skip(rnd3, R, t0 + M, null).state.phaseLen === 6 * M);
let sk2 = T.skip(sk.state, R, t0 + 8 * M, null);
check("休憩をとばすと、次の集中を待つ状態へ", sk2.state.phase === "ready" && sk2.state.status === "idle");
let early = T.start(sk.state, R, t0 + 9 * M, null);
check("休憩中に「集中する」を押すと、すぐ集中が始まる", early.state.phase === "focus" && T.remainingMs(early.state, t0 + 9 * M) === 30 * M);
let rst = T.reset({ ...s, round: 2 }, t0 + 4 * M, null);
check("やり直すと、回数0・待つ状態へ。途中の4分は記録に残る", rst.state.phase === "ready" && rst.state.round === 0 && focusEvents(rst.events)[0].e - focusEvents(rst.events)[0].s === 4 * M);
check("待っている状態で一時停止・再開・とばすを押しても何も起きない",
  T.pause(T.initialState(), t0).events.length === 0 && T.resume(T.initialState(), t0).state.status === "idle" && T.skip(T.initialState(), R, t0).state.phase === "ready");
check("集中中にもう一度「開始」を押しても、やり直しにならない", T.start(s, R, t0 + 5 * M, null).state.endsAt === s.endsAt);

// --- 時計を手で変えた ---
// 画面を開いている間に、時計を1時間進めた
({ state: s } = T.start(T.initialState(), R, t0, 0));
let k = T.tick(s, R, t0 + 1 * S, 1 * S).state;
let j = T.tick(k, R, t0 + 2 * S + 3600 * S, 2 * S);
check("画面を開いている間に時計を1時間進めても、集中は終わらない(残り 30分−2秒)",
  j.state.phase === "focus" && T.remainingMs(j.state, t0 + 2 * S + 3600 * S) === 30 * M - 2 * S && j.events.some((e) => e.type === "clockAdjusted" && e.by === 3600 * S));
// 時計を1時間戻した
let j2 = T.tick(k, R, t0 + 2 * S - 3600 * S, 2 * S);
check("画面を開いている間に時計を1時間戻しても、残りは 30分−2秒", T.remainingMs(j2.state, t0 + 2 * S - 3600 * S) === 30 * M - 2 * S);
// 直したあと、そのまま最後まで進めると、記録の長さは30分ちょうど
let w = j.state, wall = t0 + 2 * S + 3600 * S, mono = 2 * S, all = [];
for (let i = 0; i < 1800; i++) { wall += S; mono += S; const r = T.tick(w, R, wall, mono); w = r.state; all.push(...r.events); }
const f2 = focusEvents(all)[0];
check("時計を進めた後も、集中の記録はちょうど30分", f2 && f2.done && f2.e - f2.s === 30 * M);
// アプリを閉じている間に時計を戻された
({ state: s } = T.start(T.initialState(), R, t0, null));
let back = T.tick(T.suspend(T.tick(s, R, t0 + 10 * M, null).state), R, t0 + 10 * M - 3 * 3600 * S, null);
check("閉じている間に時計を3時間戻されても、残りは20分のまま(増えも減りもしない)", T.remainingMs(back.state, t0 + 10 * M - 3 * 3600 * S) === 20 * M);
// 小さなずれ(1秒)は直さない
let tiny = T.tick(k, R, t0 + 2 * S + 1500, 2 * S);
check("1.5秒ほどのずれは直さない(ふつうの揺れ)", !tiny.events.some((e) => e.type === "clockAdjusted"));

// --- 保存した状態の読み直し ---
check("壊れた保存データは、待つ状態に戻す", T.sanitizeState(null).phase === "ready" && T.sanitizeState({ phase: "focus", status: "running" }).status === "idle" && T.sanitizeState("x").status === "idle");
const saved = JSON.parse(JSON.stringify(T.tick(T.start(T.initialState(), R, t0, 5).state, R, t0 + S, 6).state));
const loaded = T.sanitizeState(saved);
check("正しい保存データはそのまま読める(経過時間 mono は引き継がない)", loaded.endsAt === saved.endsAt && loaded.phase === "focus" && loaded.monoOk === false && loaded.lastMono === null);
check("保存して読み直したあと、閉じていた間の分を片づけられる", T.tick(loaded, R, t0 + 31 * M, 1).events.some((e) => e.type === "focusDone"));

// --- 時間帯に左右されない(run_all.mjs が時間帯を変えて、この指紋を比べる) ---
const h = createHash("sha256");
let z = T.initialState(), zt = t0;
for (let i = 0; i < 300; i++) {
  const op = i % 7;
  zt += ((i * 7919) % 1800) * S;
  const r = op === 0 ? T.start(z, R, zt, null) : op === 1 ? T.pause(z, zt, null) : op === 2 ? T.resume(z, zt, null) : op === 3 ? T.skip(z, R, zt, null) : T.tick(z, R, zt, null);
  z = r.state; h.update(JSON.stringify(r));
}
console.log("FINGERPRINT " + h.digest("hex"));
console.log(ok ? "\nすべて合格" : "\n不合格あり");
process.exit(ok ? 0 : 1);
