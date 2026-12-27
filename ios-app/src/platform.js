import { PRODUCTS, TERMS_URL, SUBSCRIPTION_NOTE, PRIVACY_SUMMARY } from "./texts.js";

export function pickPackages(packages, os) {
  return Object.fromEntries(Object.entries(PRODUCTS).map(([kind, {id}]) => {
    const matches = packages.filter(p => {
      const sku = p?.product?.identifier;
      if (typeof sku !== "string") return false;
      if (os !== "android" || kind === "deep") return sku === id;
      const [product, plan, ...extra] = sku.split(":");
      return product === id && !extra.length && (plan === undefined || /^[a-z0-9][a-z0-9-]*$/.test(plan));
    });
    return [kind, matches.length === 1 ? matches[0] : null];
  }));
}

export function storeInfo(os) {
  const android = os === "android";
  return {
    manage: android ? "https://play.google.com/store/account/subscriptions" : "https://apps.apple.com/account/subscriptions",
    terms: android ? "https://play.google.com/intl/ja_jp/about/play-terms/" : TERMS_URL,
    termsLabel: android ? "購入先の規約（Google Play）" : "Apple標準使用許諾契約",
    note: android
      ? "深掘りパスは自動更新の定期購入です。解約するまで、更新時に Google Play のお支払い方法に請求されます。解約は Google Play の「お支払いと定期購入」から「定期購入」を開いて行えます。"
      : SUBSCRIPTION_NOTE,
    privacy: PRIVACY_SUMMARY(android ? "Google Play" : "Apple"),
  };
}

export function previousScreen(screen, back) {
  if (back.length) return { screen: back[back.length-1], back: back.slice(0,-1) };
  return screen === "today" ? null : { screen: "today", back: [] };
}
