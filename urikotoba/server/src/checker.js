// 危ない言葉の機械チェック(景品表示法・薬機法・健康増進法に触れやすい言い切り)。
// サーバー(AIの返事を出す前)とアプリ(入力・手直しのたび)の両方で同じものを使う。
// ★このファイルは server/src/checker.js と app/src/checker.js に同じ中身で置く(テストで一字一句同じか確かめる)。
//
// 考え方
// ・ng      :根拠があっても広告ではまず使えない言い切り(効き目・病気・必ず痩せる・日本一など)→ 言い換えを強くすすめる
// ・caution :本当のことで、根拠(資料)があるときだけ使える言葉(100%・限定・通常価格など)→ 確かめてもらう
// ・入力(お店の人が書いた商品の説明)に同じ言葉があるときだけ許す決まり(allowIfInInput)もある。
//   例:「期間限定」は、お店の人が「期間限定」と書いたときだけAIが使ってよい。書いていないのにAIが足したら注意を出す。
// ・これは機械の目安で、法律の判断ではない(画面と利用規約にも書く)。

export const RULES = [
  // ---- 薬機法・健康増進法(効き目・病気・体の変化の言い切り) ----
  { id: "diet", law: "薬機法・健康増進法", level: "ng",
    re: /(痩せ|やせ|ヤセ)(る|ます|られる|られます|た|ちゃう|れる)|ダイエット効果|脂肪(を|が)?(燃焼|燃や|落と|分解|溶か)|体重が?(減|落ち)|着るだけで|飲むだけで|食べるだけで|貼るだけで|塗るだけで/g,
    reason: "体が細くなる・体重が減ると言い切るのは、食品や化粧品では使えません",
    alts: ["すっきりした毎日を目指す方に", "からだづくりを応援する", "軽やかな気分になれる"] },
  { id: "cure", law: "薬機法", level: "ng",
    re: /治る|治り|治す|治します|治った|治療|完治|治癒/g,
    reason: "病気やけがが治ると言えるのは、国の承認を受けた医薬品などだけです",
    alts: ["〜が気になる方に", "毎日のケアに", "ほっとひと息つける"] },
  { id: "effect", law: "薬機法", level: "ng",
    re: /効く|効きます|効いた|効果抜群|効果てきめん|効能|特効/g,
    reason: "体への効き目を言い切るのは、医薬品と同じ広告になってしまいます",
    alts: ["うれしい", "こだわりの", "使い心地のよい"] },
  { id: "disease", law: "薬機法", level: "ng",
    re: /予防|症状|免疫力?(アップ|UP|を?高め|が?上が|強化)|血圧|血糖値|コレステロール|癌|ガン(に|を|が)|がん(予防|に効|を防|細胞)|アトピー|花粉症|便秘(解消|改善|に)|冷え性(改善|解消)|老化(防止|を防)|若返(る|り)|アンチエイジング効果|デトックス効果/g,
    reason: "病気の予防・体の働きの改善をうたえるのは、承認を受けた医薬品などだけです",
    alts: ["毎日の元気づくりに", "いきいきとした毎日に", "季節の変わり目のお供に"] },
  { id: "skin", law: "薬機法", level: "ng",
    re: /(シミ|シワ|しわ|たるみ|くすみ|毛穴)(が|を)?(消え|消す|なくな|取れ|改善|解消)/g,
    reason: "シミやシワが消えるなど、肌が変わると言い切るのは化粧品では使えません",
    alts: ["うるおいのある肌に", "毎日のお手入れに", "ていねいなスキンケアに"] },
  { id: "hair", law: "薬機法", level: "ng",
    re: /発毛|毛が生え|薄毛(が|を)?(治|改善|解消)/g,
    reason: "毛が生えると言えるのは、承認を受けた医薬品などだけです",
    alts: ["頭皮のお手入れに", "毎日のヘアケアに"] },
  { id: "safe", law: "薬機法", level: "ng",
    re: /副作用(が|は)?(ない|なし|ありません|ゼロ)|安全性(は)?100|全く安全|絶対安全|完全に安全/g,
    reason: "「安全だ」「副作用がない」と言い切ることはできません",
    alts: ["やさしい使い心地の", "素材にこだわった"] },
  { id: "doctor", law: "薬機法・景品表示法", level: "ng",
    re: /(医師|医者|ドクター|専門医|薬剤師|歯科医)(が|も)?(推薦|推奨|おすすめ|オススメ|お墨付き|太鼓判)/g,
    reason: "お医者さんなどがすすめていると書くのは、根拠があっても広告では使えません",
    alts: ["スタッフおすすめの", "当店いちおしの"] },
  // ---- 景品表示法(優良誤認・有利誤認になりやすい言葉) ----
  { id: "number1", law: "景品表示法", level: "ng",
    re: /日本一|世界一|業界一|地域一番|県内一|No\.?\s?1|ＮＯ\.?１|No１|№1|ナンバーワン|ナンバー1|一番人気|1番人気|１番人気|人気(No\.?\s?1|ナンバーワン)|売上(第)?1位|ランキング1位/gi,
    reason: "「一番」をうたうには、きちんとした調査の根拠が要ります。根拠がなければ使えません",
    alts: ["自慢の", "当店いちおしの", "こだわりの"] },
  { id: "cheapest", law: "景品表示法", level: "ng",
    re: /最安|業界最安|地域最安|日本一安い|どこよりも安|他店より安|他のお店より安|格安保証/g,
    reason: "「どこよりも安い」は、ほかのお店をすべて調べた根拠がないと使えません",
    alts: ["お手ごろ価格の", "うれしい価格の"] },
  { id: "absolute", law: "景品表示法", level: "ng",
    re: /必ず|絶対(に)?|確実に|間違いなく|まちがいなく/g,
    reason: "「必ず」「絶対」は、結果を約束する言い切りになります",
    alts: ["ぜひ", "おすすめの"] },
  { id: "best", law: "景品表示法", level: "caution",
    re: /最高級|最高品質|最上級|最高の|究極|史上最高|最強|奇跡|魔法の/g,
    reason: "根拠のない最上級の言葉は、実際よりよく見せる表示になるおそれがあります",
    alts: ["こだわりの", "とっておきの", "自慢の"] },
  { id: "hundred", law: "景品表示法", level: "caution", allowIfInInput: true,
    re: /100%|100％|１００％|百パーセント|完全|完璧|永久|一生もの|一生使え|保証(します|付き|つき)/g,
    reason: "本当にそうで、根拠(成分表・保証書など)があるときだけ使えます",
    alts: ["たっぷり", "ていねいに作った", "長く使える"] },
  { id: "everyone", law: "景品表示法", level: "caution",
    re: /誰でも|だれでも|全員|どなたでも必ず|みんな(が)?(必ず|絶対)/g,
    reason: "全員に同じ結果が出るように読めます",
    alts: ["多くの方に", "はじめての方にも"] },
  { id: "first", law: "景品表示法", level: "caution", allowIfInInput: true,
    re: /業界初|世界初|日本初|史上初/g,
    reason: "「初」をうたうには、調べた根拠が要ります",
    alts: ["当店では初めての", "新しい"] },
  { id: "dualprice", law: "景品表示法", level: "caution", allowIfInInput: true,
    re: /通常価格|定価|当店通常価格|メーカー希望小売価格|半額|割引|%オフ|％オフ|% ?OFF|％ ?OFF/g,
    reason: "比べる元の値段は、その値段で実際に売っていた実績が要ります(二重価格の決まり)",
    alts: ["お求めやすい価格", "特別価格"] },
  { id: "limited", law: "景品表示法", level: "caution", allowIfInInput: true,
    re: /今だけ|本日限り|今日だけ|期間限定|数量限定|残りわずか|先着|売り切れ次第|限定\d+/g,
    reason: "本当に期間や数が限られているときだけ使えます(入力に書いたときだけ使ってください)",
    alts: ["季節の", "この時期の"] },
  { id: "drug", law: "薬機法", level: "caution", allowIfInInput: true,
    re: /薬用|医薬部外品/g,
    reason: "医薬部外品の承認を受けた商品だけが使える言葉です",
    alts: ["毎日のケアに"] },
];

export const LEVEL_LABEL = { ng: "使わないほうがよい言葉", caution: "根拠があるときだけ使える言葉" };

const flat = (t) => String(t ?? "");

// 文の中の危ない言葉を探す。inputText(お店の人の入力)に同じ言葉があれば、allowIfInInput の決まりは許す。
export function findIssues(text, { inputText = "" } = {}) {
  const s = flat(text); const inp = flat(inputText);
  const out = [];
  for (const r of RULES) {
    for (const m of s.matchAll(new RegExp(r.re.source, r.re.flags.includes("g") ? r.re.flags : r.re.flags + "g"))) {
      const word = m[0];
      if (r.allowIfInInput && inp.includes(word)) continue;
      if (out.some((x) => x.index === m.index && x.word === word)) continue;
      out.push({ id: r.id, word, index: m.index, law: r.law, level: r.level, reason: r.reason, alts: [...r.alts] });
    }
  }
  return out.sort((a, b) => a.index - b.index);
}

export const hasNg = (issues) => (issues || []).some((x) => x.level === "ng");

// 言い換え:文の中の word を alt に置き換える(最初の1か所だけ。index があればその場所)
export function replaceWord(text, issue, alt) {
  const s = flat(text);
  const at = Number.isInteger(issue?.index) && s.substr(issue.index, issue.word.length) === issue.word ? issue.index : s.indexOf(issue?.word ?? "");
  if (at < 0 || !issue?.word) return s;
  return s.slice(0, at) + String(alt ?? "") + s.slice(at + issue.word.length);
}

// 生成された一式(4種類)をまとめて調べる。
// 返すのは { instagram: [{...issue, field: "text"}, ...], pop: [...], line: [...], shop: [...] }
// index は、その欄(field)の文の中の位置。ハッシュタグは半角スペースでつないだ文の中の位置。
export const FIELDS = {
  instagram: ["text", "hashtags"],
  pop: ["headline", "body"],
  line: ["text"],
  shop: ["title", "body"],
};
export const KINDS = Object.keys(FIELDS);
export const fieldValue = (result, kind, field) => {
  const v = result?.[kind]?.[field];
  return Array.isArray(v) ? v.join(" ") : flat(v);
};
export function checkResult(result, inputText = "") {
  return Object.fromEntries(KINDS.map((k) => [k, FIELDS[k].flatMap((f) => findIssues(fieldValue(result, k, f), { inputText }).map((x) => ({ ...x, field: f })))]));
}
export const countIssues = (byKind) => Object.values(byKind || {}).reduce((n, a) => n + (a?.length || 0), 0);
