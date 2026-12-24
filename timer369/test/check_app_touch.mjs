// 押す所の大きさ(48以上)・文字を大きくしたとき・Android の戻るボタンを、アプリを動かして確かめる。 node test/check_app_touch.mjs
import { boot, reporter, textOf, MIN, T0, SETTINGS } from "./app_harness.mjs";
import { clockSize } from "../src/layout.js";
const { check, done } = reporter();
const flat = (x) => Object.assign({}, ...[x].flat(9).filter(Boolean));
const small = (h) => h.root.root.findAll((n) => n.type === "Pressable").filter((n) => { const s = flat(n.props.style); return !(s.minHeight >= 48 && (s.minWidth >= 48 || s.flex === 1)); }).map((n) => n.props.accessibilityLabel || textOf(n));
const noRole = (h) => h.root.root.findAll((n) => n.type === "Pressable" && !n.props.accessibilityRole).map((n) => textOf(n));

const PRO = { ...SETTINGS, proCache: true, rhythm: { focusMin: 90, breakMin: 6, longBreakMin: 18, longEvery: 3, dailyGoal: 9 } };
for (const [name, settings] of [["無料", SETTINGS], ["プロ", PRO]]) {
  let h = await boot({ fresh: true, granted: false, saved: { v: 1, settings } });
  const bad = {}, roles = [];
  const look = (k) => { const x = small(h); if (x.length) bad[k] = x; roles.push(...noRole(h)); };
  look("待っている"); await h.press("開始"); look("集中"); await h.press("とばす"); look("休憩"); await h.press("一時停止"); look("一時停止");
  await h.press("記録"); look("記録"); await h.press("設定"); look("設定");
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

// 札の知らせ(トースト)が、下のタブに重ならない
h = await boot({ fresh: true, saved: { v: 1, settings: SETTINGS, sessions: Array.from({ length: 2 }, (_, i) => ({ s: T0 - (i * 40 + 70) * MIN, e: T0 - (i * 40 + 40) * MIN, done: true })) } });
await h.press("開始"); await h.run(30 * MIN + 2000);
const toast = h.root.root.findAll((n) => n.type === "View" && flat(n.props.style).position === "absolute")[0];
let up = toast?.parent; while (up && typeof up.type !== "string") up = up.parent;
check("新しい札の知らせは、タブの上の枠の中に出る(タブに重ならない)", h.text().includes("新しい札") && up?.type === "View" && !textOf(up).includes("設定"), h.text().slice(0, 80));
await h.close();
done();
