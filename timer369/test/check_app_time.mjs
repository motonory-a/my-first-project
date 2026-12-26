// 画面を消した・閉じた・再起動したあとも、残り時間とお知らせが正しいかを、アプリを動かして確かめる。 node test/check_app_time.mjs
import { boot, reporter, MIN, T0, SETTINGS } from "./app_harness.mjs";
const { check, done } = reporter();
const FE = "timer369-focus-end", BE = "timer369-break-end";
const has = (h, t) => h.text().includes(t);

for (const os of ["android","ios"]) {
  for (const [notif,askedNotif,granted,expected] of [
    [true,false,false,"初回の開始時"], [true,true,false,"許可されていません"],
    [false,true,true,""], [true,true,true,"通知を予約します"]
  ]) {
    const app = await boot({fresh:true,os,granted,saved:{v:1,settings:{...SETTINGS,notif,askedNotif}}});
    check(os+" "+[notif,askedNotif,granted].join("/"),
      has(app,expected) && !has(app,"届きます") && has(app,"端末の時計") &&
      (has(app,"通知を予約します") === (notif && granted)));
    await app.press("記録");
    check(os+" 累計の上限",has(app,"直近2万件"));
    await app.close();
  }
}
// --- 基本 ---
let h = await boot({ fresh: true, granted: false, saved: { v: 1, settings: { ...SETTINGS, askedNotif: false } } });
check("起動しただけでは、お知らせの許可を聞かない", !h.N.log.includes("ask"));
await h.press("開始");
check("Android:許可を聞く前に、お知らせの入れ物(channel)を作る", h.N.log.findIndex((x) => x.startsWith("channel:")) >= 0 && h.N.log.findIndex((x) => x.startsWith("channel:")) < h.N.log.indexOf("ask"), h.N.log.join());
check("Android:入れ物は音が鳴る重さ(HIGH)で、名前がある", h.N.channel?.importance === 6 && !!h.N.channel?.name && h.N.channel?.sound !== null);
check("開始すると、集中の終わりと休憩の終わりを予約し、どちらも入れ物を指定する", h.N.queue.get(FE)?.at === T0 + 30 * MIN && h.N.queue.get(BE)?.at === T0 + 36 * MIN && [...h.N.queue.values()].every((q) => q.channelId && q.channelId === h.N.channel?.id));
await h.run(5000);
check("5秒たつと 29:55", has(h, "29:55"));

// --- 画面を消す ---
await h.state("background");
await h.sleep(10 * MIN);
await h.state("active");
check("画面を消して10分 → 残り 19:55", has(h, "19:55"), h.text().slice(0, 60));
// 裏に回った直後に、もう1回だけ時計の処理が動いてから止まる端末がある(iPhone は裏に回って数秒は動く)
await h.state("background");
await h.run(2000);
await h.sleep(5 * MIN);
await h.fireLate();
await h.state("active");
check("裏に回ったあと少し動いてから止まっても、残り 14:53(止まっていた時間を「時計が変えられた」とまちがえない)", has(h, "14:53"), h.text().slice(0, 60));
check("その間の記録も、お知らせの時刻もずれない", h.saved().timer.endsAt === T0 + 30 * MIN && h.N.queue.get(FE)?.at === T0 + 30 * MIN);

// --- 開いたまま時計を変えた場合は、これまでどおり直す ---
await h.run(1000);
h.clock.wall += 60 * MIN;
await h.run(1000);
check("画面を開いたまま時計を1時間進めても、残り時間は変わらない", has(h, "14:51"), h.text().slice(0, 60));
h.clock.wall -= 60 * MIN;
await h.run(1000);
await h.close();

// --- 電源が切れていた・アプリが止められていた ---
h = await boot({ fresh: true, saved: { v: 1, settings: SETTINGS } });
await h.press("開始"); await h.run(3000); await h.close();
await h.sleep(20 * MIN);
h = await boot();
check("アプリが止められて20分後に開いても、残り 09:57", has(h, "09:57"), h.text().slice(0, 60));
await h.close(); h.N.queue.clear(); await h.sleep(3 * MIN);
h = await boot();
check("お知らせの予約が消えていたら、開いたときに入れ直す", h.N.queue.get(FE)?.at === T0 + 30 * MIN && h.N.queue.get(BE)?.at === T0 + 36 * MIN);
await h.close(); await h.sleep(5 * 60 * MIN);
h = await boot();
check("5時間後に開くと、集中1回を終えた時刻で記録し、次の集中を待っている", h.saved().sessions.length === 1 && h.saved().sessions[0].e === T0 + 30 * MIN && has(h, "次の集中を始めましょう"));
await h.close();

// --- プロのリズム:起動直後(購入の返事が来る前)も、自分で決めた休憩の長さで計算する ---
const R = { focusMin: 50, breakMin: 10, longBreakMin: 30, longEvery: 4, dailyGoal: 6 };
h = await boot({ fresh: true, saved: { v: 1, settings: { ...SETTINGS, proCache: true, rhythm: R } } });
await h.press("開始"); await h.close();
await h.sleep(55 * MIN);
h = await boot();
check("プロ:50分+休憩10分で、閉じて55分後に開くと、休憩は残り 05:00(無料の6分で計算しない)", has(h, "05:00"), h.text().slice(0, 60));
check("プロ:起動直後のお知らせも、自分で決めた休憩の終わり", h.N.queue.get(BE)?.at === T0 + 60 * MIN);
await h.close();

// --- 終わった直後に押しても、やり切った1回が消えない ---
h = await boot({ fresh: true, saved: { v: 1, settings: SETTINGS } });
await h.press("開始"); await h.run(30 * MIN - 1000);
h.clock.wall += 1400; h.clock.mono += 1400; // 終わって0.4秒、まだ画面は集中のまま
await h.press("一時停止");
check("終わった直後に「一時停止」を押しても、やり切った1回として記録される", h.saved().sessions.length === 1 && h.saved().sessions[0].done === true && h.saved().sessions[0].e === T0 + 30 * MIN, JSON.stringify(h.saved().sessions));
check("そのまま休憩に入っていて、休憩は止まっていない", h.saved().timer.phase === "break" && h.saved().timer.status === "running");
await h.close();

// --- お知らせ ---
h = await boot({ fresh: true, saved: { v: 1, settings: SETTINGS } });
await h.press("開始"); await h.run(500); await h.press("一時停止");
check("一時停止すると、予約は0件", h.N.queue.size === 0);
// 再開 → すぐ一時停止。前の入れ直し(許可の確認で待たされている)が、あとから予約を入れてしまわない
let go; h.N.permGate = new Promise((r) => (go = r));
await h.press("再開"); await h.press("一時停止"); await h.do(() => go());
check("すばやく「再開」→「一時停止」と押しても、一時停止中に予約が残らない", has(h, "一時停止中") && h.N.queue.size === 0, [...h.N.queue.keys()].join());
await h.close();

// 省電力で遅れる Android でも、アプリを開いているなら時間どおりに1回だけ鳴る
for (const [delay, label] of [[90000, "予約が90秒遅れる端末"], [0, "予約どおり鳴る端末"]]) {
  h = await boot({ fresh: true, saved: { v: 1, settings: SETTINGS } });
  h.N.delay = delay;
  await h.press("開始");
  await h.run(30 * MIN + 5000);
  const r = h.N.rang.filter((x) => x.id === FE);
  check(`アプリを開いたまま終わると、集中の終わりが5秒以内に1回だけ鳴る(${label})`, r.length === 1 && r[0].at - (T0 + 30 * MIN) <= 5000 && (!r[0].channelId || r[0].channelId === h.N.channel.id), JSON.stringify(r.map((x) => [x.how, x.at - T0 - 30 * MIN])));
  check(`休憩の終わりの予約は残っている(${label})`, h.N.queue.get(BE)?.at === T0 + 36 * MIN);
  await h.close();
}
// 前の回のお知らせが欄に残っていても、次の回はちゃんと鳴る
h = await boot({ fresh: true, saved: { v: 1, settings: SETTINGS } });
h.N.delay = 90000; h.N.presented = [{ id: FE, at: T0 - 60 * MIN }];
await h.press("開始"); await h.run(30 * MIN + 5000);
check("前の回のお知らせが欄に残っていても、今回の分が鳴る", h.N.rang.filter((x) => x.id === FE).length === 1);
await h.close();
// とばしたときは「終わりました」と鳴らない
h = await boot({ fresh: true, saved: { v: 1, settings: SETTINGS } });
await h.press("開始"); await h.run(10000); await h.press("とばす"); await h.run(5000);
check("集中をとばしたときは「終わりました」と鳴らない", h.N.rang.length === 0);
await h.close();
// オフなら鳴らない
h = await boot({ fresh: true, saved: { v: 1, settings: { ...SETTINGS, notif: false } } });
await h.press("開始"); await h.run(30 * MIN + 5000);
check("お知らせをオフにしていれば、鳴らないし許可も聞かない", h.N.rang.length === 0 && !h.N.log.includes("ask"));
// 途中でオンにして許可したら、いまの回から予約が入る
h.N.granted = false; h.N.answer = true;
await h.press("設定"); await h.press("お知らせする");
check("途中でお知らせをオンにして許可すると、いまの回から予約が入る", h.N.queue.get(BE)?.at === T0 + 36 * MIN && !has(h, "許可されていません"), [...h.N.queue.keys()].join());
await h.close();

// 断ったあと、スマホの設定で許可して戻ってきた
h = await boot({ fresh: true, saved: { v: 1, settings: { ...SETTINGS, askedNotif: false } } });
h.N.granted = false; h.N.answer = false;
await h.press("開始");
check("断っても、タイマーは動く。変え方の案内が出る", has(h, "30:00") && has(h, "許可されていません"));
await h.press("スマホの設定を開く");
check("「スマホの設定を開く」で設定が開く", h.S.opened.includes("settings:"));
await h.state("background"); h.N.granted = true; await h.sleep(MIN); await h.state("active");
check("設定で許可して戻ると、案内が消えて予約が入る", !has(h, "許可されていません") && h.N.queue.get(FE)?.at === T0 + 30 * MIN);
await h.close();

// 許可を聞いている間に「開始」を何度押しても、1回だけ
h = await boot({ fresh: true, saved: { v: 1, settings: { ...SETTINGS, askedNotif: false } } });
h.N.granted = false; let open; h.N.askGate = new Promise((r) => (open = r));
await h.press("開始"); await h.press("開始"); h.clock.wall += 20000; await h.do(() => open());
check("許可の返事を待つ間に何度押しても、聞くのは1回。時間は返事のあとから数える", h.N.log.filter((x) => x === "ask").length === 1 && h.saved().timer.endsAt === T0 + 20000 + 30 * MIN, h.N.log.join());
await h.close();

// --- 終わりぎわで一時停止しても、完走した1回は必ず数える ---
const skipTo = async (h, ms) => { await h.state("background"); await h.sleep(ms); await h.state("active"); }; // 画面を消して時間だけ進める(1秒ずつ動かすより速い)
for (const left of [1, 2, 3, 4, 5, 6]) {
  h = await boot({ fresh: true, saved: { v: 1, settings: SETTINGS, sessions: [] } });
  await h.press("開始"); await skipTo(h, 30 * MIN - left * 1000); await h.press("一時停止"); await h.run(3000); await h.press("再開"); await h.run(left * 1000 + 1000);
  check(`残り${left}秒で一時停止 → 再開 → 完走で「今日 1 / 9 回」`, has(h, "今日 1 / 9 回") && h.saved().timer.phase === "break", h.text().slice(0, 60));
  await h.close();
}

// --- お知らせの「◯回目」と長い休憩は、その日の回数で数える ---
const doneAt = (...ago) => ago.map((m) => ({ s: T0 - (m + 30) * MIN, e: T0 - m * MIN, done: true }));
const DAY = 24 * 60, old = { phase: "ready", status: "idle", round: 2 };
const body = (h) => h.N.queue.get(FE)?.content.body || "";
h = await boot({ fresh: true, saved: { v: 1, settings: SETTINGS, timer: old, sessions: doneAt(DAY + 40, DAY) } });
await h.press("開始");
check("前の日に2回終えていても、きょうの最初は「1回目」で、休憩は6分", body(h).startsWith("1回目") && body(h).includes("6分") && h.N.queue.get(BE)?.at === T0 + 36 * MIN, body(h));
await skipTo(h, 30 * MIN - 2000); await h.run(5000);
check("終わったときも同じ(今日 1 回・ふつうの休憩)", has(h, "今日 1 / 9 回") && has(h, "05:57") && h.N.rang.at(-1)?.content.body.startsWith("1回目"), h.text().slice(0, 60));
await h.close();
h = await boot({ fresh: true, saved: { v: 1, settings: SETTINGS, timer: old, sessions: doneAt(80, 40) } });
await h.press("開始");
check("同じ日に2回終えていれば「3回目」で、18分の長い休憩", body(h).startsWith("3回目") && body(h).includes("18分") && h.N.queue.get(BE)?.at === T0 + 48 * MIN, body(h));
await h.press("やり直す"); await h.do(() => h.S.alerts[0].buttons.at(-1).onPress()); await h.press("開始");
check("「やり直す」と、長い休憩までの回数だけ0に戻る(きょうの3回目・休憩6分)", body(h).startsWith("3回目") && body(h).includes("6分") && h.N.queue.get(BE)?.at === T0 + 36 * MIN, body(h));
await h.run(3000); await h.close(); h = await boot();
check("閉じて開き直しても、「やり直す」のあとの数え方のまま", body(h).startsWith("3回目") && body(h).includes("6分"), body(h));
await h.close();
// T0 は日本時間 21:00。3回目を 23:50 に始めると、終わるのは次の日の 0:20
h = await boot({ fresh: true, saved: { v: 1, settings: SETTINGS, timer: old, sessions: doneAt(80, 40) } });
await h.run(1000); h.clock.wall = T0 + 170 * MIN; await h.press("開始");
check("夜0時をまたぐ集中は、終わる日の「1回目」(画面の数え方と同じ)", body(h).startsWith("1回目") && body(h).includes("6分"), body(h));
await skipTo(h, 30 * MIN - 2000); await h.run(4000);
check("またいで終わると、今日 1 回・休憩6分", has(h, "今日 1 / 9 回") && has(h, "05:58"), h.text().slice(0, 60));
await h.close();
// 一時停止したまま日付が変わる
h = await boot({ fresh: true, saved: { v: 1, settings: SETTINGS, timer: old, sessions: doneAt(80, 40) } });
await h.press("開始"); await h.run(5000); await h.press("一時停止"); h.clock.wall = T0 + 12 * 60 * MIN; await h.run(61000); await h.press("再開");
check("一時停止したまま日付が変わって再開すると「1回目」", body(h).startsWith("1回目") && body(h).includes("6分"), body(h));
await h.close();

// 開きっぱなしで日付が変わる
h = await boot({ fresh: true, saved: { v: 1, settings: SETTINGS, sessions: [{ s: T0 - 40 * MIN, e: T0 - 10 * MIN, done: true }] } });
check("今日 1 / 9 回", has(h, "今日 1 / 9 回"));
await h.run(12 * 60 * MIN / 60); h.clock.wall = T0 + 24 * 60 * MIN; await h.run(61000);
check("開きっぱなしで日付が変わると、「今日」が 0 に戻る", has(h, "今日 0 / 9 回"));
await h.close();

// iPhone でも同じ(入れ物は作らない)
h = await boot({ fresh: true, os: "ios", saved: { v: 1, settings: { ...SETTINGS, askedNotif: false } } });
h.N.granted = false;
await h.press("開始");
check("iPhone:入れ物(channel)は作らず、予約に channelId を付けない", !h.N.log.some((x) => x.startsWith("channel:")) && h.N.queue.size === 2 && [...h.N.queue.values()].every((q) => q.channelId === undefined));
await h.close();
done();
