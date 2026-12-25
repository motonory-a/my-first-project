// 保存の順番と、時計だけの保存を、偽物の保存場所で確かめる。 node test/check_store.mjs
import { createStore, BAK_KEY, CLOCK_KEY } from "../src/store.js";
import { parseSaved, serialize, STORAGE_KEY } from "../src/persist.js";
import * as T from "../src/timer.js";

let ok = true;
const check = (n, c, extra = "") => { console.log((c ? "OK  " : "NG  ") + n + (c ? "" : " " + extra)); ok &&= !!c; };
const t0 = Date.UTC(2027, 0, 14, 12, 0, 0);
const rec = (n) => Array.from({ length: n }, (_, i) => ({ s: t0 + i * 1e6, e: t0 + i * 1e6 + 6e5, done: true }));
// 書くのに時間のかかる保存場所。gates に入れた分だけ、書き込みを1つずつ待たせる
function slow() {
  const disk = new Map(), s = { disk, now: 0, most: 0, gates: [], writes: [], failKey: null };
  s.getItem = async (k) => disk.get(k) ?? null;
  s.setItem = async (k, v) => { s.now++; s.most = Math.max(s.most, s.now); const g = s.gates.shift(); if (g) await g; s.now--; if (s.failKey === k) throw new Error("full"); disk.set(k, v); s.writes.push(k); };
  s.removeItem = async (k) => { disk.delete(k); };
  s.count = (k = STORAGE_KEY) => JSON.parse(disk.get(k)).sessions.length;
  return s;
}
const base = { ...parseSaved(null) };
const running = T.start(T.initialState(), T.DEFAULT_RHYTHM, t0, null).state;

// 同時の保存:古い保存が遅れて終わっても、新しい記録を上書きしない
let s = slow(), store = createStore(s); await store.load();
let open; s.gates.push(new Promise((r) => (open = r)));
const all = [store.save({ ...base, sessions: rec(1) }), store.save({ ...base, sessions: rec(2) }), store.save({ ...base, sessions: rec(3) })];
await new Promise((r) => setTimeout(r, 5)); open();
const res = await Promise.all(all);
check("続けて3回保存し、最初の保存が遅れても、最後の記録(3件)が残る", s.count() === 3 && s.count(BAK_KEY) === 3, `本体${s.count()} 控え${s.count(BAK_KEY)}`);
check("保存は1つずつ行い、同時に走らない。全部「書けた」と返す", s.most === 1 && res.every((x) => x === true), `同時${s.most}`);
check("待っている間の古い分(2件)は飛ばす", s.writes.filter((k) => k === STORAGE_KEY).length === 2);
s.gates.push(new Promise((r) => (open = r)));
const q = [store.save({ ...base, sessions: rec(4) }), store.save({ ...base, sessions: rec(5) }), store.save({ ...base, sessions: rec(5), timer: running }, { light: true })];
await new Promise((r) => setTimeout(r, 5)); open(); await Promise.all(q);
check("待っている記録の保存を、時計だけの保存で置きかえても、記録は書く", s.count() === 5);

// 時計だけの保存
s = slow(); store = createStore(s); await store.load();
const d = { ...base, sessions: rec(3), timer: running };
await store.save(d); s.writes.length = 0;
await store.save({ ...d, timer: { ...running, lastWall: t0 + 5000 } }, { light: true });
check("時計だけの保存は、記録を書き直さない", s.writes.join() === CLOCK_KEY, s.writes.join());
let r = await createStore(s).load();
check("読むときは、新しい時計を使う", r.from === "main" && r.data.timer.lastWall === t0 + 5000 && r.data.sessions.length === 3);
const staleClock = s.disk.get(CLOCK_KEY);
await store.save({ ...d, timer: T.pause(running, t0 + 9000, null).state });
r = await createStore(s).load();
check("そのあと全部を保存したら、前の時計は使わない(止めたのに動き出さない)", r.data.timer.status === "paused");
s.disk.set(CLOCK_KEY, "{");
check("時計の保存がこわれていても、記録と時計は本体から読める", (r = await createStore(s).load()).from === "main" && r.data.timer.status === "paused" && r.data.sessions.length === 3);
s.disk.set(CLOCK_KEY, staleClock); s.disk.set(STORAGE_KEY, serialize({ ...d, sessions: rec(3) }));
check("前の版の保存(印なし)でも、そのまま読める。合わない時計は使わない", (r = await createStore(s).load()).from === "main" && r.data.timer.lastWall === t0);
s = slow(); store = createStore(s); await store.load(); await store.save({ ...d, sessions: rec(1) });
s.failKey = BAK_KEY; const ng = await store.save(d); s.failKey = null;
await store.save(d, { light: true });
check("控えを書けなかったあとは、次の保存で控えまで書き直す", ng === false && s.count(BAK_KEY) === 3);
console.log(ok ? "\nすべて合格" : "\n不合格あり");
process.exit(ok ? 0 : 1);
