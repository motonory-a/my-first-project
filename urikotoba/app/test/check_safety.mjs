// すり抜けやすい言い方の注意と、個人の情報を止める仕組みを確かめる。 node test/check_safety.mjs (本物のAIは呼ばない)
import fs from "fs";
import { p, imp, checker } from "./_root.mjs";
const { check, done } = checker();
const { findIssues } = await imp(p("src/checker.js"));
const P = fs.existsSync(p("src/personal.js")) ? await imp(p("src/personal.js")) : { findPersonal: () => [] };
const app = fs.readFileSync(p("App.js"), "utf8");
const { T } = await imp(p("src/texts.js"));
const ids = (t, o) => findIssues(t, o).map((x) => x.id);

// 1. すり抜けやすい書き方も見つける
const MUST = [
  ["Ｎｏ．１のお店", "number1"], ["人気第1位", "number1"], ["顧客満足度１位", "number1"], ["必ずご満足いただけます", "absolute"], ["１００％天然", "hundred"],
  ["1か月で5kg減", "diet"], ["マイナス5キロを実感", "diet"], ["痩身コース", "diet"], ["ﾔｾるお茶", "diet"],
  ["疲労回復に", "disease"], ["代謝アップ", "disease"], ["血行促進", "disease"], ["不眠が改善", "disease"], ["毒素を排出", "disease"],
  ["痛みが取れる", "cure"], ["美白効果", "skin"], ["肌荒れを防ぐ", "skin"], ["腰痛に効く", "disease"], ["体に効く", "effect"],
];
for (const [t, id] of MUST) check(`「${t}」で ${id} を見つける`, ids(t).includes(id), `(${ids(t)})`);
// 2. ふつうの言い方・食べる人を守る注意書きは止めない
for (const t of ["スパイスの効いたカレーです。", "塩がほどよく効いています。", "冷房の効いた店内", "アレルギーのある方は、必ずご確認ください。", "必ず冷蔵庫で保存してください。", "お店のスローガンを紹介します。", "オルガンが響く店内", "水玉模様のポーチ", "鈴木治療院のとなりです。"])
  check(`「${t}」には注意を出さない`, ids(t).length === 0, `(${ids(t)})`);

// 3. 入力に無い数字(値段・割引・数)をAIが足したら知らせる
check("入力に無い値段を足したら知らせる", ids("いまなら380円です", { inputText: "タルト 480円" }).includes("number"));
check("入力にある値段は、書き方(コンマ・全角)が違っても許す", !ids("1,480円です", { inputText: "タルト １４８０円" }).includes("number"));
check("入力の「1480円」は「480円」の根拠にならない", ids("480円です", { inputText: "1480円" }).includes("number"));
check("入力が分からないとき(保存した文)は、数字では知らせない", !ids("380円です").includes("number"));

// 4. 言い切りの文を、確認なしに出さないこと → check_gate.mjs

// 5. 個人の情報らしいものを見つける
const has = (t, id) => P.findPersonal(t).some((x) => x.id === id);
check("電話番号を見つける(半角・全角・区切りなし)", has("予約は 03-1234-5678 へ", "phone") && has("０９０−１２３４−５６７８", "phone") && has("09012345678", "phone"));
check("メールアドレスを見つける", has("連絡は taro@example.com まで", "mail"));
check("郵便番号・住所を見つける", has("〒100-0001", "address") && has("架空県見本市見本町1-2", "address"));
check("「〜様」の名前を見つける", has("田中様からいただいた声", "name") && has("山田 花子様", "name"));
for (const t of ["お客様に人気です", "皆様のおかげ", "水玉模様のポーチ", "480円(税込)", "1日20個まで", "神奈川県産のいちご", "12-24か月", "2026-12-25", "JAN 4901234567894", "同様に、仕様と多様な柄"]) check(`「${t}」は個人の情報とみなさない`, P.findPersonal(t).length === 0, JSON.stringify(P.findPersonal(t)));
const MORE = [["見本市見本町34", "address"], ["架空県見本市見本町5-6-7", "address"], ["0312345678", "phone"], ["+81 90-1234-5678", "phone"], ["090.1234.5678", "phone"], ["田中さんの声", "name"], ["佐藤花子ちゃん", "name"], ["タナカ様", "name"], ["カード 4111 1111 1111 1111", "card"], ["1985年4月3日生まれ", "birth"], ["口座 普通 1234567", "bank"]];
for (const [t, id] of MORE) check(`「${t}」を見つける`, has(t, id), JSON.stringify(P.findPersonal(t)));
for (const t of ["文様入りの皿", "旧暦様式", "左様です", "唐草文様", "無地と柄様々", "お嬢様気分", "ご家族様2名", "業者様向け", "会員様限定", "ペア様用", "患者様", "職人さんの手仕事", "お花屋さん", "北海道札幌市で3代続く店", "京都府京都市伏見区の酒1本", "新宿区限定100個", "2026年4月3日発売", "創業1985年"]) check(`「${t}」は個人の情報とみなさない`, P.findPersonal(t).length === 0, JSON.stringify(P.findPersonal(t)));
check("個人の情報らしいものがあるときは、送る前に確かめる", /findPersonal\(/.test(app) && /T\.personalStop/.test(app));

// 6. 同意の前に、AIへ送る物を伝える
check("同意の文に、AIへ送る物がすべて書いてある", ["商品名", "特徴", "値段", "お店の雰囲気", "季節", "業種", "文の雰囲気"].every((w) => (T.consentSend || "").includes(w)) && /T\.consentSend/.test(app));
check("写真を送らないこと・端末の番号はAIへ送らないことを書いてある", /写真は送りません/.test(T.consentNotSend || "") && /番号は、AIには送りません/.test(T.consentNotSend || ""));
check("「注意書き」の欄はAIへ送らないことを書いてある", /「注意書き」の欄も送りません/.test(T.consentNotSend || "") && /AIに送りません/.test(T.noteHint || ""));
check("「文をつくる」の近くでも、AIへ送ることを伝える", /T\.sendNote/.test(app) && /AI/.test(T.sendNote || ""));
check("同意の中身を変えたので、同意を取り直す(版が2以上)", Number((fs.readFileSync(p("src/config.js"), "utf8").match(/CONSENT_V = (\d+)/) || [])[1]) >= 2);
check("投稿に写真を添えるとき、人の顔や名札が写っていないか確かめるよう伝える", /顔/.test(T.photoNote || "") && /名札/.test(T.photoNote || "") && /T\.photoNote/.test(app));
done();
