// 月額・年額(RevenueCat)。形だけ用意してある。
// 鍵(RevenueCat の公開キー。iPhone は appl_…、Android は goog_…)はまだ入れていない。空のあいだは「準備中」と出て、申し込みの画面は動かない。
// 鍵を入れる・商品を作るのは、App Store Connect と RevenueCat の設定が済んでから(総合担当が行う)。
// 端末の印(deviceId)を RevenueCat の利用者IDにして、サーバーが「会員か」を確かめられるようにする。
import { useEffect, useState, useCallback, useRef } from "react";
import { Platform } from "react-native";
import { PRODUCTS, ENTITLEMENT } from "./config.js";
import { findPackage, buyResult } from "./billing.js";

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
  const [loadFailed, setLoadFailed] = useState(false); // 鍵はあるのに商品を読めなかった(電波が悪いなど)
  const [round, setRound] = useState(0); // もう一度読む
  const ready = useRef(false);
  const can = !!RC_KEY && Platform.OS !== "web" && !!deviceId;

  useEffect(() => {
    if (!can) return;
    const P0 = load();
    const onInfo = (info) => setPro(isPro(info)); // 支払い待ちが済んだ・期限が切れた など
    (async () => {
      try {
        const P = P0; if (!P) return;
        setLoadFailed(false);
        if (!ready.current) { P.configure({ apiKey: RC_KEY, appUserID: deviceId }); ready.current = true; }
        P.addCustomerInfoUpdateListener(onInfo);
        const o = await P.getOfferings();
        const all = o.current?.availablePackages || [];
        const got = { monthly: findPackage(all, PRODUCTS.monthly.id), yearly: findPackage(all, PRODUCTS.yearly.id) };
        setPkgs(got); setLoadFailed(!got.monthly && !got.yearly);
        setPro(isPro(await P.getCustomerInfo()));
      } catch { setLoadFailed(true); }
    })();
    return () => { try { P0?.removeCustomerInfoUpdateListener(onInfo); } catch {} };
  }, [can, deviceId, round]);

  const buy = useCallback(async (kind) => {
    const pkg = pkgs[kind]; const P = load();
    if (!pkg || !P || busy) return false;
    setBusy(true); setMsg("");
    let done = false;
    try { const r = await P.purchasePackage(pkg); done = isPro(r?.customerInfo); setPro(done); setMsg(buyResult({ pro: done })); }
    catch (e) { setMsg(buyResult({ error: e || {} })); }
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
  return { can, ready: can && !!(pkgs.monthly || pkgs.yearly), loadFailed: can && loadFailed, reload: () => setRound((n) => n + 1), has: (k) => !!pkgs[k], pro, busy, msg, buy, restore, price };
}
