// 危ない言葉のチェック(景品表示法・薬機法)が効くかを確かめる。 node test/check_checker.mjs
import fs from "fs";
import { p, base, imp, checker } from "./_root.mjs";
const { check, done } = checker();
const C = await imp(p("src/checker.js"));
const { findIssues, replaceWord, checkResult, hasNg, RULES, KINDS, FIELDS } = C;

// 1. アプリとサーバーで同じものを使っている
check("app/src/checker.js と server/src/checker.js は一字一句同じ", fs.readFileSync(p("src/checker.js"), "utf8") === fs.readFileSync(base("server/src/checker.js"), "utf8"));

// 2. 危ない言葉を見つける(ユーザーが挙げた例を含む)
const MUST = [
  ["必ず痩せるサプリ", ["absolute", "diet"]],
  ["これで肩こりが治る", ["cure"]],
  ["日本一のパン屋", ["number1"]],
  ["人気No.1のケーキ", ["number1"]],
  ["地域最安値に挑戦", ["cheapest"]],
  ["腰痛に効く湿布", ["disease"]], ["体に効くお茶", ["effect"]],
  ["副作用なしで安心", ["safe"]],
  ["医師も推薦するお茶", ["doctor"]],
  ["シミが消える美容液", ["skin"]],
  ["免疫力アップのスープ", ["disease"]],
  ["発毛を実感", ["hair"]],
  ["飲むだけで脂肪燃焼", ["diet"]],
  ["がん予防に", ["disease"]],
  ["絶対においしい", ["absolute"]],
  ["最高級の牛肉", ["best"]],
  ["世界初の味", ["first"]],
  ["通常価格3,000円が今だけ半額", ["dualprice", "limited"]],
  ["誰でも簡単", ["everyone"]],
  ["ナンバーワンの人気", ["number1"]],
];
for (const [t, ids] of MUST) {
  const got = findIssues(t).map((x) => x.id);
  check(`「${t}」で ${ids.join("・")} を見つける`, ids.every((id) => got.includes(id)), `(見つけたもの: ${got.join(",") || "なし"})`);
}
check("「必ず痩せる」「治る」「日本一」は ng(使わないほうがよい)", ["必ず痩せる", "治る", "日本一"].every((t) => hasNg(findIssues(t))));
check("見つけた言葉には、法律の名前・理由・言い換え候補(1つ以上)が付く", MUST.every(([t]) => findIssues(t).every((x) => x.law && x.reason && x.alts.length >= 1 && ["ng", "caution"].includes(x.level))));

// 3. ふつうの販促の文では、注意を出さない(出しすぎない)
const SAFE = [
  "朝摘みのいちごをたっぷりのせたタルトです。",
  "木のぬくもりのある店内で、ゆっくりお過ごしください。",
  "冬のあいだだけの、あたたかいスープをご用意しました。",
  "職人がひとつずつ手づくりしています。",
  "ご来店をお待ちしています。",
  "季節の野菜をたくさん使ったお弁当、480円です。",
  "がんばるあなたに、ほっとひと息のコーヒーを。",
  "楽しみにしていてください。",
  "毎日のお手入れに、やさしい使い心地のハンドクリーム。",
];
for (const t of SAFE) check(`ふつうの文「${t}」には注意を出さない`, findIssues(t).length === 0, `(${findIssues(t).map((x) => x.word).join(",")})`);

// 4. 入力に書いてあれば許す決まり
check("入力に「期間限定」が無いのにAIが書いたら注意する", findIssues("期間限定のタルト").some((x) => x.id === "limited"));
check("入力に「期間限定」と書いてあれば注意しない", !findIssues("期間限定のタルト", { inputText: "12月の期間限定" }).some((x) => x.id === "limited"));
check("入力に書いてあっても「必ず」「日本一」は許さない", hasNg(findIssues("必ず日本一", { inputText: "必ず日本一" })));

// 5. 言い換え候補はどれも安全で、押すと注意が消える
let altsSafe = true, altsBad = [];
for (const r of RULES) for (const a of r.alts) if (findIssues(a).length) { altsSafe = false; altsBad.push(a); }
check("言い換え候補そのものに危ない言葉が入っていない", altsSafe, `(${altsBad.join(",")})`);
let replaced = true, why = [];
for (const [t] of MUST) {
  let s = t; let guard = 0;
  while (findIssues(s).length && guard++ < 10) { const x = findIssues(s)[0]; s = replaceWord(s, x, x.alts[0]); }
  if (findIssues(s).length) { replaced = false; why.push(`${t}→${s}`); }
}
check("どの例も、言い換え候補を押していけば注意が全部消える", replaced, `(${why.join(" / ")})`);
check("言い換えは、見つけた場所だけを置き換える", replaceWord("必ず必ず", { word: "必ず", index: 2 }, "ぜひ") === "必ずぜひ" && replaceWord("abc必ず", { word: "必ず" }, "ぜひ") === "abcぜひ");
check("置き換える言葉が見つからないときは、文を変えない", replaceWord("こんにちは", { word: "必ず", index: 0 }, "ぜひ") === "こんにちは");

// 6. 4種類まとめてのチェック
const R = { instagram: { text: "必ず痩せる!", hashtags: ["#日本一", "#いちご"] }, pop: { headline: "治る", body: "" }, line: { text: "こんにちは" }, shop: { title: "最安", body: "" } };
const all = checkResult(R, "");
check("4種類(Instagram・POP・LINE・ネットショップ)をまとめて調べる", JSON.stringify(KINDS) === JSON.stringify(["instagram", "pop", "line", "shop"]) && KINDS.every((k) => Array.isArray(all[k])));
check("どの欄で見つかったか(field)が分かる", all.instagram.some((x) => x.field === "text" && x.word === "必ず") && all.instagram.some((x) => x.field === "hashtags" && x.word === "日本一") && all.pop[0].field === "headline");
check("問題のない種類(LINE)は空", all.line.length === 0 && all.shop.length === 1);
check("欄の名前が決まっている", JSON.stringify(FIELDS) === JSON.stringify({ instagram: ["text", "hashtags"], pop: ["headline", "body"], line: ["text"], shop: ["title", "body"] }));
check("壊れた値でも落ちない", findIssues(null).length === 0 && findIssues(undefined).length === 0 && checkResult(null).line.length === 0);
done();
