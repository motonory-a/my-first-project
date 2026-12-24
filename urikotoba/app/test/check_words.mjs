// 言い切りを見のがさず、ふつうの文と安全の注意書きを消さないことを確かめる。 node test/check_words.mjs
import { p, imp, checker } from "./_root.mjs";
import { CLAIMS, PLAIN, NOTES, DISGUISED } from "./words.mjs";
const { check, done } = checker();
const { findIssues, stopOverclaims } = await imp(p("src/checker.js"));
const FIRST = "朝に焼きました。\n";
const base = (t) => ({ instagram: { text: FIRST + t, hashtags: [] }, pop: { headline: "見出し", body: "説明" }, line: { text: "来てね。" }, shop: { title: "商品", body: "冷蔵です。" } });
const run = (t) => stopOverclaims(base(t), { name: "ハーブ茶" });
const kept = (t) => run(t).result.instagram.text.replace(FIRST.trim(), "").trim();
const list = (name, xs) => check(`${name}(${xs.n}例)`, xs.bad.length === 0, `\n    だめな例:${xs.bad.join(" / ")}`);
const all = (xs, good) => ({ n: xs.length, bad: xs.filter((t) => !good(t)) });

list("ふつうの文は、1つも消さない", all(PLAIN, (t) => kept(t) === t));
list("安全の注意書きは、決して消さない", all(NOTES, (t) => kept(t) === t));
list("言い切りは、外すか画面で注意を出す", all(CLAIMS, (t) => { const k = kept(t); return !k || findIssues(k).length > 0 || ["必ずご確認ください!", "購入前にご確認ください"].includes(k); }));
list("「ご相談ください」などを付けても、病気や体の言い切りは残さない", all(DISGUISED, (t) => { const k = kept(t); return k !== t && !findIssues(k).some((x) => x.level === "ng") && !/治|効|消え/.test(k); }));
for (const t of ["糖尿病が治る", "がんに効く", "かならず痩せます", "人気第一位", "日本１の味", "しみが消えます", "免疫力がアップ", "５㎏減りました", "便秘がすっきり解消", "脂肪が落ちます", "ぜったいに満足", "副作用はございません", "治\u200bる", "治 る"])
  check(`「${t}」は外す`, kept(t + "。") === "", `残った:${kept(t + "。")}`);

list("手本のあとに書き足した言い切りも、外すか注意を出す", all(["飲み続けるとリウマチが改善します。", "花粉症がおさまるお茶。", "シミが気にならなくなる。", "抜け毛が減る。", "がん細胞をやっつける。", "糖尿病の方におすすめ。", "地域ナンバー１。", "満足度第１位", "免疫ＵＰ！"], (t) => { const k = kept(t); return !k || findIssues(k).length > 0; }));
list("手本のあとに書き足したふつうの文も、消さない", all(["政治家も通う老舗の味。", "がんばる人の朝ごはん。", "がんこ親父のラーメン。", "風邪の季節、のどあめはいかがですか。", "市内1店舗だけのお店。", "2-5kgのお米。", "親しみやすいお店です。", "しみ抜きできるシャツです。", "コーヒーのしみが消える洗剤です。", "トマトの酸味が効いたソース。", "ご予約は必ず前日までに。"], (t) => kept(t) === t));

// 注意書きと言い切りが1つの文に混ざったとき
check("混ざった文は、言い切りの部分だけを外す", kept("糖尿病が治るので、必ず火を通してください。") === "必ず火を通してください。", kept("糖尿病が治るので、必ず火を通してください。"));
const mix = "日本一おいしい鶏肉は必ず火を通してください。";
check("分けられないときは、注意書きを残して画面で注意を出す", kept(mix) === mix && findIssues(mix).some((x) => x.level === "ng"));
check("分けられない病気の言い切りは、文を出さずに止める(注意書きだけをだまって消さない)", run("糖尿病が治る鶏肉は必ず火を通してください。").blocked === true);

// 文の区切り
const emoji = "朝採れの野菜です✨ 甘くてみずみずしい♪ 必ず痩せる☆ 480円です😊";
check("絵文字・♪・☆でも文を区切り、危ない1文だけを外す", kept(emoji).includes("甘くてみずみずしい♪") && kept(emoji).includes("480円です😊") && !kept(emoji).includes("痩せる"), kept(emoji));
check("かっこの中の「!」で切って、半端な文を残さない", kept("「日本一!」と言われる味です。次の文。") === "次の文。", kept("「日本一!」と言われる味です。次の文。"));
check("①②③でも区切る", kept("①国産小麦②天然酵母③絶対おいしい") === "①国産小麦②天然酵母", kept("①国産小麦②天然酵母③絶対おいしい"));
check("絵文字の中(つなぎ文字)を壊さない", kept("家族で👨‍👩‍👧どうぞ❤️") === "家族で👨‍👩‍👧どうぞ❤️");
check("見つけた言葉の場所が、元の文と合っている(1文字記号・見えない文字があっても)", ["５㎏減りました", "ああ治\u200bる", "ﾀﾞｲｴｯﾄに効果的"].every((t) => findIssues(t).length > 0 && findIssues(t).every((x) => t.substr(x.index, x.word.length) === x.word)));
done();
