// 課金の決めごと(画面や RevenueCat に頼らない部分)。test/check_android.mjs で確かめる。
// Android の定期購入は、商品番号が「番号:プラン名」の形で届くので、「:」より前だけで比べる。
export const baseId = (id) => String(id ?? "").split(":")[0];
export const findPackage = (all, id) => (all || []).find((x) => x?.product && baseId(x.product.identifier) === id) || null;

// 解約・確認の画面(お支払いをした所)
export const manageUrl = (os) => (os === "android"
  ? "https://play.google.com/store/account/subscriptions?package=jp.co.ryuride.urikotoba"
  : "https://apps.apple.com/account/subscriptions");

// 買った結果 → 画面に出す文言の名前(texts.js の T)。支払い待ち(RevenueCat の番号 20)は失敗ではない
export function buyResult({ pro, error }) {
  if (error) return error.userCancelled ? "" : String(error.code) === "20" ? "buyPending" : "buyFailed";
  return pro ? "bought" : "buyPending";
}
