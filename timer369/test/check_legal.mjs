// プライバシーポリシー・利用規約を確かめる。 node test/check_legal.mjs
import fs from "fs";
import { PRIVACY_URL, TERMS_URL, CONTACT_EMAIL, CONTACT_URL, LEGAL_BASE } from "../src/links.js";
let ok = true;
const check = (n, c, extra = "") => { console.log((c ? "OK  " : "NG  ") + n + extra); ok &&= !!c; };
const read = (f) => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");
const priv = read("legal/privacy.html"), terms = read("legal/terms.html"), app = read("App.js");

check("問い合わせ先は info@ryuride.co.jp", CONTACT_EMAIL === "info@ryuride.co.jp" && CONTACT_URL.startsWith("mailto:info@ryuride.co.jp") && priv.includes("mailto:info@ryuride.co.jp") && terms.includes("mailto:info@ryuride.co.jp"));
check("個人のメールアドレス・電話番号・住所を載せていない", !/@gmail\.com|@yahoo\.|@icloud\.com|0[789]0-?\d{4}-?\d{4}|〒/.test(priv + terms + app + read("src/links.js")));
check("ページの場所(GitHub Pages)が、このフォルダの legal/ と一致", LEGAL_BASE === "https://motonory-a.github.io/my-first-project/timer369/legal/" && PRIVACY_URL.endsWith("/privacy.html") && TERMS_URL.endsWith("/terms.html"));
check("設定画面からプライバシーポリシー・利用規約・問い合わせを開ける", /open\(PRIVACY_URL\)/.test(app) && /open\(TERMS_URL\)/.test(app) && /openURL\(CONTACT_URL\)/.test(app));
for (const [name, h] of [["プライバシーポリシー", priv], ["利用規約", terms]]) {
  check(`${name}:日本語と英語の両方がある`, /<section lang="ja">/.test(h) && /<section lang="en">/.test(h));
  check(`${name}:会社名(日英)と日付がある`, h.includes("リュウライド株式会社") && h.includes("Ryuride Inc.") && h.includes("2026年12月20日") && h.includes("December 20, 2026"));
  check(`${name}:HTML の形(doctype・charset・viewport・閉じタグ)`, h.startsWith("<!DOCTYPE html>") && /<meta charset="utf-8">/.test(h) && /name="viewport"/.test(h) && h.trim().endsWith("</html>"));
  check(`${name}:外から読み込むもの(スクリプト・解析タグ)がない`, !/<script|gtag|googletagmanager/.test(h));
}
check("プライバシー:何も集めない・スマホの中だけ・サーバーなし・解析/広告なし・AIなし を書いている",
  ["集めません", "スマホの中だけ", "サーバー", "アクセス解析", "AI"].every((w) => priv.includes(w)) && ["does not collect", "only on your phone", "no analytics"].every((w) => priv.includes(w)));
check("プライバシー:購入の仕組み(Apple・RevenueCat)を正直に書いている", priv.includes("RevenueCat") && priv.includes("匿名") && priv.includes("anonymous ID"));
check("プライバシー:記録の消し方を書いている", priv.includes("記録を全部消す") && priv.includes("Erase all records"));
check("利用規約:成果・合格を約束しない・買い切り・復元・Apple の使用許諾", terms.includes("約束するものではありません") && terms.includes("買い切り") && terms.includes("購入を復元") && terms.includes("stdeula"));
check("アプリの文言の「記録を全部消す」とプライバシーの説明が一致", read("src/i18n.js").includes('eraseTitle: "記録を全部消す"') && read("src/i18n.js").includes('eraseTitle: "Erase all records"'));
for (const [name, h] of [["プライバシーポリシー", priv], ["利用規約", terms]]) {
  check(`${name}:iPhone だけの書き方が残っていない(Android の人にも当てはまる)`, h.split(/<\/(?:li|p)>/).every((x) => !/iPhone/.test(x) || /Android/.test(x)));
  check(`${name}:支払いの相手に Apple と Google の両方が書いてある`, /App Store/.test(h) && /Google Play/.test(h));
  check(`${name}:直した日がある(日英)`, h.includes("2026年12月25日 改定") && h.includes("Revised December 25, 2026"));
}
console.log(ok ? "\nすべて合格" : "\n不合格あり");
process.exit(ok ? 0 : 1);
