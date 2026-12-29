// 記録が消えないかを、アプリを動かして確かめる。 node test/check_app_records.mjs
import { boot, reporter, MIN, T0, SETTINGS } from "./app_harness.mjs";
import { serialize, parseSaved, STORAGE_KEY } from "../src/persist.js";
import { MAX_SESSIONS } from "../src/stats.js";
const { check, done } = reporter();
const has = (h, t) => h.text().includes(t);
const S5 = Array.from({ length: 5 }, (_, i) => ({ s: T0 - (i + 2) * 24 * 60 * MIN, e: T0 - (i + 2) * 24 * 60 * MIN + 30 * MIN, done: true }));
const SAVED = { v: 1, settings: SETTINGS, sessions: S5 };
const BAK = STORAGE_KEY + ":bak", BROKEN = STORAGE_KEY + ":broken";

// 起動の途中(保存を読み終わる前)に裏へ回る
let open;
let h = await boot({ fresh: true, saved: SAVED });
await h.close();
h.S.gate = new Promise((r) => (open = r));
h = await boot({ wait: true });
await h.state("background");
check("読み終わる前に裏へ回っても、空の記録で上書きしない", h.saved().sessions.length === 5, JSON.stringify(h.saved()).slice(0, 80));
await h.do(() => open()); h.S.gate = null; await h.state("active");
check("そのあと読めて、5回分の記録がある", h.saved().sessions.length === 5);
await h.close();

// 読み込みの失敗
h = await boot({ fresh: true, saved: SAVED }); await h.close();
h.S.fail.get = 1000;
h = await boot();
for (let i = 0; i < 5; i++) await h.run(1000);
check("保存が読めないときは、案内と「もう一度読み込む」を出す", has(h, "記録を読み込めませんでした") && h.all("もう一度読み込む").length === 1, h.text());
await h.state("background"); await h.state("active");
check("読めない間は、何も書きこまない(記録を守る)", h.S.writes.length === 0 && h.saved().sessions.length === 5);
h.S.fail.get = 0;
await h.press("もう一度読み込む"); await h.run(1000);
await h.press("記録");
check("読めるようになったら、記録が全部もどる", has(h, "5回") && h.saved().sessions.length === 5, h.text());
await h.close();
h = await boot({ fresh: true, saved: SAVED }); await h.close();
h.S.fail.get = 1;
h = await boot(); await h.run(2000);
check("1回だけの失敗なら、自分で読み直す", !has(h, "読み込めませんでした") && !has(h, "控えから") && h.saved().sessions.length === 5);
await h.close();

// 保存がこわれた(書いている途中で電源が切れたなど)
h = await boot({ fresh: true, saved: SAVED });
await h.press("開始"); await h.run(30 * MIN + 3000); await h.close();
check("1回終えるごとに、控えも作る", h.saved(BAK)?.sessions.length === 6);
h = await boot({ saved: '{"v":1,"timer":{"phase":"re' });
check("保存がこわれていたら、控えから戻す", h.saved().sessions.length === 6 && has(h, "控えから戻しました"), JSON.stringify(h.saved()).slice(0, 80));
check("こわれた中身も捨てずに取っておく", String(h.S.disk.get(BROKEN)).startsWith('{"v":1,"timer":{"phase":"re'));
await h.close();
h.S.disk.delete(STORAGE_KEY);
h = await boot();
check("本体だけ無くなっていても、控えから戻す", h.saved().sessions.length === 6);
await h.close();

// 読めるが、中の記録が無い形にこわれた
for (const bad of ["{}", '{"v":1}', '{"v":1,"sessions":null}', '{"v":1,"sessions":{}}', '{"v":1,"sessions":[{},null]}', "[]"]) {
  h = await boot({ fresh: true, saved: SAVED }); await h.close();
  h = await boot({ saved: bad });
  check(`本体が ${bad} にこわれても、控えから5件もどす`, h.saved().sessions.length === 5 && h.saved(BAK).sessions.length === 5 && has(h, "控えから戻しました"), JSON.stringify(h.saved()).slice(0, 80));
  check("  こわれた中身は取っておく", h.S.disk.get(BROKEN) === bad);
  await h.close();
}
h = await boot({ fresh: true, saved: SAVED }); await h.close();
h = await boot({ saved: { ...SAVED, sessions: [] } });
check("本体が正しい0件なら(消した直後など)、控えの記録を勝手に戻さない", h.saved().sessions.length === 0 && !has(h, "控えから"));
await h.close();
// こわれて、控えも無い
const lost = (h) => h.S.alerts.some((a) => String(a.body).includes("記録は0件から"));
h = await boot({ fresh: true, saved: '{"v":1,"se' });
check("こわれて控えも無いときは、だまって0件で始めずに知らせる。こわれた中身は残す", lost(h) && h.S.disk.get(BROKEN) === '{"v":1,"se');
await h.close();
h = await boot({ fresh: true, saved: JSON.stringify({ v: 1, settings: { ...SETTINGS, mode: "light" } }) });
check("記録だけ読めないときは、知らせて、読めた設定はそのまま使う", lost(h) && h.saved().settings.mode === "light");
await h.close();
h = await boot({ fresh: true }); check("はじめての起動では、何も知らせない", !h.S.alerts.length);
await h.close();
h.S.disk.set(BAK, "{"); h.S.disk.delete(STORAGE_KEY);
h = await boot(); check("本体が無く、控えもこわれているときも知らせる", lost(h) && h.S.disk.get(BROKEN) === "{");
await h.close();

// 裏に回るとき・動いている間の保存(アプリが急に止められ、その間に時計が戻されても、残り時間が正しい)
h = await boot({ fresh: true, saved: SAVED });
await h.press("開始"); await h.run(8000); await h.state("background"); await h.close();
h.clock.wall -= 60 * MIN; h = await boot();
check("裏に回るときに保存する(8秒後に裏へ → 止められて時計が1時間戻っても、残り 29:52)", has(h, "29:52"), h.text().slice(0, 40));
await h.close();
h = await boot({ fresh: true, saved: SAVED });
await h.press("開始"); await h.run(25000); await h.close();
h.clock.wall -= 60 * MIN; h = await boot();
const at = h.text().match(/29:(\d\d)/);
check("動いている間も、10秒ほどごとに保存する(25秒で急に止まっても、失うのは11秒まで)", at && +at[1] >= 35 && +at[1] <= 46, h.text().slice(0, 40));
await h.close();

// 保存できない(空きがない)
h = await boot({ fresh: true, saved: SAVED });
h.S.fail.set = 1000;
await h.press("開始"); await h.run(2000);
check("保存できないときは、だまっていないで知らせる。タイマーは動く", has(h, "保存できませんでした") && has(h, "29:58"), h.text());
await h.run(20000);
h.S.fail.set = 0; await h.press("一時停止");
check("空きができたら、次の操作でちゃんと保存される", h.saved().timer.status === "paused");
await h.close();

// 全部消す
h = await boot({ fresh: true, saved: SAVED });
await h.press("開始"); await h.run(30 * MIN + 3000);
h.S.disk.set(BROKEN, "x"); h.S.files = new Set(["file:///cache/miroku-study-records.csv"]);
await h.press("設定"); await h.press("記録を全部消す");
await h.do(() => h.S.alerts[0].buttons.find((b) => b.text === "消す").onPress());
check("「記録を全部消す」で、控え・取っておいた分・書き出したファイルも消える", h.saved().sessions.length === 0 && !(h.saved(BAK)?.sessions.length) && !h.S.disk.has(BROKEN) && h.S.files.size === 0, [...h.S.disk.keys()].join());
await h.close();
h.S.disk.set(STORAGE_KEY, "{");
h = await boot();
check("消したあとで保存がこわれても、消した記録は戻ってこない", h.saved().sessions.length === 0);
await h.close();

// 消せないとき
const eraseIt = async (h) => { h.S.alerts = []; await h.press("設定"); await h.press("記録を全部消す"); await h.do(() => h.S.alerts[0].buttons.find((b) => b.text === "消す").onPress()); return h.S.alerts.slice(1).map((a) => a.title).join(); };
for (const [name, fail] of [["空きが無くて保存できない", { set: 1000 }], ["控えだけ書けない", { set: 1000, key: BAK }]]) {
  h = await boot({ fresh: true, saved: SAVED });
  Object.assign(h.S.fail, fail);
  let said = await eraseIt(h);
  check(`${name}とき、「消しました」と言わずに、消せなかったと知らせる`, !said.includes("記録を消しました") && said.includes("消せませんでした"), said);
  await h.press("記録");
  check("  画面の記録も残っていて、新しい札の知らせも出ない", has(h, "5回") && !has(h, "新しい札"), h.text());
  await h.close(); h.S.fail = { get: 0, set: 0 };
  h = await boot(); await h.press("記録");
  check("  開き直しても、画面で見たとおり5件ある", has(h, "5回") && h.saved().sessions.length === 5);
  said = await eraseIt(h);
  check("  空きができてからもう一度消すと、消えて「記録を消しました」", said === "記録を消しました。" && h.saved().sessions.length === 0 && h.saved(BAK).sessions.length === 0, said);
  await h.close();
}
h = await boot({ fresh: true, saved: SAVED });
h.S.disk.set(BROKEN, "x"); h.S.fail.remove = 1;
check("取っておいたこわれた中身だけ消せないときも、「消しました」と言わない", !(await eraseIt(h)).includes("記録を消しました"));
await h.close();

// 長く使った人:保存の大きさ・1秒ごとの重さ・書き出し
const many = Array.from({ length: MAX_SESSIONS }, (_, i) => ({ s: T0 - (MAX_SESSIONS - i) * 160 * MIN, e: T0 - (MAX_SESSIONS - i) * 160 * MIN + 30 * MIN, done: true }));
const size = Buffer.byteLength(serialize({ ...parseSaved(null), sessions: many }));
check("記録が上限でも、保存は 1.5MB まで(Android は1つ 2MB を超えると読めなくなる)", size < 1.5e6, String(size));
h = await boot({ fresh: true, saved: { ...SAVED, settings: { ...SETTINGS, proCache: true }, sessions: many } });
await h.press("開始");
h.S.dates = 0; await h.run(20000);
check("タイマーが動いている20秒の間、2万件の記録を数え直さない", h.S.dates < 1000, `日付の計算 ${h.S.dates}回`);
h.S.bytes = 0; await h.run(10 * MIN);
check("動いている10分の間に書く量は、100KB まで(2万件の記録を書き直さない)", h.S.bytes > 0 && h.S.bytes < 100e3, `${Math.round(h.S.bytes / 1000)}KB`);
await h.press("記録");
h.S.dates = 0; await h.run(20000);
check("記録の画面を開いたままでも、数え直さない", h.S.dates < 1000, `日付の計算 ${h.S.dates}回`);
await h.press("記録を書き出す(CSV)");
check("書き出しは、文章ではなく CSV のファイルで渡す(長い記録でも落ちない)", h.S.sent?.length === 1 && h.S.sent[0].uri.endsWith(".csv") && h.S.sent[0].text.split("\n").length === MAX_SESSIONS + 2 && h.S.shared.length === 0);
h.S.sendFails = true; await h.press("記録を書き出す(CSV)");
check("ファイルで渡せず、長すぎるときは、落とさずに知らせる", h.S.shared.length === 0 && h.S.alerts.some((a) => a.title.includes("書き出せませんでした")));
await h.close();
h = await boot({ fresh: true, saved: { ...SAVED, settings: { ...SETTINGS, proCache: true } } });
h.S.sendFails = true; await h.press("記録"); await h.press("記録を書き出す(CSV)");
check("ファイルで渡せなくても、短ければ文章で渡す", h.S.shared.length === 1 && h.S.shared[0].message.startsWith("date,start,end"));
await h.close();

// 購入の鍵が空のまま(購入の部品を読み込むと、道具側でエラーになる)
h = await boot({ fresh: true });
check("はじめての起動で、記録なし・無料のリズムで始まる", has(h, "30:00") && has(h, "今日 0 / 9 回"));
await h.press("設定");
check("鍵が空でも落ちずに「準備中」と出て、買うボタンも復元も出ない", has(h, "購入の準備中です") && !h.all("購入する").length && !h.all("購入を復元").length);
await h.press("明るい"); await h.press("English"); await h.press("Timer"); await h.press("Start"); await h.run(3000);
check("鍵が空でも、無料の設定とタイマーが使える", has(h, "29:57") && h.saved().settings.mode === "light");
await h.press("Records");
check("無料の人には、書き出しがプロの機能だと出る", has(h, "Export records (CSV)") && !h.all("Export records (CSV)").length);
await h.press("Settings"); await h.press("Contact");
check("問い合わせはメールを開く", h.S.opened[0]?.startsWith("mailto:info@ryuride.co.jp"));
h.S.openFails = true; await h.press("Contact");
check("メールのアプリが無いスマホでは、宛先を画面に出す", h.S.alerts.some((a) => String(a.body).includes("info@ryuride.co.jp")));
await h.close();
for (const os of ["ios","android"]) {
  const saved={v:1, settings:{...SETTINGS, proCache:true, rhythm:{...SETTINGS.rhythm, focusMin:25}}};
  const behind=async ms=>{await h.state("background");await h.sleep(ms);await h.state("active")};
  h=await boot({fresh:true, os, saved});await h.press("開始");await behind(12*MIN);
  await h.press("設定");await h.press("記録を全部消す");
  const dialog=h.S.alerts.at(-1);
  check(os+" 消去前にタイマー停止を説明", dialog.body.includes("タイマー"));
  await h.do(()=>dialog.buttons.find(b=>b.text==="消す").onPress());
  check(os+" 途中の区間と予約を破棄", h.saved().timer.phase==="ready" && !h.saved().timer.segStart && !h.N.queue.size);
  await h.close();h=await boot({os});await behind(14*MIN);
  check(os+" 再起動後も削除前の12分が復活せず設定は残る", !h.saved().sessions.length && h.saved().settings.rhythm.focusMin===25);
  await h.close();
}
done();
