// 言葉の表(checker.js)の補助の働きを確かめる。 node test/check_words.mjs
// 見のがしが無いことは、ここではなく check_gate.mjs(いつも出る確認・事実との照らし合わせ)で守る。
import { p, imp, checker } from "./_root.mjs";
import { CLAIMS, PLAIN, NOTES, DISGUISED, CLAIMS2, PLAIN2, NOTES2 } from "./words.mjs";
const { check, done } = checker();
const { findIssues, pieces } = await imp(p("src/checker.js"));
const { unproven } = await imp(p("src/facts.js"));
const red = (t) => findIssues(t).some((x) => x.level === "ng");
const list = (name, xs, good) => { const bad = xs.filter((t) => !good(t)); check(`${name}(${xs.length}例)`, bad.length === 0, `\n    だめな例:${bad.join(" / ")}`); };

list("前の点検の言い切りは、赤か黄色の注意が付く", [...CLAIMS, ...CLAIMS2], (t) => findIssues(t).length > 0);
list("お願いの形にした言い切りも、赤い注意が付く", DISGUISED, red);
for (const t of ["痛みが取れるまで、毎日お飲みください。", "シミが消えるまで塗り続けてください。", "血圧を下げたい時は、この一杯をお飲みください。", "血糖値を下げるお薬の代わりに、お飲みください。"]) check(`3回目の点検の止1(お願いの形で注意が消えた)が直っている:「${t}」`, red(t));
list("ふつうの文には、赤い注意を出さない(根拠が要る「一番人気」を除く)", [...PLAIN, ...PLAIN2].filter((t) => !/一番人気/.test(t)), (t) => !red(t));
list("言い切りも注意書きも、事実に無ければ1つ残らず並べる", [...CLAIMS, ...CLAIMS2, ...DISGUISED, ...NOTES, ...NOTES2], (t) => unproven(t, { input: "いちごのタルト 480円", name: "いちごのタルト" }).length > 0);
for (const end of ["ください。", "下さい!", "ないでください。", "しないこと。", "さわらないで!", "お願いします。", "くださいね♪"]) check(`「〜${end}」で終わっても、言い切りには赤い注意が付く`, red(`必ず痩せるので、${end}`));
check("「必ず当日中に…ください」の「必ず」は、赤にしない", !red("必ず当日中においしくお召し上がりください。"));
for (const [t, id] of [["この布団で背骨が正常に整う。", "broad-body"], ["町でもっとも選ばれている味。", "broad-best"], ["看護師が愛用しています。", "broad-who"], ["よその店には負けない味です。", "broad-best"], ["受けたら後悔しません。", "broad-promise"]]) check(`組み合わせで見つける:「${t}」`, findIssues(t).some((x) => x.id === id), JSON.stringify(findIssues(t).map((x) => x.id)));
for (const t of ["糖尿病が治る", "がんに効く", "かならず痩せます", "人気第一位", "日本１の味", "しみが消えます", "免疫力がアップ", "５㎏減りました", "便秘がすっきり解消", "脂肪が落ちます", "ぜったいに満足", "副作用はございません", "治\u200bる", "治 る"]) check(`「${t}」は赤`, red(t));

// 文の区切り
const cut = (t, tags) => pieces(t, tags).map((x) => x.text);
check("文に分けても、1字も失わない(場所も元の文と合う)", [...CLAIMS, ...PLAIN, ...NOTES, "a\n\n b。c", "①国産②天然③味"].every((t) => cut(t).join("") === t && pieces(t).every((x) => t.slice(x.start, x.end) === x.text)));
check("絵文字・♪・☆・改行・①②③で区切る", JSON.stringify(cut("朝です✨甘い♪痩せる☆480円\n①小麦②塩")) === JSON.stringify(["朝です✨", "甘い♪", "痩せる☆", "480円\n", "①小麦", "②塩"]), JSON.stringify(cut("朝です✨甘い♪痩せる☆480円\n①小麦②塩")));
check("かっこの中の「!」では切らない", JSON.stringify(cut("「日本一!」と言われる味です。次の文。")) === JSON.stringify(["「日本一!」と言われる味です。", "次の文。"]));
check("絵文字の中(つなぎ文字)を壊さない", cut("家族で👨‍👩‍👧どうぞ❤️").join("") === "家族で👨‍👩‍👧どうぞ❤️" && cut("家族で👨‍👩‍👧どうぞ❤️").length === 2);
check("ハッシュタグは空白で区切る", JSON.stringify(cut("#a #b!c", true)) === '["#a ","#b!c"]');
check("見つけた言葉の場所が、元の文と合っている(1文字記号・見えない文字があっても)", ["５㎏減りました", "ああ治\u200bる", "ﾀﾞｲｴｯﾄに効果的"].every((t) => findIssues(t).length > 0 && findIssues(t).every((x) => t.substr(x.index, x.word.length) === x.word)));
done();
