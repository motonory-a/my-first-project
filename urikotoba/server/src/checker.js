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

// ---- 言葉の部品 ----
// 文の切れ目:句点・!・?・改行・♪・☆・絵文字
const SEP = "。!?！？\\n♪♫♬☆★\\p{Extended_Pictographic}\\p{Emoji_Modifier}\\uFE0F\\u200D";
const IN = `[^${SEP}]`; // 同じ文の中の1文字
const RE = (src) => new RegExp(src, "giu");
// 病気・体の悩みの名前(「スローガン」「うがん」などは除く)
const ILL = "(?:糖尿病?|高血圧|低血圧|血圧|血糖値?|コレステロール|中性脂肪|癌|(?<![ァ-ヶー])ガン(?=[にをがのもは予細])|(?<![うお岩ぎ])がん(?=[にをがのもは予細])|アトピー|花粉症|便秘|下痢|冷え[性症]|不眠症?|うつ病?|鬱|風邪|インフルエンザ|コロナ|病気|肩こり|肩コリ|腰痛|頭痛|関節痛|神経痛|生理痛|膝痛|更年期|老化|認知症|喘息|ぜんそく|リウマチ|痛風|湿疹|水虫|口内炎|胃もたれ|二日酔い|炎症|むくみ|症状)";
// 良くなる・治る・防ぐ の言い方。「改善しない場合は」「消えないときは」「〜予防のため」は注意書きなので除く
const BETTER = "(?:治(?!ら(?:ない|な)|療中|療院)|直[るりっ]|効(?!率)|改善(?!し(?:ない|ません|なけ))|解消(?!し(?:ない|ません))|克服|撃退|退治|予防(?!接種|のため|線)|防[ぐげぎ](?!ため|よう)|消え(?!な)|消す|なくな|無くな|取れ(?!な)|とれ(?!な)|楽に|軽く(?:な|し)|軽減|緩和|和ら|やわら|抑え|下げ|下が|良くな|よくな|ひかな|ひきにく|ならな|なりにく|サラサラ|さらさら|負けな|(?:治|おさ)まる|やっつけ)";
// 「必ず」「絶対」のあとに来ると、結果の約束になる言葉
const PROMISE = "(?:満足|喜[ばびん]|痩|やせ|ヤセ|効|治|売れ|成功|当た|儲|もうか|良くな|よくな|変わ|実感|結果|成果|きれい|綺麗|美し|美味し|おいし|うまく|若返|叶|合格|幸せ|元気にな|気に入|リピート|ハマ|はまり|消え|増え|減り|得[すを])";
const REQUEST = "(?:ください|下さい|お願い|どうぞ|ましょう|こと$|ずしも|しも)"; // お願い・注意書きの終わり方
const BEST = "(?:日本|世界|業界|地域|県内|都内|道内|府内|市内|町内|関東|関西|九州|東北|全国)";
const NOT_BEST = "(?!周|長い|短い|高い(?:山|塔|タワー)|の山|番?線|番目|丁目|号|日|個|つ|枚|人|本|回|店|泊|円|帯|部|律|\\d)";
const DOCTOR = "(?:お?医者|医師|ドクター(?!マーチン|ペッパー|イエロー)|専門医|専門家|薬剤師|歯科医|WHO|厚生労働省|厚労省|学会)";
// 服や布・革の話なら、シミ・シワは肌のことではない
const CLOTH = /服|シャツ|衣|布|革|靴|スニーカー|カーペット|絨毯|洗剤|洗濯|アイロン|生地|クリーニング/;
const THING = /食器|家具|車|窓|床|壁|部屋|キット|シール|台紙/;

// level:ng=AIの文からは外す・画面では赤 / caution=消さずに画面で知らせる。soft:この言葉が同じ文にあれば、ng を caution に下げる
export const RULES = [
  // ---- 薬機法・健康増進法(効き目・病気・体の変化の言い切り) ----
  { id: "diet", law: "薬機法・健康増進法", level: "ng", soft: THING,
    re: RE(`(?:痩せ|(?<![溶焼])(?<!溶け|肉|骨|目|焼け)やせ|ヤセ)(?:る|ます|られ|た(?!土|畑|地|大地|山|木|野)|ちゃう|れる|たい)|痩身|\\d+(?:\\.\\d+)?(?:kg|キロ)(?:も|の|が)?(?:減(?!農薬|塩|反)|痩|やせ|ダウン|落)|(?:マイナス|(?<![\\d~〜個])[-−‐–])\\d+(?:\\.\\d+)?(?:kg|キロ)|ダイエット(?:に|の)?(?:も|は)?(?:効|最適|ぴったり|成功)|脂肪(?:を|が|は|も)?(?:すっきり)?(?:燃|落(?!とした)|分解|溶か)|体重(?:が|は|も|を)?(?:減|落)|スリムにな|(?:みるみる|体が|脚が|足が|ウエストが|二の腕が)細く|太らない(?!よう)|バストアップ|豊胸|若々しい肌|若々しく(?:な|戻)`),
    reason: "体が細くなる・若く見えるなど、体の変化を言い切るのは、食品や化粧品では使えません",
    alts: ["すっきりした毎日を目指す方に", "からだづくりを応援する", "軽やかな気分になれる"] },
  { id: "cure", law: "薬機法", level: "ng",
    re: RE(`(?<![明政自湯統法退])治(?:る|り(?!ょう|ません)|す|し|っ|せ)|治療(?:効果|に(?:役|効|使|も)|でき)|完治(?!を(?:願|祈)|し(?:ない|ません|て))|治癒|(?:痛み|こり|コリ)(?:が|を|も|は)?(?:取れ(?!な)|取り|とれ(?!な)|消え(?!な)|消す|なくな(?!る(?:まで|ま))|無くな(?!る(?:まで|ま))|和ら|やわら|楽に|軽くな|解消)`),
    reason: "病気やけがが治ると言えるのは、国の承認を受けた医薬品などだけです",
    alts: ["〜が気になる方に", "毎日のケアに", "ほっとひと息つける"] },
  { id: "disease", law: "薬機法", level: "ng",
    re: RE(`${ILL}${IN}{0,12}?${BETTER}|免疫力?(?:が|を|も)?(?:ぐんと|ぐんぐん)?(?:アップ|UP|高め|高ま|上が|上げ|強化|つ[くけ])|若返[るりっ]|アンチエイジング効果|デトックス(?:効果|でき)|疲労回復|代謝(?:が|を|も)?(?:アップ|UP|上げ|上が|高|促進|良く|よく)|血行(?:が|を|も)?(?:促進|改善|良く|よく)|血液(?:が|を|も)?(?:サラサラ|さらさら)|毒素${IN}{0,4}(?:排出|出[すしせ]|流[すしせ])|睡眠の質(?:が|を|も)?(?:改善|上が|上げ|向上|高)|ぐっすり眠れる効果`),
    reason: "病気の予防・体の働きの改善をうたえるのは、承認を受けた医薬品などだけです",
    alts: ["毎日の元気づくりに", "いきいきとした毎日に", "季節の変わり目のお供に"] },
  { id: "effect", law: "薬機法", level: "ng",
    re: RE(`(?:体|身体|カラダ|からだ|お腹|おなか|肌|腰|膝|喉|のど|胃|腸|髪|疲れ|疲労|肩|頭|目)に(?:も|は)?(?:よく|とても|すごく|しっかり)?効[くきい](?!か)|効果(?:抜群|てきめん)|効能|特効`),
    reason: "体への効き目を言い切るのは、医薬品と同じ広告になってしまいます",
    alts: ["うれしい", "こだわりの", "使い心地のよい"] },
  { id: "skin", law: "薬機法", level: "ng", soft: CLOTH,
    re: RE(`(?:シミ|(?<![惜親楽悲苦])しみ|シワ|しわ|たるみ|くすみ|毛穴|肌荒れ|ニキビ|にきび|ほうれい線)(?:が|を|も|は)?(?:すっきり|みるみる)?(?:消え(?!な)|消す|なくな|取れ(?!な)|とれ(?!な)|改善(?!し(?:ない|ません))|解消|治(?!ら(?:ない|な))|防|薄く|伸ば|減|目立たな|気にならなく)|美白`),
    reason: "シミやシワが消えるなど、肌が変わると言い切るのは化粧品では使えません",
    alts: ["うるおいのある肌に", "毎日のお手入れに", "ていねいなスキンケアに"] },
  { id: "hair", law: "薬機法", level: "ng",
    re: RE("発毛|(?:髪|毛)(?:の毛)?(?:が|も)(?:生え|増え|ふさふさ)|抜け毛(?:が|を|も)?(?:減|防|なくな)|薄毛(?:が|を|も)?(?:治|改善|解消)"),
    reason: "毛が生えると言えるのは、承認を受けた医薬品などだけです",
    alts: ["頭皮のお手入れに", "毎日のヘアケアに"] },
  { id: "safe", law: "薬機法", level: "ng",
    re: RE("副作用(?:の(?:心配|おそれ|恐れ))?(?:が|は|も)?(?:一切|まったく|全く)?(?:ない|無い|なし|無し|ありません|ございません|ゼロ|0)|安全性(?:は)?100|全く安全|まったく安全|絶対(?:に)?安全|完全に安全"),
    reason: "「安全だ」「副作用がない」と言い切ることはできません",
    alts: ["やさしい使い心地の", "素材にこだわった"] },
  { id: "doctor", law: "薬機法・景品表示法", level: "ng",
    re: RE(`${DOCTOR}(?:さん|たち|の先生)?(?:が|も|の|から)?(?:監修し?、?)?(?:高く)?(?:推薦|推奨|おすすめ(?!で(?:は|き)|しません)|オススメ|お墨付き|太鼓判|認め|絶賛)`),
    reason: "お医者さんなどがすすめていると書くのは、根拠があっても広告では使えません",
    alts: ["スタッフおすすめの", "当店いちおしの"] },
  // ---- 景品表示法(優良誤認・有利誤認になりやすい言葉) ----
  { id: "number1", law: "景品表示法", level: "ng",
    re: RE(`${BEST}で?(?:一番|いちばん|ナンバーワン|[一1])${NOT_BEST}|業界トップ|(?<![a-z])No\\.?\\s?1(?!\\d|\\s*(?:と|や|・|、|/|〜|~)\\s*No|サイズ|番|色|の(?:糸|針|色|サイズ))|ナンバー(?:ワン|1(?!\\d))|(?<!\\d)(?:一|1|いち)番(?:人気|売れ)|(?:人気|売れ筋|満足度|売り?上げ?|ランキング)(?:が|で|は)?(?:第)?[一1]位|人気(?:が|は)?(?:No|ナンバー)|満足度(?:第)?No`),
    reason: "「一番」をうたうには、きちんとした調査の根拠が要ります。根拠がなければ使えません",
    alts: ["自慢の", "当店いちおしの", "こだわりの"] },
  { id: "cheapest", law: "景品表示法", level: "ng",
    re: RE("最安|(?:業界|地域|日本|世界)で(?:最も|もっとも|一番|いちばん)安|日本一安い|どこよりも(?:安|お?得)|他店より安|他のお店より安|格安保証"),
    reason: "「どこよりも安い」は、ほかのお店をすべて調べた根拠がないと使えません",
    alts: ["お手ごろ価格の", "うれしい価格の"] },
  // 「必ず」「絶対」は、あとに結果の約束が続くときだけ外す。「必ず火を通して」「絶対に混ぜないで」は消さない
  { id: "absolute", law: "景品表示法", level: "ng",
    re: RE(`(?:必ず|かならず|絶対(?:に)?|ぜったい(?:に)?|確実に|間違いなく|まちがいなく)(?=(?:(?!て|で|、)${IN}){0,10}?${PROMISE})|満足(?:を|は)?(?:お)?(?:約束|保証)`),
    reason: "「必ず」「絶対」は、結果を約束する言い切りになります",
    alts: ["ぜひ", "おすすめの"] },
  { id: "absolute", law: "景品表示法", level: "caution",
    re: RE(`(?:必ず|かならず|絶対(?!音感|値|温度|王)(?:に)?|ぜったい(?:に)?|確実に)(?!${IN}*${REQUEST})(?!${IN}*ない)`),
    reason: "「必ず」「絶対」は、結果を約束する言い切りに読まれることがあります",
    alts: ["ぜひ", "おすすめの"] },
  { id: "body", law: "薬機法・健康増進法", level: "caution",
    re: RE(`${ILL}(?:の|な)(?:方|人)(?:に|へ)(?:も)?(?:おすすめ|オススメ|ぴったり|最適)|` + "ダイエット|デトックス|アンチエイジング|(?:着る|飲む|食べる|貼る|塗る|履く|寝る)だけで[^。!?\\n]{0,12}(?:体型|体質|肌|若|健康|元気|細|引き締)|太りにく|(?:実感|確か|すごい|高い|うれしい)[^。!?\\n]{0,3}効果|(?:癒やし|リラックス|美容|健康)効果|疲れ(?:が|を)?(?:取れ|とれ|吹き飛)"),
    reason: "体への効き目をうたっているように読まれることがあります",
    alts: ["からだづくりを応援する", "ほっとひと息つける"] },
  { id: "best", law: "景品表示法", level: "caution",
    re: /最高級|最高品質|最上級|最高の|究極|史上最高|最強|奇跡|魔法の/g,
    reason: "根拠のない最上級の言葉は、実際よりよく見せる表示になるおそれがあります",
    alts: ["こだわりの", "とっておきの", "自慢の"] },
  { id: "hundred", law: "景品表示法", level: "caution", allowIfInInput: true,
    re: /100%|100％|１００％|百パーセント|完全(?!予約|個室)|完璧|永久|一生もの|一生使え|保証(します|付き|つき)/g,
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
// 書き方の違いをそろえる:全角と半角・「㎏」などの1文字記号・見えない文字・「治 る」のような間の空白。
// 返す at は「そろえた文の何文字目が、元の文の何文字目か」。見つけた場所を元の文で正しく示すために使う
const HIDDEN = /[\u00AD\u034F\u061C\u180E\u200B-\u200C\u200E-\u200F\u2060-\u2064\uFEFF]/;
function even(t) {
  let text = ""; const at = [];
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (HIDDEN.test(c)) continue;
    if (/[ \t\u3000]/.test(c) && /[一-龥]/.test(t[i - 1] || "") && /[ぁ-ん]/.test(t[i + 1] || "")) continue;
    // 絵文字(2文字で1つ)や ♪・‼ は、そのまま残す
    const n = /[\uD800-\uDFFF\u203C\u2049]/.test(c) ? c : c.normalize("NFKC");
    if (/^[\u3099\u309A]$/.test(n) && text) { const j = (text.slice(-1) + n).normalize("NFC"); if (j.length === 1) { text = text.slice(0, -1) + j; continue; } }
    for (const x of n) { for (let k = 0; k < x.length; k++) at.push(i); text += x; }
  }
  at.push(t.length);
  return { text, at };
}
// 「〜ではありません」「〜ものではない」と打ち消している文は、言い切りではない(「だけではない」「夢ではない」は打ち消しに見えて言い切り)
const DENY = new RegExp(`^${IN}{0,10}?(?<!だけ|のみ|夢|嘘|うそ)では(?:ありません|ございません|ない|なく|なし)`, "u");
const EDGE = new RegExp(`[${SEP}]`, "u");
const sentenceAt = (s, i) => { let a = i, b = i; while (a > 0 && !EDGE.test(s[a - 1])) a--; while (b < s.length && !EDGE.test(s[b])) b++; return s.slice(a, b); };
// 値段・割引・数。お店の入力に無い数字をAIが作っていないかを見る
const NUMBER = /\d[\d,]*(\.\d+)?(?=(円|%|割|個限定|名様|名限定))/g;
const numbersIn = (t) => new Set([...t.matchAll(/\d[\d,]*(\.\d+)?/g)].map((m) => m[0].replace(/,/g, "")));

// 文の中の危ない言葉を探す。inputText(お店の人の入力)に同じ言葉があれば、allowIfInInput の決まりは許す。
export function findIssues(text, { inputText = "" } = {}) {
  const orig = flat(text); const { text: s, at } = even(orig); const inp = even(flat(inputText)).text;
  const place = (i, n) => { const from = at[i]; const last = at[i + n - 1]; let to = last + 1; while (to < at[i + n] && !/\s/.test(orig[to])) to++; return { index: from, word: orig.slice(from, to) }; };
  const out = []; const hits = [];
  for (const r of RULES) {
    for (const m of s.matchAll(r.re)) {
      if (r.allowIfInInput && inp.includes(m[0])) continue;
      const end = m.index + m[0].length;
      if (hits.some((h) => m.index < h.end && end > h.start && (h.id === r.id || r.id === "body"))) continue;
      if (r.level === "ng" && r.id !== "safe" && DENY.test(s.slice(end))) continue;
      hits.push({ id: r.id, start: m.index, end });
      const level = r.soft && r.soft.test(sentenceAt(s, m.index)) ? "caution" : r.level;
      out.push({ id: r.id, ...place(m.index, m[0].length), law: r.law, level, reason: r.reason, alts: [...r.alts] });
    }
  }
  // 入力が分からないとき(保存した文を開いたとき)は、比べられないので数字は見ない
  if (inp.trim()) {
    const known = numbersIn(inp);
    for (const m of s.matchAll(NUMBER)) {
      if (known.has(m[0].replace(/,/g, "")) || hits.some((h) => m.index >= h.start && m.index < h.end)) continue;
      const len = m[0].length + m[1 + 1].length;
      out.push({ id: "number", ...place(m.index, len), law: "景品表示法", level: "caution", reason: "入力に無い数字です。AIが作った数字かもしれないので、正しいか確かめてください", alts: [] });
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
// AIの文から、広告で使えない言い切り(ng)の文を外す。サーバーが、文をアプリに返す前に使う(お店の方が書きかえた文には使わない)。
// ・文は「。!?」・改行・♪☆・絵文字・①②③で区切り、危ない文だけを丸ごと外す(言葉だけを抜くと、おかしな日本語になるため)
// ・見出し・商品名が危ないときは、お店が書いた商品名に置き換える
// ・商品名に入っている「絶対」などは、その名前の中だけ許す。効き目・病気・体の変化の言葉は、商品名でも許さない
// ・安全の注意書き(火を通す・換気・お控えください 等)は決して消さない。言い切りと1つの文に混ざっているときは、
//   言い切りの部分だけを「、」で切り離す。切り離せなければ、病気や体の言い切りは文全体を出さずに止め(blocked)、
//   それ以外は残して画面で注意を出す。「ご相談ください」「ご確認ください」だけでは注意書きとみなさない
const SAFETY = /(火を通|加熱|換気|手を洗|消毒|冷蔵|冷凍|冷や|保存|保管|アレルギー|お子|乳幼児|誤飲|口に入れ|混ぜ|やけど|火傷|感電|電源|控え|遠慮|中止|使用をやめ|使用しな|直射日光|火気|付き添|受診|摂りすぎ)[^。!?！？\n]*(ください|下さい|お願い|ないで|ましょう|こと|どうぞ)/;
const PIECE = new RegExp(`${IN}*(?:[${SEP}])+[」』)）]*|${IN}+`, "gu");
// 「日本一!」と言われる… のように、かっこの中の「!」では文を切らない
const join = (xs) => xs.reduce((a, x) => { if (a.length && /[」』)）]$/.test(a[a.length - 1]) && /^(?:と|って|の|な)/.test(x)) a[a.length - 1] += x; else a.push(x); return a; }, []);
const isBody = (x) => x.law.includes("薬機法");
export function stopOverclaims(result, input = {}) {
  const name = flat(input?.name).trim();
  let removed = 0, stuck = false;
  const claims = (text) => findIssues(text).filter((x) => x.level === "ng").filter((x) => {
    if (!name || isBody(x)) return true;
    for (let i = text.indexOf(name); i >= 0; i = text.indexOf(name, i + 1)) if (x.index >= i && x.index + x.word.length <= i + name.length) return false;
    return true;
  });
  const bad = (text) => claims(text).length > 0;
  const piece = (text) => {
    const found = claims(text);
    if (!found.length) return text;
    if (SAFETY.test(text)) {
      const rest = (text.match(/[^、]*、|[^、]+$/g) || []).filter((c) => !bad(c)).join("");
      if (rest !== text && SAFETY.test(rest) && !bad(rest)) { removed++; return rest; }
      if (found.some(isBody)) stuck = true;
      return text;
    }
    removed++;
    return "";
  };
  const body = (text) => flat(text).split("\n").map((line) => {
    if (!line.trim()) return line;
    const kept = join(line.match(PIECE) || [line]).flatMap((x) => x.split(/(?=[①-⑳])/)).map(piece).join("");
    return kept.trim() ? kept : null;
  }).filter((x) => x !== null).join("\n").trim();
  const head = (text) => { if (!bad(flat(text))) return flat(text); removed++; return bad(name) ? "" : name; };
  const tags = (result.instagram.hashtags || []).filter((t) => { const b = bad(t); if (b) removed++; return !b; });
  const out = {
    instagram: { text: body(result.instagram.text), hashtags: tags },
    pop: { headline: head(result.pop.headline), body: body(result.pop.body) },
    line: { text: body(result.line.text) },
    shop: { title: head(result.shop.title), body: body(result.shop.body) },
  };
  const gone = (a, b) => !!flat(a).trim() && !b;
  return { result: out, removed, blocked: stuck || gone(result.instagram.text, out.instagram.text) || gone(result.line.text, out.line.text) || gone(result.shop.body, out.shop.body) };
}
export const countIssues = (byKind) => Object.values(byKind || {}).reduce((n, a) => n + (a?.length || 0), 0);
