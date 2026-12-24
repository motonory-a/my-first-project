// 誇大な文と、個人の情報を止める仕組みを確かめる。 node test/check_safety.mjs (本物のAIは呼ばない)
import fs from "fs";
import { p, imp, checker } from "./_root.mjs";
const { check, done } = checker();
const { findIssues, stopOverclaims } = await imp(p("src/checker.js"));
const P = fs.existsSync(p("src/personal.js")) ? await imp(p("src/personal.js")) : { findPersonal: () => [] };
const app = fs.readFileSync(p("App.js"), "utf8");
const { T, fmt } = await imp(p("src/texts.js"));
const ids = (t, o) => findIssues(t, o).map((x) => x.id);
const stop = (r, input) => (stopOverclaims ? stopOverclaims(r, input) : { result: r, removed: 0 });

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

// 4. 言い切りの文は、お店に見せる前に外す
const base = () => ({ instagram: { text: "朝に焼きました。必ず痩せる!\n店内でどうぞ。", hashtags: ["#日本一", "#タルト"] }, pop: { headline: "日本一のタルト", body: "香りのよい、ひと皿。" }, line: { text: "焼き上がりました。" }, shop: { title: "いちごのタルト", body: "冷蔵でお届け。お薬を飲んで治療中の方は、医師にご相談ください。" } });
const r = stop(base(), { name: "いちごのタルト" });
check("危ない言い切りの文だけを外し、ほかの文と改行は残す", r.result.instagram.text === "朝に焼きました。\n店内でどうぞ。", r.result.instagram.text);
check("危ないハッシュタグは外す", JSON.stringify(r.result.instagram.hashtags) === '["#タルト"]');
check("見出しが危ないときは、商品名に置き換える", r.result.pop.headline === "いちごのタルト");
check("体の弱い方への注意書きは、外さない", r.result.shop.body.includes("医師にご相談ください"));
check("外した数を返す", r.removed === 3, `(${r.removed})`);
check("元の結果は変えない", (() => { const b = base(); stop(b, { name: "x" }); return b.instagram.text.includes("必ず"); })());
check("お店の入力に「日本一」とあっても、AIの文からは外す", !stop(base(), { name: "タルト", features: "日本一" }).result.pop.headline.includes("日本一"));
check("商品名に入っている「絶対」は、その名前の中だけ許す", stop({ ...base(), line: { text: "絶対王者カレーができました。絶対おいしい。" } }, { name: "絶対王者カレー" }).result.line.text === "絶対王者カレーができました。");
check("商品名でも、効き目の言い切りは許さない", stop({ ...base(), pop: { headline: "必ず痩せる茶", body: "" } }, { name: "必ず痩せる茶" }).result.pop.headline === "");
check("主な文が空になったら、出せない印を付ける", stop({ ...base(), line: { text: "必ず治る!" } }, { name: "x" }).blocked === true && r.blocked === false);

// 5. 個人の情報らしいものを見つける
const has = (t, id) => P.findPersonal(t).some((x) => x.id === id);
check("電話番号を見つける(半角・全角・区切りなし)", has("予約は 03-1234-5678 へ", "phone") && has("０９０−１２３４−５６７８", "phone") && has("09012345678", "phone"));
check("メールアドレスを見つける", has("連絡は taro@example.com まで", "mail"));
check("郵便番号・住所を見つける", has("〒100-0001", "address") && has("東京都千代田区千代田1-1", "address"));
check("「〜様」の名前を見つける", has("田中様からいただいた声", "name") && has("山田 花子様", "name"));
for (const t of ["お客様に人気です", "皆様のおかげ", "水玉模様のポーチ", "480円(税込)", "1日20個まで", "神奈川県産のいちご", "12-24か月", "2026-12-25", "JAN 4901234567894", "同様に、仕様と多様な柄"]) check(`「${t}」は個人の情報とみなさない`, P.findPersonal(t).length === 0, JSON.stringify(P.findPersonal(t)));
const MORE = [["東京都新宿区富久町15", "address"], ["新宿区西新宿2-8-1", "address"], ["0312345678", "phone"], ["+81 90-1234-5678", "phone"], ["090.1234.5678", "phone"], ["田中さんの声", "name"], ["佐藤花子ちゃん", "name"], ["タナカ様", "name"], ["カード 4111 1111 1111 1111", "card"], ["1985年4月3日生まれ", "birth"], ["口座 普通 1234567", "bank"]];
for (const [t, id] of MORE) check(`「${t}」を見つける`, has(t, id), JSON.stringify(P.findPersonal(t)));
for (const t of ["文様入りの皿", "旧暦様式", "左様です", "唐草文様", "無地と柄様々", "お嬢様気分", "ご家族様2名", "業者様向け", "会員様限定", "ペア様用", "患者様", "職人さんの手仕事", "お花屋さん", "北海道札幌市で3代続く店", "京都府京都市伏見区の酒1本", "新宿区限定100個", "2026年4月3日発売", "創業1985年"]) check(`「${t}」は個人の情報とみなさない`, P.findPersonal(t).length === 0, JSON.stringify(P.findPersonal(t)));
check("個人の情報らしいものがあるときは、送る前に確かめる", /findPersonal\(/.test(app) && /T\.personalStop/.test(app));

// 6. 同意の前に、AIへ送る物を伝える
check("同意の文に、AIへ送る物がすべて書いてある", ["商品名", "特徴", "値段", "お店の雰囲気", "季節", "業種", "文の雰囲気"].every((w) => (T.consentSend || "").includes(w)) && /T\.consentSend/.test(app));
check("写真を送らないこと・端末の番号はAIへ送らないことを書いてある", /写真は送りません/.test(T.consentNotSend || "") && /番号は、AIには送りません/.test(T.consentNotSend || ""));
check("「文をつくる」の近くでも、AIへ送ることを伝える", /T\.sendNote/.test(app) && /AI/.test(T.sendNote || ""));
check("同意の中身を変えたので、同意を取り直す(版が2以上)", Number((fs.readFileSync(p("src/config.js"), "utf8").match(/CONSENT_V = (\d+)/) || [])[1]) >= 2);
check("投稿に写真を添えるとき、人の顔や名札が写っていないか確かめるよう伝える", /顔/.test(T.photoNote || "") && /名札/.test(T.photoNote || "") && /T\.photoNote/.test(app));
check("外した文があることを、画面で伝える", /T\.removedNote/.test(app) && /3/.test(fmt(T.removedNote || "", { n: 3 })));
done();
