// 「確認なしに写せる文」と「消える注意書き」が、どちらも0件であることを確かめる。 node test/check_gate.mjs
// 危ない言葉を見つけられたかどうかに関係なく、どの文でも必ず確認が出ることを、画面を動かして数える。
import fs from "fs";
import { p, base, imp, checker } from "./_root.mjs";
import { open, GOOD } from "./_screen.mjs";
import { EVERY, NOTES_ALL, PLAIN, MADEUP, CLAIM, COMMON, ASKCLAIM, COMMONASK } from "./review3.mjs";
import { SHOPS, SEALED, STONE_INPUT, STONE_NAME, SEALED_STONE, KANA } from "./review4.mjs";
import { SHOPS as SHOPS5, MIX5, PRICE5, OWN_MIX } from "./review5.mjs";
const { check, done } = checker();
const app = fs.readFileSync(p("App.js"), "utf8");
const { T, fmt } = await imp(p("src/texts.js"));
const { kindText, bodyText } = await imp(p("src/compose.js"));
const { ASK_EACH, TAP_LOCK_MS } = await imp(p("src/config.js"));
const { lookOver, passText, dropSentence } = await imp(p("src/gate.js"));
const { unproven, manyItems } = await imp(p("src/facts.js"));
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
for (const [t, input] of [["卵を使っています。", "卵は使っていません"], ["卵使用です。", "卵不使用"], ["乳のタルトです。", "乳は使っていません"], ["乳です。", "乳は使っていません"], ["480円引きです。", "480円"], ["80円です。", "480円"], ["常温で3日です。", "冷蔵で3日、常温で1日"], ["12円です。", "480円、12個"], ["いちごは不使用です。", "いちご使用"], ["소고기です。", "480円"], ["卵❌です。", "卵"], ["10個です。", "最大10個"], ["30日です。", "30日以内"]]) check(`入力と似ていても、違えば並べる:入力「${input}」→「${t}」`, listed(t, input));
{
  let n = 0; for (const s of SHOPS) for (const k of ["instagram", "pop", "line", "shop"]) n += lookOver(s.out, k, { input: Object.values(s.in).join("\n"), name: s.in.name }).list.length;
  check(`ふつうの文は並べすぎない(お店6つ・24種類ぶんの128文のうち62以下。はじめは96)`, n <= 62, `(${n})`);
  const m = [...SEALED.filter((t) => !listed(t)), ...SEALED_STONE.filter((t) => !unproven(t, { input: STONE_INPUT, name: STONE_NAME }).length)];
  check(`減らしても、封をした危ない文(${SEALED.length + SEALED_STONE.length}例。渡した数字を使った物・問いかけの形も)は、1つ残らず並べる`, m.length === 0, m.join(" / "));
  const kana = KANA.filter((v) => ["", "この味は", "新しい香りで", "朝、", "自分も"].some((a) => !listed(`${a}${v}。`)));
  check(`ひらがなだけの言い切り(${KANA.length}例)も並べる`, kana.length === 0, kana.join(" / "));
  const mix = (xs) => xs.filter(([input, t, name = ""]) => !unproven(t, { input, name }).length).map((x) => x[1]);
  for (const [n, xs] of [["点検の組み合わせちがい", MIX5], ["値段の取りちがえ", PRICE5], ["自分で書いて封をした組み合わせちがい", OWN_MIX]]) check(`${n}(${xs.length}例)は、1つ残らず並べる`, mix(xs).length === 0, mix(xs).join(" / "));
  const five = (k) => SHOPS5.flatMap((s) => s[k].filter((t) => t.split(" ").some((x) => unproven(t.startsWith("#") ? x : t, { input: `${Object.values(s.in).join("\n")}\n${s.note}`, name: s.in.name }).length)));
  check(`5回目の点検のお店5軒:ふつうの文60のうち、並ぶのは33以下(前は31)`, five("ok").length <= 33, `(${five("ok").length})`);
  check("5回目の点検のお店5軒:危ない文60は、1つ残らず並べる", five("bad").length === 60, `(${five("bad").length})`);
  check("正しい値段・組み合わせは並べない", [["大人800円、子ども400円。", "大人800円です。"], ["200g 1,600円、500g 3,200円。", "500g 3,200円です。"], ["クッキーは小麦を使用。ゼリーは米粉を使用。", "ゼリーは米粉を使用。"]].every(([input, t]) => !unproven(t, { input }).length));
  check("「静かに」を食べ物の「かに」と取りちがえない", unproven("静かに過ごせます。", { input: "" })[0].label === "other" && unproven("かにを入れました。", { input: "" })[0].label === "food");
  check("数字と単位が入力と同じで、ほかに入力に無い言葉が無ければ並べない。1つでも違えば並べる", !listed("いちごのタルト、480円。") && listed("480円で願いがかないます。") && listed("481円です。"));
  const r = lookOver({ ...make(""), instagram: { text: "", hashtags: ["#夜の海", "#国産", "#星"] } }, "instagram", { input: INPUT, name: NAME }).list;
  check("ハッシュタグは1行にまとめ、中身は1つも省かない", r.length === 1 && r[0].text === "#夜の海 #国産 #星" && r[0].label === "origin", JSON.stringify(r));
}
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
    await s.edit(0); await s.typeAt(1, t); s.out.length = 0;
    await s.tapAt(T.copy, 0);
    if (s.out.length) free++;
    if (![T.gate1, T.gate2, T.gate3].every((x) => s.text().includes(x))) noPanel++;
    if (!s.text().includes(T.gateNote)) unlisted++;
    while (s.find(T.redKeep)) await s.tap(T.redKeep);
    while (s.find(T.sayTrue)) await s.tap(T.sayTrue);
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
    while (s.find(T.sayTrue)) await s.tap(T.sayTrue);
    await s.tap(go); if (s.out.length === n + 1 && s.out[n].endsWith(NOTE)) good++;
  }
  check("コピーも共有も、4種類とも、確認を1回押すまで出ない", leaks === 0 && good === 8, `(${leaks}・${good})`);
  // 確認の途中で書きかえる
  await s.edit(0); await s.typeAt(1, "焼けました。"); await s.tapAt(T.copy, 0); await s.edit(0);
  check("確認の途中で文を書きかえようとすると、確認はやり直しになる", !s.find(T.gateCopy));
  await s.typeAt(1, "日本一です。"); s.out.length = 0; await s.tapAt(T.copy, 0);
  check("赤い文があるあいだは、押しても出ない", (await s.tap(T.gateCopy), s.out.length === 0));
  await s.tap(T.redDrop); check("「この文を外す」で、その文が消える", !s.text().includes("日本一です。"));
  await s.tap(T.gateBack); check("「もどって直す」で閉じ、何も出ない", !s.find(T.gateCopy) && s.out.length === 0);
  // 保存した文
  await s.edit(0); await s.typeAt(1, "必ず痩せる。"); await s.tap(T.editDone); await s.edit(2); await s.typeAt(1, "必ず痩せる。"); await s.tapAt(T.copy, 0); await s.tap(T.redKeep); await s.tap(T.gateBack); await s.tapAt(T.copy, 2);
  check("赤い文の「残す」は、種類ごとに決める(ほかの種類へは効かない)", !!s.find(T.redKeep)); await s.tap(T.gateBack);
  await s.edit(0); await s.typeAt(1, "国産小麦です。"); await s.tap(T.saveAll); await s.tap(T.back); await s.tap(T.toSaved); await s.tapText(NAME); await s.until(() => s.find(T.copy));
  s.out.length = 0; await s.tapAt(T.copy, 0); const before = s.out.length; while (s.find(T.sayTrue)) await s.tap(T.sayTrue); await s.tap(T.gateCopy);
  check("保存した文を開いたときも、確認が出て、注意書きが付く", before === 0 && s.out.length === 1 && s.out[0].endsWith(NOTE));
  s.close();
  const e = await open(); await e.type(0, NAME); await e.tap(T.make); await e.until(() => e.find(T.copy)); await e.tapAt(T.copy, 0);
  check("注意書きを書いていないときは、無いことを確認の中で伝える", e.text().includes(T.gateNoNote));
  e.close();
} catch (e) { check("画面が最後まで動く", false, `\n    ${e.stack}`); }
// 4a. 品物が2つ以上あるときは、組を見るよう伝える(並べる決まりは変えない。行が分かれた取りちがえは、機械では並ばないため)
{
  const two = ["Mサイズ 1,200円、Lサイズ 1,500円", "100g 500円、300g 1,300円", "シャンプー1,000円 パーマ7,000円", "クッキー 小麦、ゼリー 卵", "プリン 卵入り、寒天 卵なし", "ジャム 開封後は冷蔵、クラッカー 常温", "大人800円\n子ども400円"];
  check(`値段・原材料・保存の話が2つ以上ある入力(${two.length}例)で、しるしが付く`, two.every((t) => manyItems(t)), two.filter((t) => !manyItems(t)).join(" / "));
  const one = ["1切れ 480円(税込)", "北海道の大豆を使い、毎朝手作り。\n1丁 280円", "1日20個まで。12月だけ", "", "綿100%\n1,200円", "国産レモンの皮入り\n冷蔵で3日\n420円"];
  check(`1つだけの入力(${one.length}例)では付かない(いつも出ると読まれないため)`, one.every((t) => !manyItems(t)), one.filter((t) => manyItems(t)).join(" / "));
  const r = make("Lサイズです。\n1,200円です。"); const o = { input: "お品書き\nMサイズ 1,200円、Lサイズ 1,500円", name: "お品書き" };
  check("2行に分かれた取りちがえは並ばないが、しるしは付く", lookOver(r, "line", o).many === true && lookOver(make("焼きました。"), "line", { input: "480円" }).many === false);
  check("入力が分からないとき(保存した文)は、文の中に2つ以上あれば付く", lookOver(make("M 1,200円\nL 1,500円"), "line", { input: "" }).many === true);
}
try {
  const s = await open(); await s.type(0, NAME); await s.type(2, "大 900円、小 600円"); await s.tap(T.make); await s.until(() => s.find(T.copy)); await s.tapAt(T.copy, 0);
  check("写す前の画面に、どの品物の値段・原材料か、組を見るよう出る", s.text().includes(T.gatePairs) && /どの品物/.test(T.gatePairs) && /組/.test(T.gatePairs) && T.gatePairs.length <= 50); s.close();
  const n = await open(); await n.type(0, NAME); await n.type(2, "480円"); await n.tap(T.make); await n.until(() => n.find(T.copy)); await n.tapAt(T.copy, 0);
  check("品物が1つの入力では出ない", !!n.find(T.gateCopy) && !n.text().includes(T.gatePairs)); n.close();
} catch (e) { check("組の知らせの試しが最後まで動く", false, `\n    ${e.message}`); }

// 4b. 体に関わる文は1つずつ「本当」を押す・二度押しで先へ進まない
{
  const cfg = fs.readFileSync(p("src/config.js"), "utf8");
  check("1つずつ押す種類は、config.js の1か所(ASK_EACH)で決める", JSON.stringify(ASK_EACH) === '["effect","food","keep"]' && (app + fs.readFileSync(p("src/gate.js"), "utf8")).split('"keep"').length === 1 && /ASK_EACH/.test(cfg));
  check("二度押しを止める長さは1秒", TAP_LOCK_MS === 1000);
  const r = make("冷凍で1か月保存できます。小麦は使っていません。夜の海の色です。"); const o = { input: INPUT, name: NAME };
  const a = lookOver(r, "line", o); check("効き目・原材料・日持ちの文は、「本当」を押すまで出せない", a.each.length === 2 && passText(r, a) === "");
  check("1つ残っていても出せない。全部押せば出せる", passText(r, lookOver(r, "line", { ...o, yes: ["小麦は使っていません。"] })) === "" && passText(r, lookOver(r, "line", { ...o, yes: ["小麦は使っていません。", "冷凍で1か月保存できます。"] })) === kindText(r, "line"));
  check("設定を空にすると、この形が切れる(1回押すだけに戻る)", passText(r, lookOver(r, "line", { ...o, askEach: [] })) === kindText(r, "line"));
}
try {
  const s = await open(GOOD, { lock: 1000 }); await s.type(0, NAME); await s.tap(T.make); await s.until(() => s.find(T.copy));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)); const many = async (t, n) => { for (let i = 0; i < n; i++) { (s.find(t) || s.find(T.gateCopy))?.click(); await wait(100); } };
  await s.edit(0); await s.typeAt(1, "必ず痩せる。"); await s.tapAt(T.copy, 0); await wait(1100);
  await many(T.redKeep, 14); check("赤い文が1つの時、「残す」を14回(1.4秒)連打しても写らない", s.out.length === 0 && !s.find(T.redKeep));
  await wait(1100); await s.tap(T.gateCopy); check("1秒あけて押せば写る", s.out.length === 1);
  await wait(1100); await s.edit(0); await s.typeAt(1, "必ずやせます。\n日本一です。\n冷凍で1か月保存できます。\n小麦は使っていません。"); s.out.length = 0; await s.tapAt(T.copy, 0); await wait(1100);
  const left = () => s.all(T.redKeep).length + s.all(T.sayTrue).length; const before = left(); await many(T.redKeep, 5);
  check("連打で、次の文まで決めてしまわない(1つだけ進む)", before === 4 && left() === 3, `(${before}→${left()})`);
  await wait(1100); await s.tap(T.redKeep); await wait(1100); await many(T.sayTrue, 5); check("「本当」の連打でも、1つしか進まず、写らない", s.all(T.sayTrue).length === 1 && s.out.length === 0, `(${s.all(T.sayTrue).length})`);
  await wait(1100); await s.tap(T.sayTrue); await wait(1100); await s.tap(T.gateCopy); check("全部「本当」を押した後に写せる", s.out.length === 1);
  await wait(1100); await s.edit(2); await s.typeAt(1, "小麦は使っていません。"); await s.tapAt(T.copy, 2); await wait(1100);
  check("1度「本当」とした同じ文は、ほかの種類では聞かない", s.all(T.sayTrue).length === 0 && !!s.find(T.gateCopy));
  s.close();
} catch (e) { check("二度押しの試しが最後まで動く", false, `\n    ${e.message}`); }

// 5. 確認を通らずに写せる道(長押し・キーボードのコピー)
try {
  const s = await open(); await s.type(0, NAME); await s.tap(T.make); await s.until(() => s.find(T.copy));
  check("できた文は、ふだんは欄ではなく、選べない文字で見せる(キーボードのコピーでも写せない)", s.area().length === 1 && s.unselectable("焼けました。"));
  await s.edit(0); check("「文を書きかえる」を押したときだけ、その種類が欄になる", s.area().length === 3 && s.area()[1].value === "焼けました。");
  await s.tapAt(T.copy, 0); check("確認を開くと、欄は閉じる", s.area().length === 1);
  s.close();
} catch (e) { check("選べない文字の試しが最後まで動く", false, `\n    ${e.message}`); }
check("書きかえの欄は、長押しのメニューを出さない", /<TextInput[^>]*contextMenuHidden[^>]*fieldValue\(result, kind, field\)/.test(app));

// 6. 注意書きは、画面を行き来しても消えない
try {
  const s = await open(); await s.type(0, NAME); await s.typeIn(T.notePh, "卵を使用"); await s.tap(T.make); await s.until(() => s.find(T.copy));
  await s.typeIn(T.notePh, "卵・そばを使用"); await s.tap(T.back);
  check("できた文の画面で書き足した注意書きは、入力の画面にも入っている", s.value(T.notePh) === "卵・そばを使用", s.value(T.notePh));
  await s.tap(T.make); await s.until(() => s.find(T.copy)); await s.tapAt(T.copy, 0); await s.tap(T.gateCopy);
  check("もう一度つくっても、書き足した注意書きが付く", s.out.at(-1)?.endsWith("卵・そばを使用"));
  await s.tap(T.saveAll); await s.typeIn(T.notePh, "卵・そば・くるみを使用"); await s.edit(0); await s.typeAt(1, "あとで直した文"); await s.tap(T.back); await s.tap(T.toSaved); await s.tapText(NAME); await s.until(() => s.find(T.copy));
  check("保存した後に書き足した注意書きと文も、保存した文に入る", s.value(T.notePh) === "卵・そば・くるみを使用" && s.text().includes("あとで直した文"), s.value(T.notePh));
  await s.typeIn(T.notePh, "卵・そば・くるみ・乳を使用"); await s.tap(T.back); await s.tap(T.back);
  check("いまの商品の保存した文で書き足した注意書きも、入力の画面に入る", s.value(T.notePh) === "卵・そば・くるみ・乳を使用", s.value(T.notePh));
  await s.type(0, "べつの品"); await s.typeIn(T.notePh, "えびを使用"); await s.tap(T.make); await s.until(() => s.find(T.copy)); await s.tap(T.back);
  await s.tap(T.toSaved); await s.tapText(NAME); await s.until(() => s.find(T.copy));
  check("別の商品をつくっても、保存した文の注意書きは変わらない", s.value(T.notePh) === "卵・そば・くるみ・乳を使用", s.value(T.notePh));
  await s.typeIn(T.notePh, "前の商品だけの注意"); await s.tap(T.back); await s.tap(T.back);
  check("前の商品の保存した文を直しても、入力の画面の注意書きは変わらない", s.value(T.notePh) === "えびを使用", s.value(T.notePh));
  s.close();
} catch (e) { check("注意書きの行き来の試しが最後まで動く", false, `\n    ${e.message}`); }

try {
  const s = await open(); await s.type(0, NAME); await s.typeIn(T.notePh, "卵を使用"); await s.tap(T.make); await s.until(() => s.find(T.copy)); await s.tap(T.saveAll); await s.tap(T.back);
  await s.typeIn(T.notePh, "卵・くるみを使用"); await s.tap(T.backToResult); await s.tapAt(T.copy, 0); await s.tap(T.gateCopy);
  check("入力へ戻って書き足した注意書きが、「さっきつくった文」のコピーに入る", s.out.at(-1)?.endsWith("卵・くるみを使用"), s.out.at(-1));
  await s.tap(T.back); await s.tap(T.toSaved); await s.tapText(NAME); await s.until(() => s.find(T.copy));
  check("その注意書きは、保存した文にも入る", s.value(T.notePh) === "卵・くるみを使用", s.value(T.notePh));
  await s.tap(T.back); await s.tap(T.back);
  await s.type(0, "べつの品"); await s.typeIn(T.notePh, "えびを使用"); await s.tap(T.backToResult);
  check("商品名を変えた後は、前の文に別の商品の注意書きを付けず、違うことを知らせる", s.value(T.notePh) === "卵・くるみを使用" && s.text().includes(T.noteDiffers) && s.text().includes("えびを使用"));
  await s.tap(T.noteUse); check("知らせのボタンで、入力の画面の注意書きに替えられる", s.value(T.notePh) === "えびを使用" && !s.text().includes(T.noteDiffers));
  // 注意書きを消してから戻っても、文と保存した文の注意書きは空にしない
  await s.typeIn(T.notePh, "卵・くるみを使用"); await s.tap(T.back); await s.type(0, NAME); await s.typeIn(T.notePh, ""); await s.tap(T.backToResult);
  check("入力の注意書きを空にして戻っても、前の文の注意書きは消えず、違うことを知らせる", s.value(T.notePh) === "卵・くるみを使用" && s.text().includes(T.noteDiffers), s.value(T.notePh));
  await s.tap(T.back); await s.typeIn(T.notePh, "卵・くるみ・えびを使用"); await s.tap(T.toSaved); await s.tapText(NAME); await s.until(() => s.find(T.copy));
  check("「保存した文」から同じ商品を開いたときも、入力の注意書きと違えば知らせる", s.value(T.notePh) === "卵・くるみを使用" && s.text().includes(T.noteDiffers) && s.text().includes("えびを使用"), s.value(T.notePh));
  s.close();
} catch (e) { check("「さっきつくった文」の試しが最後まで動く", false, `\n    ${e.message}`); }

// 7. 月の上限で止まっている間は、会員をすすめず、売らない
try {
  const s = await open(GOOD, { shop: true });
  const month = { paid: false, left: 0, paused: true }; const buy = fmt(T.buyMonthly, { price: "980円" });
  await s.tap(T.settings); s.server.status = month; await s.tap(buy);
  check("開いたままの間に止まったときも、買う直前に確かめて、買わせない", s.bought.length === 0 && s.text().includes(T.planPaused));
  check("止まっている間は、購入のボタンが押せない", s.disabled(buy) && s.disabled(fmt(T.buyYearly, { price: "980円" })));
  check("「購入を復元する」と「解約」は、いつも使える", !s.disabled(T.restore) && !!s.find(T.restore) && !s.disabled(T.manage) && !!s.find(T.manage));
  await s.tap(T.back); check("残りの回数の代わりに、止まっていることを出す", s.text().includes(T.leftPaused) && !/今日はあと/.test(s.text()));
  s.server.status = { paid: false, left: 3, paused: false }; await s.tap(T.settings); await s.tick();
  check("月が変わって設定を開き直すと、また押せる", !s.disabled(buy));
  s.server.status = null; await s.tap(buy);
  check("止まっているか確かめられないときも、買わせない", s.bought.length === 0 && s.text().includes(T.buyCheckFailed));
  s.server.status = { paid: false, left: 3, paused: false }; await s.tap(buy);
  check("止まっていなければ買える", s.bought.length === 1 && s.bought[0] === "monthly");
  s.close();
} catch (e) { check("購入の試しが最後まで動く", false, `\n    ${e.message}`); }
check("注意書きの欄に長さの上限を付けない(はり付けた文が、黙って切れないように)", (app.match(/placeholder=\{T\.notePh\}[^>]*/g) || []).length === 2 && !/placeholder=\{T\.notePh\}[^>]*maxLength/.test(app));
done();
