// 月額・年額(RevenueCat)。形だけ用意してある。
// 鍵(RevenueCat の公開キー appl_…)はまだ入れていない。空のあいだは「準備中」と出て、申し込みの画面は動かない。
// 鍵を入れる・商品を作るのは、App Store Connect と RevenueCat の設定が済んでから(総合担当が行う)。
// 端末の印(deviceId)を RevenueCat の利用者IDにして、サーバーが「会員か」を確かめられるようにする。
import { useEffect, useState, useCallback } from "react";
import { Platform } from "react-native";
import { PRODUCTS, ENTITLEMENT } from "./config.js";

export const RC_KEYS = { ios: "", android: "" };
const RC_KEY = RC_KEYS[Platform.OS] || "";

let Purchases = null;
const load = () => {
  if (Purchases || !RC_KEY || Platform.OS === "web") return Purchases;
  try { Purchases = require("react-native-purchases").default; } catch { Purchases = null; }
  return Purchases;
};
const isPro = (info) => !!info?.entitlements?.active?.[ENTITLEMENT];

export function usePurchases(deviceId) {
  const [pkgs, setPkgs] = useState({});
  const [pro, setPro] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const can = !!RC_KEY && Platform.OS !== "web" && !!deviceId;

  useEffect(() => {
    if (!can) return;
    (async () => {
      try {
        const P = load(); if (!P) return;
        P.configure({ apiKey: RC_KEY, appUserID: deviceId });
        const o = await P.getOfferings();
        const all = o.current?.availablePackages || [];
        const find = (id) => all.find((p) => p.product?.identifier === id) || null;
        setPkgs({ monthly: find(PRODUCTS.monthly.id), yearly: find(PRODUCTS.yearly.id) });
        setPro(isPro(await P.getCustomerInfo()));
      } catch {}
    })();
  }, [can, deviceId]);

  const buy = useCallback(async (kind) => {
    const pkg = pkgs[kind]; const P = load();
    if (!pkg || !P || busy) return false;
    setBusy(true); setMsg("");
    let done = false;
    try { const r = await P.purchasePackage(pkg); done = isPro(r?.customerInfo); setPro(done); setMsg(done ? "bought" : ""); }
    catch (e) { if (!e?.userCancelled) setMsg("buyFailed"); }
    setBusy(false);
    return done;
  }, [pkgs, busy]);

  const restore = useCallback(async () => {
    const P = load(); if (!P || busy) return false;
    setBusy(true); setMsg("");
    let done = false;
    try { done = isPro(await P.restorePurchases()); setPro(done); setMsg(done ? "restored" : "nothingToRestore"); }
    catch { setMsg("restoreFailed"); }
    setBusy(false);
    return done;
  }, [busy]);

  const price = (kind) => pkgs[kind]?.product?.priceString || PRODUCTS[kind].price;
  // msg は文言のキー(画面側で T[msg] にして出す)
  return { can, ready: can && !!(pkgs.monthly || pkgs.yearly), has: (k) => !!pkgs[k], pro, busy, msg, buy, restore, price };
}
