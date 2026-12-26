// タイマーの計算(画面やスマホの部品を使わない、ただの計算)。test/check_timer.mjs が細かく確かめる。
//
// 時間の数え方の決まり
// ・残り時間は「終わる時刻(endsAt)− いまの時刻」で出す。1秒ごとに数を減らす方式にはしない。
//   こうすると、アプリが裏に回ったり、画面が消えて JavaScript が止まっていても、戻ったときに正しい残りが出る。
// ・裏に回っている間に終わった集中・休憩は、戻ったとき(tick)に、本当に終わった時刻で順番に片づける。
// ・スマホの時計が手で変えられたとき:
//   - 画面を開いている間は、1秒ごとの tick で「時計の進み」と「経過時間(mono)」を比べ、ずれた分だけ終わる時刻を動かす。
//     (裏に回ってから止まるまでの数秒も、経過時間は渡さない。止まっていた時間を「時計が変えられた」とまちがえるため)
//   - 裏に回っていた・アプリを閉じていたときは経過時間が使えないので、時計が戻った場合だけ「その間は時間が進まなかった」とみなす。
//     (時計を先へ進められた場合は、iPhone のお知らせと同じく時計に合わせる。記録が多めに付くことがある。)
// 時刻はすべてミリ秒の数。ここでは日付や時間帯(タイムゾーン)を一切使わない。

import { MIN_RECORD_MS } from "./stats.js";

export const MIN = 60 * 1000;
export const JUMP_TOL = 2000;      // これより大きいずれを「時計が変えられた」とみなす(ミリ秒)
export const MONO_MAX_GAP = 5000;  // 経過時間(mono)を信じるのは、前の tick から 5 秒以内のときだけ

// 3・6・9 のリズム(2026-12-20 依頼の例どおり):集中30分 → 休憩6分。3回ごとに長い休憩(6×3=18分)。1日9回でゴール。
export const DEFAULT_RHYTHM = Object.freeze({ focusMin: 30, breakMin: 6, longBreakMin: 18, longEvery: 3, dailyGoal: 9 });
export const RHYTHM_LIMITS = Object.freeze({
  focusMin: [5, 120], breakMin: [1, 30], longBreakMin: [1, 60], longEvery: [2, 9], dailyGoal: [1, 20],
});

// 設定の値を、決まった範囲の整数に直す(壊れた値・文字・NaN は初期値に戻す)
export function clampRhythm(r) {
  const out = {};
  for (const k of Object.keys(DEFAULT_RHYTHM)) {
    const [lo, hi] = RHYTHM_LIMITS[k];
    const v = Math.round(Number(r?.[k]));
    out[k] = Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : DEFAULT_RHYTHM[k];
  }
  return out;
}

// 次の休憩の長さ(round = これまでに終えた集中の回数。終えた直後の値で呼ぶ)
export const breakLenMs = (r, round) => (round > 0 && round % r.longEvery === 0 ? r.longBreakMin : r.breakMin) * MIN;
export const focusLenMs = (r) => r.focusMin * MIN;

// phase: "ready"(次の集中を待っている)/"focus"(集中)/"break"(休憩)
// today: その日に終えた回数/round: そのうち、長い休憩までの数え。どちらも画面側が、記録から数えて入れる(src/stats.js の withRounds)
// cycleFrom: 最後に「やり直す」を押した時刻(長い休憩までの数えは、そのあとの分だけ)
// status: "idle"(止まっている)/"running"(動いている)/"paused"(一時停止)
export function initialState() {
  return { phase: "ready", status: "idle", round: 0, today: 0, cycleFrom: null, endsAt: null, remaining: null, phaseLen: null, segStart: null, lastWall: null, lastMono: null, monoOk: false };
}

const stamp = (st, wall, mono) => ({ ...st, lastWall: wall, lastMono: mono ?? null, monoOk: mono != null });

// 残りのミリ秒(0 未満にはしない)
export function remainingMs(st, now) {
  if (st.status === "running") return Math.max(0, st.endsAt - now);
  if (st.status === "paused") return Math.max(0, st.remaining);
  return null;
}

// 進み具合(0〜1)
export function progress(st, now) {
  const rem = remainingMs(st, now);
  if (rem == null || !st.phaseLen) return 0;
  return Math.min(1, Math.max(0, 1 - rem / st.phaseLen));
}

// 集中を始める(待っているとき・休憩中のどちらからでも)
export function start(st, r, wall, mono) {
  const ev = [];
  if (st.phase === "focus") return { state: st, events: ev };
  if (st.phase === "break") ev.push({ type: "breakSkipped", at: wall });
  const len = focusLenMs(r);
  return { state: stamp({ ...st, phase: "focus", status: "running", endsAt: wall + len, remaining: null, phaseLen: len, segStart: wall }, wall, mono), events: ev };
}

export function pause(st, wall, mono) {
  const ev = [];
  if (st.status !== "running") return { state: st, events: ev };
  const rem = Math.max(0, st.endsAt - wall);
  // 5秒ちょうどを含む短い区間は、この回を完走したときだけ記録する。
  // 再開までの待ち時間を含めず、日付をまたぐ場合も元の区間に付ける。
  let pending = st.pending ?? [];
  if (st.phase === "focus" && wall > st.segStart) {
    const part = { s: st.segStart, e: wall };
    if (wall - st.segStart <= MIN_RECORD_MS) pending = [...pending, part];
    else ev.push({ type: "focus", ...part, done: false });
  }
  return { state: stamp({ ...st, pending, status: "paused", remaining: rem, endsAt: null, segStart: null }, wall, mono), events: ev };
}

export function resume(st, wall, mono) {
  if (st.status !== "paused") return { state: st, events: [] };
  return { state: stamp({ ...st, status: "running", endsAt: wall + st.remaining, remaining: null, segStart: st.phase === "focus" ? wall : null }, wall, mono), events: [] };
}

// とばす:集中中なら(数に入れずに)休憩へ。休憩中なら、次の集中を待つ状態へ。
export function skip(st, r, wall, mono) {
  const ev = [];
  if (st.phase === "focus") {
    if (st.status === "running") ev.push({ type: "focus", s: st.segStart, e: wall, done: false });
    const len = r.breakMin * MIN; // 集中を終えていないので、回数は増やさず、ふつうの休憩にする
    return { state: stamp({ ...st, pending: [], phase: "break", status: "running", endsAt: wall + len, remaining: null, phaseLen: len, segStart: null }, wall, mono), events: ev };
  }
  if (st.phase === "break") {
    ev.push({ type: "breakSkipped", at: wall });
    return { state: stamp({ ...st, phase: "ready", status: "idle", endsAt: null, remaining: null, phaseLen: null, segStart: null }, wall, mono), events: ev };
  }
  return { state: st, events: ev };
}

// はじめからやり直す(長い休憩までの回数も 0 に戻す)。集中の途中なら、そこまでの時間は記録に残す。
export function reset(st, wall, mono) {
  const ev = [];
  if (st.phase === "focus" && st.status === "running") ev.push({ type: "focus", s: st.segStart, e: wall, done: false });
  return { state: stamp({ ...initialState(), today: st.today, cycleFrom: wall }, wall, mono), events: ev };
}

// ボタンを押したとき:先に tick で「もう終わっていた分」を片づけてから、押した動き(fn)をする。
// 終わった直後(画面はまだ集中のまま)に押したときは、やり切った1回を守るため、押した分は無かったことにする。
// ただし「開始」(休憩を切り上げて次へ)は、休憩がちょうど終わっていてもそのまま始める。
export function press(st, r, wall, mono, fn) {
  const a = tick(st, r, wall, mono);
  if (a.state.phase !== st.phase && fn !== start) return a;
  const b = fn(a.state, r, wall, mono);
  return { state: b.state, events: [...a.events, ...b.events] };
}

// 裏に回る・画面が消えるときに呼ぶ(経過時間 mono が当てにならなくなるため)
export function suspend(st) {
  return { ...st, monoOk: false };
}

// 1秒ごと・画面に戻ったとき・起動したときに呼ぶ。時計のずれを直し、終わった集中・休憩を片づける。
export function tick(st, r, wall, mono) {
  const ev = [];
  let s = { ...st };
  if (s.lastWall != null) {
    const dw = wall - s.lastWall;
    let shift = 0;
    if (s.monoOk && mono != null && s.lastMono != null) {
      const dm = mono - s.lastMono;
      if (dm >= 0 && dm <= MONO_MAX_GAP && Math.abs(dw - dm) > JUMP_TOL) shift = dw - dm;
    }
    if (!shift && dw < -JUMP_TOL) shift = dw; // 時計が戻った:その間は時間が進まなかったとみなす
    if (shift && s.status === "running") {
      s.endsAt += shift;
      if (s.segStart != null) s.segStart += shift;
      ev.push({ type: "clockAdjusted", by: shift });
    }
  }
  // 終わったものを、終わった時刻の順に片づける
  for (let guard = 0; s.status === "running" && s.endsAt <= wall && guard < 10; guard++) {
    const end = s.endsAt;
    if (s.phase === "focus") {
      for (const part of s.pending ?? []) {
        ev.push({ type: "focus", s: part.s, e: part.e, done: false, completedPart: true });
      }
      s.pending = [];
      ev.push({ type: "focus", s: s.segStart, e: end, done: true });
      const round = s.round + 1;
      const len = breakLenMs(r, round);
      ev.push({ type: "focusDone", at: end, round, today: s.today + 1 });
      s = { ...s, round, today: s.today + 1, phase: "break", status: "running", endsAt: end + len, phaseLen: len, segStart: null };
    } else {
      ev.push({ type: "breakDone", at: end });
      s = { ...s, phase: "ready", status: "idle", endsAt: null, remaining: null, phaseLen: null, segStart: null };
    }
  }
  return { state: stamp(s, wall, mono), events: ev };
}

// 保存してあった状態を読み直すとき、壊れていたら安全な形に直す
export function sanitizeState(x) {
  const base = initialState();
  if (!x || typeof x !== "object") return base;
  const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : null);
  const phase = ["ready", "focus", "break"].includes(x.phase) ? x.phase : "ready";
  const status = ["idle", "running", "paused"].includes(x.status) ? x.status : "idle";
  const s = { ...base, phase, status, round: Math.max(0, Math.floor(num(x.round) ?? 0)), today: Math.max(0, Math.floor(num(x.today) ?? 0)), cycleFrom: num(x.cycleFrom), endsAt: num(x.endsAt), remaining: num(x.remaining),
    phaseLen: num(x.phaseLen), segStart: num(x.segStart), lastWall: num(x.lastWall), lastMono: null, monoOk: false };
  const okRun = status === "running" && phase !== "ready" && s.endsAt != null && s.phaseLen != null && (phase !== "focus" || s.segStart != null);
  const okPause = status === "paused" && phase !== "ready" && s.remaining != null && s.phaseLen != null;
  if (phase === "focus" && (okRun || okPause) && Array.isArray(x.pending)) {
    let available = s.phaseLen - (okPause ? s.remaining : s.endsAt - s.segStart);
    s.pending = [];
    for (const part of x.pending) {
      const a = num(part?.s), b = num(part?.e);
      if (a == null || b == null || a >= b || b - a > MIN_RECORD_MS || b - a > available) continue;
      s.pending.push({ s: a, e: b });
      available -= b - a;
    }
  }
  const okIdle = status === "idle" && phase === "ready";
  return okRun || okPause || okIdle ? s : { ...base, round: s.round, today: s.today, cycleFrom: s.cycleFrom, lastWall: s.lastWall };
}
