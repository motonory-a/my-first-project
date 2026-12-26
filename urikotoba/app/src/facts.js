// できた文を、お店が渡した事実(入力欄と注意書き)と照らし、事実に無いことが書かれた文を並べる。スマホの中だけで調べる。
//
// 考え方(2026-12-25 作り直し)
// ・「危ない言葉」を探すのではなく、「入力の同じ1つの区切りの事実と、無害なあいさつの言葉だけでできている文」を探す。それ以外は、全部並べる。
//   知らない言い方・判断できない文は、必ず「並べる」側に落ちる。言葉の表に無いことが、見のがしにならない。
// ・LABELS(数字・食べ物・効き目など)は、並べる文に付ける名前と順番にだけ使う。並べるかどうかは決めない。
// ・PLAIN_WORDS を増やすと、見のがしが増える。体・効き目・変化・数・時・比べる言葉は、ここに足さないこと。
import { findIssues, pieces } from "./checker.js";

const PLAIN_WORDS = ["は", "が", "を", "に", "の", "で", "と", "も", "へ", "や", "ね", "よ", "です", "でした", "ました", "でしょう", "この", "その", "こちら",
  "どうぞ", "ぜひ", "ください", "お待ちしています", "お待ちしております", "ご来店", "お越し", "お立ち寄り", "ご覧", "いかがですか", "お楽しみ", "楽しんで", "お過ごし", "召し上がれ", "お召し上がり",
  "来て", "お店", "当店", "店内", "みなさま", "皆さま", "皆様", "あなた", "朝", "昼", "午後", "季節", "香り", "味わい", "味", "ひと皿", "ひととき", "ひと息", "おやつ", "ごほうび", "贈りもの", "手土産",
  "こんにちは", "はじめまして", "ふわっと", "ほっと", "ゆっくり", "ゆったり", "のんびり", "うれしい", "楽しい", "おいしい", "小さな",
  // 言葉をつなぐ形(入力にある言葉に付いたときだけ、並ばなくなる)
  "した", "して", "しました", "しています", "ある", "あり", "あります", "あるので", "ので", "入り", "作った", "できました", "みて",
  // 季節のあいさつ・お店への案内
  "寒い日が続きますね", "暑い日が続きますね", "おつかれさまです", "今週も", "ご予約", "ご注文", "お気軽に", "お早めに", "はじめての方", "一緒に", "手に取って", "おすすめ", "自分", "新しい", "お仕事帰り", "お買い物の帰り", "がんばる", "開いています", "ちょっとした", "飲み物", "あたたかい", "おともに", "やさしい"];
const NEG = /ない|なく|なし|ません|無|不|非|未|ゼロ|フリー|抜き|以外|除|控え|ずに|ぬ/; // 打ち消し。入力と文で、打ち消しの有無が違えば同じ事実とみなさない
const NUM = "(?:\\d|[一二三四五六七八九十百千万億半数](?=[日週月年か個人円割名回倍時分本枚点店度代]))";
const LABELS = [
  ["food", /アレル|小麦|卵|たまご|乳|大豆|そば|落花生|ピーナ|ナッツ|くるみ|えび|(?<![一-龥ぁ-ん])かに|カニ|無添加|不使用|使って(?:い)?(?:ない|ません)|保存料|着色料|添加物|グルテン|原材料|成分|配合|カロリー|糖質|砂糖/],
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

// 入力を「区切り」に分ける(句点・読点・改行まで)。「クッキーは、小麦を使用」は、主語だけが離れないよう1つにつなぐ
const sections = (text) => even(text).replace(/は[、,]\s*/g, "は").split(/[。、,\n!?;]/).map((x) => x.trim()).filter(Boolean);

// 1つの区切りから「事実のかけら」を、場所つきで取り出す [{ w, from, to }]。文字の種類が変わる所でだけ切り、数字は単位と前後の言葉から切り離さない
function facts(section) {
  const out = [];
  for (const m of section.matchAll(new RegExp(`(?:(?!${GAP.source}).)+`, "gsu"))) {
    const c = m[0], n = c.length, k = [...Array(n)].map((_, i) => kind(c[i]));
    const edge = (i) => i === 0 || i === n || k[i - 1] !== k[i] || PART.test(c[i]) && k[i + 1] !== "h" && k[i] === "h";
    const start = (i) => i === 0 || edge(i) && k[i - 1] !== "d" && k[i - 1] !== "s" && k[i] !== "s" && !(k[i] === "d" && k[i - 1] !== "h");
    for (let i = 0; i < n; i++) if (start(i)) for (let j = i + 1; j <= n; j++) {
      const w = c.slice(i, j);
      if (j < n && (!edge(j) || k[j - 1] === "d" || k[j - 1] === "s" || k[j] === "s" || /\d/.test(w) && !PART.test(c[j]))) continue;
      if (w.length > 1 || k[i] === "j") out.push({ w, from: m.index + i, to: m.index + j });
    }
  }
  return out;
}

// 文(区切った言葉の並び)を、無害な言葉と、入力の「同じ1つの区切り」のかけらだけで組み立てられるか。
// かけらは、区切りの中の順番どおりで、間を飛ばさないこと(飛ばしてよいのは、助詞と空白・かっこだけ)。
//   「大人は有料、子どもは無料」から「大人は無料」を作らせない(2026-12-25。値段・アレルギーの取りちがえを防ぐ)
const SKIP = new RegExp(`^(?:[のはがをにでともや]|${GAP.source})*$`, "u");
const UNITS = /\d+(?:\.\d+)?\s*(円|kg|g|ml|切れ|分|時|個|本|枚|人|名|回|か月|週間|年|月|日|%|割)/g;
function fits(cs, section, free) {
  const list = section ? facts(section) : [];
  const units = [...(section || "").matchAll(UNITS)].map((m) => m[1]); const twice = new Set(units).size < units.length; // 「大人 800円 子ども 400円」のように、同じ単位が2つある
  let at = new Set([-1]); // 区切りのどこまで使ったか(-1=まだ使っていない)
  for (const c of cs) {
    const memo = Array.from({ length: c.length + 1 }, () => new Set()); memo[0] = at;
    for (let i = 0; i < c.length; i++) {
      if (!memo[i].size) continue;
      for (const w of free) if (c.startsWith(w, i)) memo[i].forEach((s) => memo[i + w.length].add(s));
      for (const f of list) if (c.startsWith(f.w, i)) for (const s of memo[i]) {
        // はじめのかけらの前に「〜は」「〜が」などがあれば、だれ・何の話かが落ちている
        const ok = s < 0 ? !/.[はがもに]/.test(section.slice(0, f.from + (/^[はがもに]/.test(f.w) ? 1 : 0))) : !twice && f.from >= s && SKIP.test(section.slice(s, f.from));
        if (ok) memo[i + f.w.length].add(f.to);
      }
    }
    at = memo[c.length];
    if (!at.size) return false;
  }
  return true;
}

// ---- 並べる数を減らす決まり。多すぎると、読まずに押す習慣が付くため ----
// 問いかけ:「?」で終わる短い文。問いかけの形をした言い切り(〜できるって知ってますか? など)は並べる
const CLAIM_IN_ASK = /な[るりれっ]|でき|だけ|れば|たら|たい|たく|ほし|欲し|知って|ご存|って(?!い|み)|本当|なぜ|石|薬|お金|[うくすつぬむるえけせてねめれげべ]る(?:の|と|$)|[^か]の(?:は|を)|さよなら|別れ|守|\d/;
const plainAsk = (t) => /\?$/.test(t) && t.length <= 30 && !CLAIM_IN_ASK.test(t);

// 値段・原材料・保存の話が2つ以上あるか(品物が2つ以上ある見込み)。「組が合っているか見てください」と伝えるためだけに使い、並べる決まりには使わない
export function manyItems(text) {
  if ((even(text).match(/\d\s*円/g) || []).length >= 2) return true;
  const secs = sections(text);
  return ["food", "keep"].some((k) => { const re = LABELS.find(([x]) => x === k)[1]; return secs.filter((x) => re.test(x)).length >= 2; });
}

// 確かめてほしい文の並び [{ text, label }]。text は、できた文の中の1文(ハッシュタグは1つずつ)
export function unproven(text, { input = "", name = "" } = {}) {
  const own = clauses(name), all = sections(input);
  const whole = even(name).trim();
  // 商品名は、どの事実とも組み合わせてよい。ただし、特徴の中にも商品名が出てくる店(品物を2つ書いている)では、同じ区切りの事実とだけ
  const twoItems = !!whole && all.some((x) => x !== whole && x.includes(whole));
  const secs = [...new Set([...all, ...sections(name)])];
  // 入力に出てくる言葉(朝・午後・店内など)は、その店では「無害なあいさつ」ではなく事実として扱う
  const words = PLAIN_WORDS.filter((w) => w.length === 1 && /[ぁ-ん]/.test(w) || !/[一-龥]/.test(w) || !secs.some((x) => x.includes(w)));
  const free = twoItems ? words : [...words, ...own];
  const out = [];
  for (const { text: raw } of pieces(text)) {
    const t = raw.trim(), cs = clauses(t);
    if (!t) continue;
    const e = even(t), claim = findIssues(t, { inputText: input }).length > 0;
    const label = claim ? "effect" : (LABELS.find(([, re]) => re.test(e)) || ["other"])[0];
    if (!claim && !cs.length) continue; // 記号や飾りだけ
    const neg = NEG.test(whole ? e.replace(whole, "") : e);
    if (!claim && (fits(cs, "", free) || secs.some((x) => NEG.test(whole && !twoItems ? x.replace(whole, "") : x) === neg && fits(cs, x, free)))) continue;
    if (!claim && label === "other" && plainAsk(e)) continue;
    out.push({ text: t, label });
  }
  return out.map((x, i) => ({ ...x, i })).sort((a, b) => ORDER.indexOf(a.label) - ORDER.indexOf(b.label) || a.i - b.i).map(({ text: t, label }) => ({ text: t, label }));
}
