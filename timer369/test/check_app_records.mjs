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

// 長く使った人:保存の大きさ・1秒ごとの重さ・書き出し
const many = Array.from({ length: MAX_SESSIONS }, (_, i) => ({ s: T0 - (MAX_SESSIONS - i) * 160 * MIN, e: T0 - (MAX_SESSIONS - i) * 160 * MIN + 30 * MIN, done: true }));
const size = Buffer.byteLength(serialize({ ...parseSaved(null), sessions: many }));
check("記録が上限でも、保存は 1.5MB まで(Android は1つ 2MB を超えると読めなくなる)", size < 1.5e6, String(size));
h = await boot({ fresh: true, saved: { ...SAVED, settings: { ...SETTINGS, proCache: true }, sessions: many } });
await h.press("開始");
const t = process.hrtime.bigint(); await h.run(20000);
const ms = Number(process.hrtime.bigint() - t) / 1e6 / 20;
check("記録が上限でも、1秒ごとの処理が軽い(1回 15ミリ秒まで)", ms < 15, ms.toFixed(1) + "ミリ秒");
await h.press("記録");
const t2 = process.hrtime.bigint(); await h.run(20000);
const ms2 = Number(process.hrtime.bigint() - t2) / 1e6 / 20;
check("記録の画面を開いたままでも、1秒ごとの処理が軽い(1回 15ミリ秒まで)", ms2 < 15, ms2.toFixed(1) + "ミリ秒");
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
done();
