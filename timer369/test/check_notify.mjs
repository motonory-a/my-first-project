// お知らせの予約と取り消しを、偽物の expo-notifications で確かめる。 node test/check_notify.mjs
import fs from "fs";
import * as T from "../src/timer.js";
import { planNotifications, syncNotifications, ringFor, IDS } from "../src/notify_core.js";

let ok = true;
const check = (n, c, extra = "") => { console.log((c ? "OK  " : "NG  ") + n + extra); ok &&= !!c; };
const R = T.DEFAULT_RHYTHM, M = T.MIN;
const t0 = Date.UTC(2027, 1, 1, 12, 0, 0);

// 偽物の通知の仕組み:予約の一覧を持つだけ
function fakeApi() {
  const q = new Map();
  return {
    q,
    async scheduleNotificationAsync({ identifier, content, trigger }) { q.set(identifier, { content, at: trigger.date.getTime(), type: trigger.type }); return identifier; },
    async cancelScheduledNotificationAsync(id) { q.delete(id); },
  };
}
const ON = { enabled: true, granted: true };
const sync = (api, st, now, lang = "ja", flags = ON) => syncNotifications(api, planNotifications(st, R, now, lang), flags);

const api = fakeApi();
let s = T.start(T.initialState(), R, t0, null).state;
await sync(api, s, t0);
check("開始すると、集中の終わり(30分後)と休憩の終わり(36分後)の2件を予約",
  api.q.size === 2 && api.q.get(IDS.focusEnd).at === t0 + 30 * M && api.q.get(IDS.breakEnd).at === t0 + 36 * M);
check("予約は日時を決めた形(date)", [...api.q.values()].every((v) => v.type === "date"));
check("お知らせの文が日本語で、休憩の分数が入る", api.q.get(IDS.focusEnd).content.body.includes("6分") && api.q.get(IDS.focusEnd).content.title.length > 0);

s = T.pause(s, t0 + 10 * M, null).state;
await sync(api, s, t0 + 10 * M);
check("一時停止すると、予約は全部取り消される", api.q.size === 0);

s = T.resume(s, t0 + 20 * M, null).state;
await sync(api, s, t0 + 20 * M);
check("再開すると、残り20分に合わせて予約し直す(40分後・46分後)", api.q.get(IDS.focusEnd).at === t0 + 40 * M && api.q.get(IDS.breakEnd).at === t0 + 46 * M && api.q.size === 2);

s = T.skip(s, R, t0 + 25 * M, null).state;
await sync(api, s, t0 + 25 * M);
check("集中をとばすと、集中の終わりの予約は消え、休憩の終わりだけ残る", !api.q.has(IDS.focusEnd) && api.q.get(IDS.breakEnd).at === t0 + 31 * M);

s = T.skip(s, R, t0 + 26 * M, null).state;
await sync(api, s, t0 + 26 * M);
check("休憩もとばすと、予約は0件", api.q.size === 0);

s = T.start(s, R, t0 + 27 * M, null).state;
await sync(api, s, t0 + 27 * M);
s = T.reset(s, t0 + 28 * M, null).state;
await sync(api, s, t0 + 28 * M);
check("やり直すと、予約は0件", api.q.size === 0);

// 3回目のあとの長い休憩
let r3 = T.start({ ...T.initialState(), round: 2 }, R, t0, null).state;
await sync(api, r3, t0);
check("3回目の集中中は、休憩の終わりを18分の長い休憩で予約", api.q.get(IDS.breakEnd).at === t0 + 48 * M && api.q.get(IDS.focusEnd).content.body.includes("18分"));

// 同じ予約を何度入れ直しても、増えない
for (let i = 0; i < 5; i++) await sync(api, r3, t0 + i * 1000);
check("何度入れ直しても、予約は2件のまま(重ならない)", api.q.size === 2);

// オフ・許可なし
await sync(api, r3, t0, "ja", { enabled: false, granted: true });
check("お知らせをオフにすると、予約は0件(前の予約も消す)", api.q.size === 0);
await sync(api, r3, t0, "ja", ON);
await sync(api, r3, t0, "ja", { enabled: true, granted: false });
check("許可がないときも、前の予約を消して何も入れない", api.q.size === 0);

// 過去の時刻は入れない(休憩中:集中の終わりは入れない)
const inBreak = T.tick(T.start(T.initialState(), R, t0, null).state, R, t0 + 31 * M, null).state;
const plan = planNotifications(inBreak, R, t0 + 31 * M, "ja");
check("休憩中の予約は休憩の終わり1件だけ(過去の時刻は入れない)", plan.length === 1 && plan[0].id === IDS.breakEnd && plan[0].at === t0 + 36 * M);
check("止まっている・一時停止中は予約しない", planNotifications(T.initialState(), R, t0, "ja").length === 0 && planNotifications(T.pause(T.start(T.initialState(), R, t0, null).state, t0 + M, null).state, R, t0 + M, "ja").length === 0);
check("終わりの時刻を過ぎた予約は作らない", planNotifications(T.start(T.initialState(), R, t0, null).state, R, t0 + 40 * M, "ja").length === 0);

// 英語
const en = planNotifications(T.start(T.initialState(), R, t0, null).state, R, t0, "en");
check("英語のお知らせ文がある(日本語の文字が入っていない)", en.length === 2 && en.every((p) => !/[\u3040-\u30ff\u4e00-\u9fff]/.test(p.title + p.body)) && en[0].body.includes("6-minute"));

// 取り消しが失敗しても、予約は続ける
const flaky = fakeApi(); flaky.cancelScheduledNotificationAsync = async () => { throw new Error("x"); };
const done = await syncNotifications(flaky, planNotifications(T.start(T.initialState(), R, t0, null).state, R, t0, "ja"), ON);
check("取り消しで失敗が起きても止まらない", done.length === 2);

// 1件の予約が失敗しても、もう1件は入る
const half = fakeApi(); const orig = half.scheduleNotificationAsync; half.scheduleNotificationAsync = async (x) => { if (x.identifier === IDS.focusEnd) throw new Error("x"); return orig(x); };
const doneHalf = await syncNotifications(half, planNotifications(T.start(T.initialState(), R, t0, null).state, R, t0, "ja"), ON);
check("片方の予約が失敗しても、もう片方は入る", doneHalf.join() === IDS.breakEnd && half.q.size === 1);
// 終わって間もないときだけ、その場で鳴らす対象になる
const endEv = [{ type: "focus", s: t0, e: t0 + 30 * M, done: true }, { type: "focusDone", at: t0 + 30 * M, round: 3, today: 7 }];
check("終わって5秒以内なら鳴らす対象。長い休憩の分数も正しい", ringFor(endEv, R, t0 + 30 * M + 900, "ja")?.id === IDS.focusEnd && ringFor(endEv, R, t0 + 30 * M + 900, "ja").body.includes("18分") && ringFor(endEv, R, t0 + 30 * M + 900, "ja").body.startsWith("7回目"));
check("ずっと前に終わった分・とばした分は、鳴らす対象にしない", ringFor(endEv, R, t0 + 40 * M, "ja") === null && ringFor([{ type: "breakSkipped", at: t0 }], R, t0, "ja") === null && ringFor([], R, t0, "ja") === null);

// 画面側の約束:起動直後に許可を聞かない・状態が変わるたびに入れ直す
const app = fs.readFileSync(new URL("../App.js", import.meta.url), "utf8");
check("お知らせの許可は「開始」を押したとき・オンにしたときだけ聞く(起動直後に聞かない)",
  /const onStart = async[\s\S]{0,200}askPermission/.test(app) && !/useEffect\(\(\) => \{\s*\(async \(\) => \{[\s\S]{0,400}askPermission/.test(app));
check("状態が変わるたび(commit)にお知らせを入れ直す", /if \(notify\) resync\(d, events\)/.test(app) && /applyPlan\(\{ plan: planNotifications\(/.test(app));
check("サーバーから送るお知らせ(プッシュ通知の宛先の取得)を使っていない", !/getExpoPushTokenAsync|getDevicePushTokenAsync/.test(app + fs.readFileSync(new URL("../src/notify.js", import.meta.url), "utf8")));

console.log(ok ? "\nすべて合格" : "\n不合格あり");
process.exit(ok ? 0 : 1);
