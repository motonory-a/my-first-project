// プライバシーポリシー・利用規約・特定商取引法の表記(legal/)の下書きに、決まったことが正確に書いてあるかを確かめる。 node test/check_legal.mjs
// 出典(Anthropic の保存期間):https://privacy.claude.com/en/articles/7996866 (2026-12-20 確認)
//   API の入力と出力は受け取り(作成)から30日以内に自動で削除。利用規約(Usage Policy)違反の対応や法律で必要な場合などは長く保持。
//   規約違反の疑いとされたものは最長2年。この出典では「学習に使わない」は確認していないので書かない。
import fs from "fs";
import { p, base, imp, checker } from "./_root.mjs";
const { check, done } = checker();
const SRC = "https://privacy.claude.com/en/articles/7996866";
const MAIL = "info@ryuride.co.jp";
const read = (f) => (fs.existsSync(base("legal", f)) ? fs.readFileSync(base("legal", f), "utf8") : "");
const text = (h) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const pv = read("privacy.html"), tm = read("terms.html"), tk = read("tokushoho.html");
const pvT = text(pv), tmT = text(tm), tkT = text(tk);
const { findIssues } = await imp(p("src/checker.js"));
const cfg = fs.readFileSync(p("src/config.js"), "utf8");

check("legal/ に3つ(プライバシーポリシー・利用規約・特定商取引法の表記)がある", !!pv && !!tm && !!tk);
check("アプリの中のリンク先が、この3つのファイルを指している", /SITE = "https:\/\/motonory-a\.github\.io\/my-first-project\/urikotoba\/legal\/"/.test(cfg) && ["privacy.html", "terms.html", "tokushoho.html"].every((f) => cfg.includes(`\${SITE}${f}`)));

// プライバシーポリシー
check("ポリシー:入力した文はAI(Anthropic社の Claude)に送られる", /AI\(Anthropic社の Claude\)に送られます/.test(pvT));
check("ポリシー:同意した後にだけ送る・同意は取り消せる", /同意していただいた後にだけ送ります/.test(pvT) && /いつでも取り消せます/.test(pvT));
check("ポリシー:当社は入力を保存しない・ログにも残さない", /当社は入力した内容を保存しません/.test(pvT) && /記録\(ログ\)にも残しません/.test(pvT));
check("ポリシー:Anthropic は30日以内に自動で削除", /入力と出力は、受け取りまたは作成から30日以内に自動で削除されます/.test(pvT));
check("ポリシー:規約違反の調査などで長く残ることがある", /利用規約\(Usage Policy\)違反の調査[^。]*より長く保持されることがあります/.test(pvT));
check("ポリシー:法律で求められる場合も長く残ることがある", /法律で求められる場合/.test(pvT));
check("ポリシー:規約違反の疑いのときは最長2年(出典どおり)", /最長2年/.test(pvT));
check(`ポリシー:出典(${SRC})へのリンクがある`, pv.includes(`href="${SRC}"`));
check("ポリシー:Anthropic社のプライバシーポリシーへのリンクがある", pv.includes('href="https://www.anthropic.com/legal/privacy"'));
check("ポリシー:保存した文はスマホの中だけ", /スマホの中だけに保存されます/.test(pvT));
check("ポリシー:記録するのは端末の番号と回数だけ(日付が変わると消す)", /でたらめな番号/.test(pvT) && /日付が変わったあと最初に使われたときに消します/.test(pvT));
check("ポリシー:RevenueCat と Apple のことが書いてある", /RevenueCat/.test(pvT) && /Apple/.test(pvT));
check("ポリシー:個人の情報を入力しないよう書いてある", /個人の情報は入力しないでください/.test(pvT));
check("ポリシー:広告なし・追跡なし・売らない", /広告はありません/.test(pvT) && /追跡はしません/.test(pvT) && /売ることはしません/.test(pvT));
check("ポリシー:出典で確かめていない「AIの学習」の話を書いていない", !/学習|訓練|train/i.test(pvT + tmT + tkT));

check("ポリシー:報告で送る物・30日で消すこと・AIには送らないこと", /報告/.test(pvT) && /30日たつと自動で消します/.test(pvT) && /報告は AI には送りません/.test(pvT));
check("ポリシー:会員の回数は、購入の番号を短い符号にして数えると書いてある", /購入の番号を短い符号にした物/.test(pvT));

// 利用規約
check("規約:つくった文は案で、使う前にお客様が確かめる", /案/.test(tmT) && /確かめてください/.test(tmT));
check("規約:言葉のチェックは目安で、法律の判断ではない", /目安で、法律の判断や助言ではありません/.test(tmT));
check("規約:無料1日3回・会員1日50回・月額980円・年額9,800円", /1日3回/.test(tmT) && /1日50回/.test(tmT) && /月額980円/.test(tmT) && /年額9,800円/.test(tmT));
check("規約:自動更新と解約(24時間前まで)・返金は Apple の決まり", /24時間前までに解約しないと/.test(tmT) && /自動的に更新/.test(tmT) && /返金は、お支払いをした App Store または Google Play の決まりに従います/.test(tmT) && /次の更新日より前/.test(tmT));
check("規約:入力してはいけないもの(個人の情報・事実と違う情報など)", /個人の情報/.test(tmT) && /事実と違う情報/.test(tmT));
check("規約:日本の法律・裁判所", /日本の法律/.test(tmT) && /東京地方裁判所/.test(tmT));

// 特定商取引法の表記
check("特商法:販売事業者はリュウライド株式会社", /販売事業者 リュウライド株式会社/.test(tkT));
check("特商法:値段(月額980円・年額9,800円・税込)", /月額 980円\(税込\)/.test(tkT) && /年額 9,800円\(税込\)/.test(tkT));
check("特商法:支払い方法・時期・提供時期・自動更新・返品の項目がそろっている", ["お支払い方法", "お支払いの時期", "提供の時期", "自動更新と解約", "返品・キャンセル", "商品代金以外に必要な料金", "動作環境"].every((k) => tkT.includes(k)));
check("特商法:運営責任者は穐本源法(代表の決定 2026-12-20)", /運営責任者 穐本源法/.test(tkT));
check("特商法:所在地と電話番号は「請求があった場合には遅滞なく開示いたします」(代表の決定 2026-12-20)", /<th>所在地<\/th><td>請求があった場合には遅滞なく開示いたします<\/td>/.test(tk) && /<th>電話番号<\/th><td>請求があった場合には遅滞なく開示いたします<\/td>/.test(tk));
check("特商法:【代表が記入】が残っていない", !/【代表が記入】/.test(tk));

check("両OS:支払い・解約・動作環境に、iPhone と Android の両方がある", /Google Play/.test(pvT) && /Google Play/.test(tmT) && /Google Play/.test(tkT) && /Android/.test(tkT) && /iPhone/.test(tkT));
check("ポリシー:端末の番号が、アプリを消しても残ることがあると書いてある", /アプリを削除しても残ることがあります/.test(pvT));

// 共通
for (const [name, h] of [["privacy.html", pv], ["terms.html", tm], ["tokushoho.html", tk]]) {
  const mails = [...h.matchAll(/mailto:([^"]+)"/g)].map((m) => m[1]);
  check(`${name}:問い合わせ先は ${MAIL} だけ`, mails.length >= 1 && mails.every((m) => m === MAIL), `(${mails.join(",")})`);
  check(`${name}:下書きであることが分かる(公開前に代表が確定する)`, /下書き/.test(text(h)));
  check(`${name}:検索にのせない(noindex)`, /<meta name="robots" content="noindex">/.test(h));
  check(`${name}:電話番号や郵便番号を書いていない(個人の連絡先を載せない)`, !/\d{2,4}-\d{2,4}-\d{3,4}|〒/.test(h));
  const iss = findIssues(text(h)).filter((x) => x.level === "ng");
  check(`${name}:本文に危ない言い切りがない`, iss.length === 0, `(${iss.map((x) => x.word).join(",")})`);
}
done();
