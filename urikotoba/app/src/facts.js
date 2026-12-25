// できた文を、お店が渡した事実(入力欄と注意書き)と照らし、事実に無いことが書かれた文を並べる。スマホの中だけで調べる。
//
// 考え方(2026-12-25 作り直し)
// ・「危ない言葉」を探すのではなく、「渡した事実と、無害なあいさつの言葉だけでできている文」を探す。それ以外は、全部並べる。
//   知らない言い方・判断できない文は、必ず「並べる」側に落ちる。言葉の表に無いことが、見のがしにならない。
// ・LABELS(数字・食べ物・効き目など)は、並べる文に付ける名前と順番にだけ使う。並べるかどうかは決めない(1つの事実だけに基づくかの確認を除く)。
// ・PLAIN_WORDS を増やすと、見のがしが増える。体・効き目・変化・数・時・比べる言葉は、ここに足さないこと。
import { findIssues, pieces } from "./checker.js";

const PLAIN_WORDS = ["は", "が", "を", "に", "の", "で", "と", "も", "へ", "や", "ね", "よ", "です", "ます", "でした", "ました", "でしょう", "この", "その", "こちら",
  "どうぞ", "ぜひ", "ください", "お待ちしています", "お待ちしております", "ご来店", "お越し", "お立ち寄り", "ご覧", "いかがですか", "お楽しみ", "楽しんで", "お過ごし", "召し上がれ", "お召し上がり",
  "来て", "お店", "当店", "店内", "みなさま", "皆さま", "皆様", "あなた", "朝", "昼", "午後", "季節", "香り", "味わい", "味", "ひと皿", "ひととき", "ひと息", "おやつ", "ごほうび", "贈りもの", "手土産",
  "こんにちは", "はじめまして", "ふわっと", "ほっと", "ゆっくり", "ゆったり", "のんびり", "うれしい", "楽しい", "おいしい", "小さな"];
const NEG = /ない|なく|なし|ません|無|不|非|未|ゼロ|フリー|抜き|以外|除|控え|ずに|ぬ/; // 打ち消し。入力と文で、打ち消しの有無が違えば同じ事実とみなさない
const NUM = "(?:\\d|[一二三四五六七八九十百千万億半数](?=[日週月年か個人円割名回倍時分本枚点店度代]))";
const LABELS = [
  ["food", /アレル|小麦|卵|たまご|乳|大豆|そば|落花生|ピーナ|ナッツ|くるみ|えび|かに|無添加|不使用|使って(?:い)?(?:ない|ません)|保存料|着色料|添加物|グルテン|原材料|成分|配合|カロリー|糖質|砂糖/],
  ["keep", /賞味|消費期限|日持ち|保存|常温|冷蔵|冷凍|(?:日|月|年|週間)(?:は|も)?も(?:ち|つ)/],
  ["origin", /[一-龥ァ-ヶー](?:県|府|都|道)?産|国産|農家|農園|直送|有機|無農薬|輸入|本場|契約/],
  ["award", /賞(?!味)|認定|監修|推薦|優勝|表彰|セレクション/],
  ["people", /人気|の声|感想|リピ|行列|雑誌|テレビ|口コミ|創業|老舗|累計|\d+(?:人|名)/],
  ["trade", /送料|返金|保証|限定|残り|割引|値引|値上|通常|翌日|払い|無料|円/],
  ["number", new RegExp(NUM)],
];
const ORDER = ["effect", "food", "keep", "origin", "award", "people", "trade", "number", "other"];

const even = (t) => String(t ?? "").normalize("NFKC").toLowerCase().replace(/(\d),(?=\d{3})/g, "$1");
// 読み飛ばしてよい記号だけを区切りにする。ここに無い記号・外国の文字・意味のある絵文字(❌など)は、読めない物として残す(=並べる側に落ちる)
const GAP = /(?:[\s、。,!?・「」『』()\[\]【】"'…;♪♫♬☆★♡#/]|(?![❌✖⭕🚫🆓🙅🙆💯🥇🥈🥉🏆🏅👑🈚🈵🆕🔰])\p{Extended_Pictographic}|\p{Emoji_Modifier}|\uFE0F|\u200D)+/u;
const clauses = (t) => even(t).split(GAP).filter(Boolean);
const kind = (c) => (/\d/.test(c) ? "d" : /[ぁ-ん]/.test(c) ? "h" : /[ァ-ヶー]/.test(c) ? "k" : /[一-龥々]/.test(c) ? "j" : /[a-z]/.test(c) ? "a" : "s");
const PART = /[のはがをにでとも]/;

// 入力の1区切りから、文と見くらべる「事実のかけら」を取り出す。文字の種類が変わる所でだけ切り、数字は単位と前後の言葉から切り離さない
function facts(clause, neg, out) {
  const n = clause.length, k = [...Array(n)].map((_, i) => kind(clause[i]));
  const edge = (i) => i === 0 || i === n || k[i - 1] !== k[i] || PART.test(clause[i]) && k[i + 1] !== "h" && k[i] === "h";
  const start = (i) => i === 0 || edge(i) && k[i - 1] !== "d" && k[i - 1] !== "s" && k[i] !== "s" && !(k[i] === "d" && k[i - 1] !== "h");
  for (let i = 0; i < n; i++) if (start(i)) for (let j = i + 1; j <= n; j++) {
    const w = clause.slice(i, j);
    if (j < n && (!edge(j) || k[j - 1] === "d" || k[j - 1] === "s" || k[j] === "s" || /\d/.test(w) && !PART.test(clause[j]))) continue;
    if (w.length > 1 || k[i] === "j") out[neg ? "neg" : "pos"].add(w);
  }
}
const read = (text) => { const out = { pos: new Set(), neg: new Set() }; for (const c of clauses(text)) facts(c, NEG.test(c), out); return out; };

// 文の1区切りを、事実のかけらと無害な言葉だけで組み立てられるか。使った事実のかけらの数(少ないほど確か)を返す。組み立てられなければ Infinity
function build(clause, known, name) {
  const cost = Array(clause.length + 1).fill(Infinity); cost[0] = 0;
  for (let i = 0; i < clause.length; i++) {
    if (cost[i] === Infinity) continue;
    for (let j = i + 1; j <= clause.length; j++) {
      const w = clause.slice(i, j);
      const c = PLAIN_WORDS.includes(w) || name.has(w) ? 0 : known.has(w) ? 1 : Infinity;
      cost[j] = Math.min(cost[j], cost[i] + c);
    }
  }
  return cost[clause.length];
}

// 確かめてほしい文の並び [{ text, label }]。text は、できた文の中の1文(ハッシュタグは1つずつ)
export function unproven(text, { input = "", name = "" } = {}) {
  const known = read(`${input}\n${name}`), own = read(name);
  const ownAll = new Set([...own.pos, ...own.neg]);
  const out = [];
  for (const { text: raw } of pieces(text)) {
    const t = raw.trim(), cs = clauses(t);
    if (!t) continue;
    const e = even(t), claim = findIssues(t, { inputText: input }).length > 0;
    const label = claim ? "effect" : (LABELS.find(([, re]) => re.test(e)) || ["other"])[0];
    const used = cs.reduce((n, c) => n + build(c, NEG.test(e) ? known.neg : known.pos, ownAll), 0);
    // 数字・食べ物などの大事な文は、1つの事実だけでできていること(「冷蔵で3日、常温で1日」から「常温で3日」を作らせない)
    if (!claim && cs.length && used <= (label === "other" ? 99 : 1)) continue;
    if (!claim && !cs.length) continue; // 記号や飾りだけ
    out.push({ text: t, label });
  }
  return out.map((x, i) => ({ ...x, i })).sort((a, b) => ORDER.indexOf(a.label) - ORDER.indexOf(b.label) || a.i - b.i).map(({ text: t, label }) => ({ text: t, label }));
}
