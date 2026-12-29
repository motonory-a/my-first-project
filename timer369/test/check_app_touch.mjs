// 押す所の大きさ(48以上)・文字を大きくしたとき・Android の戻るボタンを、アプリを動かして確かめる。 node test/check_app_touch.mjs
import { boot, reporter, textOf, MIN, T0, SETTINGS } from "./app_harness.mjs";
import { clockSize, wordsFit, halfRoom } from "../src/layout.js";
const { check, done } = reporter();
for(const os of ["ios","android"]){
  const app=await boot({fresh:true,os,granted:false,saved:{v:1,settings:SETTINGS}});
  await app.press("設定");
  check(os+" 準備中は購入を約束しない",app.text().includes("購入の準備中です") &&
    !/480円|一度買えば|購入する|購入を復元/.test(app.text()));
  await app.close();
}
const flat = (x) => Object.assign({}, ...[x].flat(9).filter(Boolean));
const small = (h) => h.root.root.findAll((n) => n.type === "Pressable").filter((n) => { const s = flat(n.props.style); return !(s.minHeight >= 48 && (s.minWidth >= 48 || s.flex === 1)); }).map((n) => n.props.accessibilityLabel || textOf(n));
const noRole = (h) => h.root.root.findAll((n) => n.type === "Pressable" && !n.props.accessibilityRole).map((n) => textOf(n));

const PRO = { ...SETTINGS, proCache: true, rhythm: { focusMin: 90, breakMin: 6, longBreakMin: 18, longEvery: 3, dailyGoal: 9 } };
for (const [name, settings] of [["無料", SETTINGS], ["プロ", PRO]]) {
  let h = await boot({ fresh: true, granted: false, saved: { v: 1, settings } });
  const bad = {}, roles = [];
  const look = (k) => { const x = small(h); if (x.length) bad[k] = x; roles.push(...noRole(h)); };
  look("待っている"); await h.press("開始"); await h.run(500); look("集中"); await h.press("とばす"); look("休憩"); await h.press("一時停止"); look("一時停止");
  await h.press("記録"); look("記録"); await h.press("設定"); look("設定");
  check(name+" 商品未取得時に固定価格を表示しない", !/480円|一度買えば/.test(h.text()));
  check(`${name}:押す所が、どの画面でも縦横 48 以上`, !Object.keys(bad).length, "\n    " + JSON.stringify(bad));
  check(`${name}:押す所に、全部役目(ボタン・リンクなど)が付いている(読み上げのため)`, !roles.length, [...new Set(roles)].join());
  await h.close();
}
let h = await boot({ fresh: true, saved: { v: 1, settings: PRO } });
await h.press("設定");
check("「+」「−」は、何を変えるボタンかを読み上げる", h.all("集中を増やす").length === 1 && h.all("1日のゴールを減らす").length === 1);
await h.press("集中を減らす");
check("「−」で集中が5分短くなる", h.saved().settings.rhythm.focusMin === 85);

// 戻るボタン
check("Android:設定の画面で戻ると、タイマーの画面にもどる(アプリは閉じない)", (await h.back()) === true && h.text().includes("次の集中を始めましょう"));
await h.press("記録");
check("Android:記録の画面で戻っても、タイマーの画面にもどる", (await h.back()) === true && h.text().includes("次の集中を始めましょう"));
check("Android:タイマーの画面で戻ると、いつもどおりホームへ出る(アプリ側で止めない)", (await h.back()) === false);
await h.close();
h = await boot({ fresh: true, os: "ios", saved: { v: 1, settings: SETTINGS } });
await h.press("設定");
check("iPhone:戻るボタンの処理は使わない", h.S.back.length === 0);
await h.close();

// 文字を大きくしたとき、時計の数字が画面からはみ出さない(幅は実際の数字の幅より少し大きめに見積もる)
const width = (text, size) => [...text].reduce((a, c) => a + (c === ":" ? 0.32 : 0.64), 0) * size;
const over = [];
for (const w of [320, 360, 393, 430]) for (const fs of [1, 1.15, 1.3, 1.5, 2]) for (const text of ["30:00", "05:00", "1:29:00", "2:00:00"]) { const s = clockSize(w, text, fs); if (width(text, s) > w - 48 + 0.01 || s < 40) over.push([w, fs, text, Math.round(s)].join("/")); }
check("時計の数字は、幅320〜430・文字2倍までのどれでも1行に収まる", !over.length, over.join(" "));
check("ふつうの大きさでは、決まりどおりの 76(DESIGN.md)。文字1.3倍なら大きくなる", clockSize(360, "30:00", 1) === 76 && clockSize(360, "30:00", 1.3) > 90);
h = await boot({ fresh: true, saved: { v: 1, settings: PRO } });
h.S.fontScale = 1.3; await h.press("開始"); await h.run(1000);
const clock = h.root.root.findAll((n) => n.type === "Text" && textOf(n) === "1:29:59")[0];
check("画面の時計が、その計算どおりの大きさ。スマホ側で二重に大きくしない", clock?.props.allowFontScaling === false && flat(clock.props.style).fontSize === clockSize(360, "1:29:59", 1.3) && clock.props.numberOfLines === 1);
await h.press("記録");
check("棒グラフの高さを固定しない(文字が大きいと、上がはみ出すため)", !h.root.root.findAll((n) => n.type === "View" && flat(n.props.style).height === 160).length);
await h.close();

// 文字2倍で、札の説明や設定の行が枠からはみ出さない(ブラウザで撮った写真でも確かめた。ここでは決まりが外れていないかを見る)
const views = (h, f) => h.root.root.findAll((n) => n.type === "View" && f(flat(n.props.style), n));
const texts = (n) => n.findAll((x) => x.type === "Text");
for (const lang of ["ja", "en"]) {
  h = await boot({ fresh: true, saved: { v: 1, settings: { ...PRO, lang } } });
  h.S.fontScale = 2;
  await h.press(lang === "ja" ? "記録" : "Records");
  const cols = views(h, (st) => st.flex === 1 && st.justifyContent === "flex-end");
  check(`${lang}:棒グラフの数字と曜日は1.5倍で止め、となりとくっつかない`, cols.length === 7 && cols.every((c) => texts(c).length === 2 && texts(c).every((x) => x.props.maxFontSizeMultiplier === 1.5)));
  const cards = views(h, (st) => st.borderRadius === 10);
  check(`${lang}:札は、横幅が枠までで止まり、中の文字は折り返す`, cards.length > 5 && cards.every((c) => flat(c.props.style).maxWidth === "100%" && texts(c).every((x) => flat(x.props.style).flexShrink === 1)));
  if (lang === "en") check("en:文字2倍では、上の2つのカードを縦に並べる(「sessions」の途中で折れない)", views(h, (st, n) => st.flexDirection === "column" && texts(n).length === 4).length === 1);
  await h.press(lang === "ja" ? "設定" : "Settings");
  const rows = () => views(h, (st, n) => n.findAll((x) => x.type === "Pressable").length === 2 && texts(n).length === 4);
  check(`${lang}:文字2倍では、設定の行を2段にする(名前の下に「−」と「+」)`, rows().length === 5 && rows().every((x) => flat(x.props.style).flexWrap === "wrap" && flat(texts(x)[0].props.style).flexBasis === "100%"));
  await h.close();
}
h = await boot({ fresh: true, saved: { v: 1, settings: PRO } });
await h.press("記録");
check("ふつうの大きさでは、これまでどおり横に2つ並ぶ", views(h, (st, n) => st.flexDirection === "column" && texts(n).length === 4).length === 0 && views(h, (st, n) => st.flexDirection === "row" && texts(n).length === 4).length === 1);
await h.press("設定");
check("ふつうの大きさでは、設定の行は1段のまま", views(h, (st) => st.flexWrap === "wrap" && st.paddingVertical === 6).length === 0);
await h.close();

check("カードを縦に並べるのは、言葉が収まらないときだけ", wordsFit("0 sessions", 28, halfRoom(360)) && !wordsFit("0 sessions", 28 * 1.3, halfRoom(393)) && wordsFit("9回", 56, halfRoom(360)) && !wordsFit("369日", 56, halfRoom(360)));

// 札の知らせ(トースト)が、下のタブに重ならない
h = await boot({ fresh: true, saved: { v: 1, settings: SETTINGS, sessions: Array.from({ length: 2 }, (_, i) => ({ s: T0 - (i * 40 + 70) * MIN, e: T0 - (i * 40 + 40) * MIN, done: true })) } });
await h.press("開始"); await h.run(30 * MIN + 2000);
const toast = h.root.root.findAll((n) => n.type === "View" && flat(n.props.style).position === "absolute")[0];
let up = toast?.parent; while (up && typeof up.type !== "string") up = up.parent;
check("新しい札の知らせは、タブの上の枠の中に出る(タブに重ならない)", h.text().includes("新しい札") && up?.type === "View" && !textOf(up).includes("設定"), h.text().slice(0, 80));
await h.close();
done();
