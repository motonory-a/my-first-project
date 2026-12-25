// 「確認なしに写せる文」と「消える注意書き」が、どちらも0件であることを確かめる。 node test/check_gate.mjs
// 危ない言葉を見つけられたかどうかに関係なく、どの文でも必ず確認が出ることを、画面を動かして数える。
import fs from "fs";
import { p, base, imp, checker } from "./_root.mjs";
import { open, GOOD } from "./_screen.mjs";
import { EVERY, NOTES_ALL, PLAIN, MADEUP, CLAIM, COMMON, ASKCLAIM, COMMONASK } from "./review3.mjs";
const { check, done } = checker();
const app = fs.readFileSync(p("App.js"), "utf8");
const { T } = await imp(p("src/texts.js"));
const { kindText, bodyText } = await imp(p("src/compose.js"));
const { lookOver, passText, dropSentence } = await imp(p("src/gate.js"));
const { unproven } = await imp(p("src/facts.js"));
const INPUT = "いちごのタルト\n甘さひかえめのカスタード\n480円"; const NAME = "いちごのタルト";
const make = (text, note = "") => ({ instagram: { text, hashtags: [] }, pop: { headline: text, body: "" }, line: { text }, shop: { title: "", body: text }, note });
const listed = (t, input = INPUT) => unproven(t, { input, name: NAME }).length > 0;

// 1. 出口は1つだけ。確認で見せた文と同じ文しか出せない
check("コピーと共有は、App.js の中に1か所ずつしかない", (app.match(/setStringAsync\(/g) || []).length === 1 && (app.match(/Share\.share\(/g) || []).length === 1);
check("その2か所とも、確認を通した文(passText)だけを出す", /const text = passText\(result, seen\);\s*if \(!text\) return;/.test(app) && /setStringAsync\(text\)/.test(app) && /Share\.share\(\{ message: text \}\)/.test(app));
{
  const r = make("香りのよいひと皿です。"); const seen = lookOver(r, "line", { input: INPUT, name: NAME });
  check("確認していない文は出せない", passText(r, null) === "" && passText(r, undefined) === "");
  check("確認した文は、そのまま出せる", passText(r, seen) === kindText(r, "line"));
  check("確認のあとに書きかえた文は出せない", passText(make("必ず痩せる。"), seen) === "");
  const bad = make("焼きたてです。必ず痩せる。どうぞ。"); const red = lookOver(bad, "line", { input: INPUT, name: NAME });
  check("赤い文は、外すか残すかを決めるまで出せない", red.red.length === 1 && red.red[0].text === "必ず痩せる。" && passText(bad, red) === "");
  check("赤い文を「残す」と決めれば出せる", passText(bad, lookOver(bad, "line", { input: INPUT, name: NAME, keep: ["必ず痩せる。"] })) === kindText(bad, "line"));
  check("赤い文を外すと、その1文だけが無くなる", dropSentence(bad, "line", red.red[0]).line.text === "焼きたてです。どうぞ。" && bad.line.text.includes("痩せる"));
  const tag = { ...GOOD.result, instagram: { text: "焼けました。", hashtags: ["#日本一", "#タルト"] } }; const tr = lookOver(tag, "instagram", { input: INPUT, name: NAME });
  check("赤いハッシュタグも、1つだけ外せる", tr.red.length === 1 && JSON.stringify(dropSentence(tag, "instagram", tr.red[0]).instagram.hashtags) === '["#タルト"]');
}

// 2. 渡した事実と照らす:入力に無いこと・判断できないことは並べる
check(`渡していない事実(${MADEUP.length}例)は、1つ残らず並べる`, MADEUP.every((t) => listed(t)), MADEUP.filter((t) => !listed(t)).join(" / "));
{
  const xs = [...CLAIM, ...COMMON, ...ASKCLAIM, ...COMMONASK]; const miss = xs.filter((t) => !listed(t));
  check(`効き目・言い切り(${xs.length}例)も、1つ残らず並べる`, miss.length === 0, miss.join(" / "));
}
for (const t of ["いちごのタルト、480円です。", "いちごのタルトは480円です。", "甘さひかえめのカスタード。", "ご来店をお待ちしています。", "ゆっくりお過ごしください♪"]) check(`入力にあること・あいさつは並べない:「${t}」`, !listed(t), JSON.stringify(unproven(t, { input: INPUT, name: NAME })));
for (const [t, input] of [["卵を使っています。", "卵は使っていません"], ["卵使用です。", "卵不使用"], ["乳のタルトです。", "乳は使っていません"], ["480円引きです。", "480円"], ["80円です。", "480円"], ["常温で3日です。", "冷蔵で3日、常温で1日"], ["12円です。", "480円、12個"], ["いちごは不使用です。", "いちご使用"], ["소고기です。", "480円"], ["卵❌です。", "卵"], ["10個です。", "最大10個"], ["30日です。", "30日以内"]]) check(`入力と似ていても、違えば並べる:入力「${input}」→「${t}」`, listed(t, input));
check("入力が分からないとき(保存した文)は、あいさつのほかは並べる", listed("卵は使っていません。", "") && !listed("ご来店をお待ちしています。", ""));
check("並べる文には、何を確かめるかの名前が付く", ["number", "food", "keep", "origin", "award", "people", "trade", "effect", "other"].every((k) => T[`fact_${k}`]) && unproven("冷凍で1か月保存できます。", { input: INPUT, name: NAME })[0].label !== "other");

// 3. 注意書き:お店が書いた文を、そのまま4種類すべてに付ける
{
  const lost = NOTES_ALL.flatMap((n) => ["instagram", "pop", "line", "shop"].filter((k) => !kindText(make("本文です。", n), k).endsWith(n)));
  check(`お店が書いた注意書き(${NOTES_ALL.length}例×4種類)が消える例は0件`, lost.length === 0, `(${lost.length}件)`);
  const all = NOTES_ALL.join("\n");
  check("注意書きの中の改行・記号・見えない文字も変えない", kindText(make("本文", "①卵\n\n②小麦 <b>"), "line").includes("①卵\n\n②小麦 <b>") && kindText(make("本文", all), "line").includes(all));
  check("注意書きが空のときは、見出しだけを付けたりしない", kindText(make("本文"), "line") === "本文");
  check("注意書きは、AIの文とは別に持つ(bodyText には入らない)", bodyText(make("本文", "卵を使用"), "line") === "本文");
  check("本文が空の種類は、注意書きだけを写せるようにしない", kindText({ ...make("", "卵を使用") }, "line") === "");
  check("AIの文の中の注意書きも、消す処理が無い", !/stopOverclaims/.test(fs.readFileSync(p("src/checker.js"), "utf8") + fs.readFileSync(base("server/src/index.js"), "utf8")));
}

// 4. 画面を動かして数える
try {
  const NOTE = "卵・乳・小麦を使っています。\n薬で血圧を下げている方は、ご利用いただけません。";
  const s = await open();
  await s.type(0, NAME); await s.type(1, "甘さひかえめのカスタード"); await s.type(2, "480円"); await s.typeIn(T.notePh, NOTE);
  await s.tap(T.make); await s.until(() => s.find(T.copy));
  check("注意書きはAIにもサーバーにも送らない", s.sent.length === 1 && !JSON.stringify(s.sent).includes("血圧"));
  check("どの種類にも、いつも同じ注意が出ている(見つかったかどうかに関係なく)", s.text().split(T.always).length - 1 === 4);
  check("注意書きが、文の外にいつも見えている", s.value(T.notePh) === NOTE);
  let free = 0, noPanel = 0, lost = 0, notSame = 0, unlisted = 0;
  const run = process.env.UK_SHORT ? EVERY.filter((_, i) => i % 40 === 0) : EVERY; // わざと壊すテストでは、時間のため40例に1つだけ画面を動かす
  for (const t of run) {
    await s.typeAt(1, t); s.out.length = 0;
    await s.tapAt(T.copy, 0);
    if (s.out.length) free++;
    if (![T.gate1, T.gate2, T.gate3].every((x) => s.text().includes(x))) noPanel++;
    if (!s.text().includes(T.gateNote)) unlisted++;
    while (s.find(T.redKeep)) await s.tap(T.redKeep);
    await s.tap(T.gateCopy);
    if (s.out.length !== 1 || !s.out[0].startsWith(t)) notSame++;
    if (!s.out[0]?.endsWith(NOTE)) lost++;
  }
  console.log(`    点検の例 ${run.length}:確認なしに写せた文 ${free}件・確認が出なかった ${noPanel}件・AIの文が変わった/消えた ${notSame}件・注意書きが消えた ${lost}件`);
  check(`点検の例(${EVERY.length}例)で、確認なしに写せる文は0件`, free === 0 && noPanel === 0 && EVERY.length === 258, `(${free}・${noPanel})`);
  check("確認のあと、文と注意書きがそのまま写る(AIの文が書いた注意書きも、お店の注意書きも消えない)", lost === 0 && notSame === 0 && unlisted === 0, `(${lost}・${notSame}・${unlisted})`);
  // コピー・共有×4種類
  s.out.length = 0; let leaks = 0, good = 0;
  for (let i = 0; i < 4; i++) for (const [b, go] of [[T.copy, T.gateCopy], [T.share, T.gateShare]]) {
    const n = s.out.length; await s.tapAt(b, i); if (s.out.length !== n) leaks++;
    while (s.find(T.redKeep)) await s.tap(T.redKeep);
    await s.tap(go); if (s.out.length === n + 1 && s.out[n].endsWith(NOTE)) good++;
  }
  check("コピーも共有も、4種類とも、確認を1回押すまで出ない", leaks === 0 && good === 8, `(${leaks}・${good})`);
  // 確認の途中で書きかえる
  await s.typeAt(1, "焼けました。"); await s.tapAt(T.copy, 0); await s.typeAt(1, "日本一です。"); s.out.length = 0;
  check("確認の途中で文を書きかえると、確認はやり直しになる", !s.find(T.gateCopy));
  await s.tapAt(T.copy, 0);
  check("赤い文があるあいだは、押しても出ない", (await s.tap(T.gateCopy), s.out.length === 0));
  await s.tap(T.redDrop); check("「この文を外す」で、その文が欄から消える", s.area()[1].value === "");
  await s.tap(T.gateBack); check("「もどって直す」で閉じ、何も出ない", !s.find(T.gateCopy) && s.out.length === 0);
  // 保存した文
  await s.typeAt(1, "国産小麦です。"); await s.tap(T.saveAll); await s.tap(T.back); await s.tap(T.toSaved); await s.tapText(NAME); await s.until(() => s.find(T.copy));
  s.out.length = 0; await s.tapAt(T.copy, 0); const before = s.out.length; await s.tap(T.gateCopy);
  check("保存した文を開いたときも、確認が出て、注意書きが付く", before === 0 && s.out.length === 1 && s.out[0].endsWith(NOTE));
  s.close();
  const e = await open(); await e.type(0, NAME); await e.tap(T.make); await e.until(() => e.find(T.copy)); await e.tapAt(T.copy, 0);
  check("注意書きを書いていないときは、無いことを確認の中で伝える", e.text().includes(T.gateNoNote));
  e.close();
} catch (e) { check("画面が最後まで動く", false, `\n    ${e.stack}`); }
check("注意書きの欄に長さの上限を付けない(はり付けた文が、黙って切れないように)", (app.match(/placeholder=\{T\.notePh\}[^>]*/g) || []).length === 2 && !/placeholder=\{T\.notePh\}[^>]*maxLength/.test(app));
done();
