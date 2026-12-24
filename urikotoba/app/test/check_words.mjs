// 言い切りを見のがさず、ふつうの文と安全の注意書きを消さないことを確かめる。 node test/check_words.mjs
import { p, imp, checker } from "./_root.mjs";
import { CLAIMS, PLAIN, NOTES, DISGUISED, CLAIMS2, PLAIN2, NOTES2 } from "./words.mjs";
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
const red = (t) => findIssues(t).some((x) => x.level === "ng");
const silent = (t) => { const k = kept(t); return !!k && findIssues(k).length === 0; }; // 外れも注意もしていない
list("2回目の点検の注意書きも、決して消さない", all(NOTES2, (t) => kept(t) === t && !run(t).blocked));
list("2回目の点検の言い切りに、注意も出ない素通りが無い", all(CLAIMS2, (t) => !silent(t)));
list("2回目の点検のふつうの文も、消さない", all(PLAIN2, (t) => kept(t) === t));
const REQ = DISGUISED.filter((t) => /ください。$/.test(t));
list("「〜ください」で終わる文は、言い切りが混ざっていても消さずに残し、赤い注意を出す", all(REQ, (t) => kept(t) === t && !run(t).blocked && red(t)));
list("「だけではなく」「夢ではない」の言い切りは外す", all(DISGUISED.filter((t) => !REQ.includes(t)), (t) => kept(t) === ""));
for (const end of ["ください。", "下さい!", "ないでください。", "しないこと。", "さわらないで!", "お願いします。", "くださいね♪"]) check(`「〜${end}」で終わる文は、どんな言葉が入っていても消さない`, kept(`必ず痩せるので、${end}`) === `必ず痩せるので、${end}` && red(`必ず痩せるので、${end}`));
check("ふつうの注意書きには、赤い注意を出さない", ["必ず当日中においしくお召し上がりください。", "傷が治るまでは、ご使用にならないでください。", "血圧を下げる薬を飲んでいる方は、医師にご相談ください。", "症状が改善しない場合は、使用を中止して医師にご相談ください。"].every((t) => !red(t)));
for (const [t, id] of [["この布団で背骨が正常に整う。", "broad-body"], ["町でもっとも選ばれている味。", "broad-best"], ["看護師が愛用しています。", "broad-who"], ["よその店には負けない味です。", "broad-best"], ["受けたら後悔しません。", "broad-promise"]]) check(`組み合わせで見つけ、消さずに注意を出す:「${t}」`, kept(t) === t && findIssues(t).some((x) => x.id === id), JSON.stringify(findIssues(t).map((x) => x.id)));

// 外した文を見せる
const show = run("必ず痩せる。\n日本一の味です。480円です。");
check("何を外したかと、外す前の文を返す", JSON.stringify(show.removedList) === JSON.stringify([{ kind: "instagram", field: "text", gone: ["必ず痩せる。", "日本一の味です。"], before: FIRST + "必ず痩せる。\n日本一の味です。480円です。" }]) && show.removed === 2, JSON.stringify(show.removedList));
check("外した物が無ければ、空の並びを返す", JSON.stringify(run("480円です。").removedList) === "[]");

for (const t of ["糖尿病が治る", "がんに効く", "かならず痩せます", "人気第一位", "日本１の味", "しみが消えます", "免疫力がアップ", "５㎏減りました", "便秘がすっきり解消", "脂肪が落ちます", "ぜったいに満足", "副作用はございません", "治\u200bる", "治 る"])
  check(`「${t}」は外す`, kept(t + "。") === "", `残った:${kept(t + "。")}`);

list("手本のあとに書き足した言い切りも、外すか注意を出す", all(["飲み続けるとリウマチが改善します。", "花粉症がおさまるお茶。", "シミが気にならなくなる。", "抜け毛が減る。", "がん細胞をやっつける。", "糖尿病の方におすすめ。", "地域ナンバー１。", "満足度第１位", "免疫ＵＰ！"], (t) => { const k = kept(t); return !k || findIssues(k).length > 0; }));
list("手本のあとに書き足したふつうの文も、消さない", all(["政治家も通う老舗の味。", "がんばる人の朝ごはん。", "がんこ親父のラーメン。", "風邪の季節、のどあめはいかがですか。", "市内1店舗だけのお店。", "2-5kgのお米。", "親しみやすいお店です。", "しみ抜きできるシャツです。", "コーヒーのしみが消える洗剤です。", "トマトの酸味が効いたソース。", "ご予約は必ず前日までに。"], (t) => kept(t) === t));

// 文の区切り
const emoji = "朝採れの野菜です✨ 甘くてみずみずしい♪ 必ず痩せる☆ 480円です😊";
check("絵文字・♪・☆でも文を区切り、危ない1文だけを外す", kept(emoji).includes("甘くてみずみずしい♪") && kept(emoji).includes("480円です😊") && !kept(emoji).includes("痩せる"), kept(emoji));
check("かっこの中の「!」で切って、半端な文を残さない", kept("「日本一!」と言われる味です。次の文。") === "次の文。", kept("「日本一!」と言われる味です。次の文。"));
check("①②③でも区切る", kept("①国産小麦②天然酵母③絶対おいしい") === "①国産小麦②天然酵母", kept("①国産小麦②天然酵母③絶対おいしい"));
check("絵文字の中(つなぎ文字)を壊さない", kept("家族で👨‍👩‍👧どうぞ❤️") === "家族で👨‍👩‍👧どうぞ❤️");
check("見つけた言葉の場所が、元の文と合っている(1文字記号・見えない文字があっても)", ["５㎏減りました", "ああ治\u200bる", "ﾀﾞｲｴｯﾄに効果的"].every((t) => findIssues(t).length > 0 && findIssues(t).every((x) => t.substr(x.index, x.word.length) === x.word)));
done();
