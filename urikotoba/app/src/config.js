// 置き場所の設定。鍵はここに書かない。
// API_URL:中継サーバーの住所。アプリ全体でここ1か所だけ(ほかのファイルに住所を書かない。テストで確かめている)。
//   今は仮の値(空)。空のあいだはどこにも送らず「準備中」と出る。
//   差し替えは手で書かずに次のコマンドで行う(https か・最後に / が無いかを確かめてから書き換える):
//     node scripts/set_api_url.mjs https://urikotoba-api.<workers.dev 名>.workers.dev
//   本番ビルド(EAS production)は、ここが空のままだと scripts/check_release.mjs が止める。
export const API_URL = "";
// プライバシーポリシー・利用規約・特定商取引法の表記(GitHub Pages で公開される場所)
export const SITE = "https://motonory-a.github.io/my-first-project/urikotoba/legal/";
export const PRIVACY_URL = `${SITE}privacy.html`;
export const TERMS_URL = `${SITE}terms.html`;
export const TOKUSHOHO_URL = `${SITE}tokushoho.html`;
export const CONTACT_MAIL = "info@ryuride.co.jp";
// サブスクリプションの管理(Apple)
export const MANAGE_URL = "https://apps.apple.com/account/subscriptions";
// 月額・年額(App Store Connect と RevenueCat で同じ名前で作る)。どちらも権利の名前は pro
export const PRODUCTS = {
  monthly: { id: "jp.co.ryuride.urikotoba.monthly", price: "980円", period: "1か月" },
  yearly: { id: "jp.co.ryuride.urikotoba.yearly", price: "9,800円", period: "1年" },
};
export const ENTITLEMENT = "pro";
// 回数(サーバーの wrangler.toml と同じ。テストで一致を確かめる)
export const FREE_PER_DAY = 3;
export const PAID_PER_DAY = 50;
// 同意の版。同意の中身を変えたら上げる(もう一度同意を取り直す)
//   2:AIへ送る物を1つずつ書いた(2026-12-25)
export const CONSENT_V = 2;
// 写す前の確認で、1つずつ「本当」を押してもらう文の種類(effect=効き目・言い切り / food=原材料・アレルギー / keep=日持ち・保存)。
// ★変えるのはここだけ。[] にすると、この形が切れて、1回押すだけに戻る(文は並んだまま)
export const ASK_EACH = ["effect", "food", "keep"];
// 確認の中のボタンを押した後、次のボタンを受け付けない長さ(ミリ秒)。二度押しで、読まずに先へ進まないため
export const TAP_LOCK_MS = 1000;
