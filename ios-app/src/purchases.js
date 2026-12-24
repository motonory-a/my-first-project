// 有料の機能(RevenueCat)。形だけ用意してある。
// 鍵(RevenueCat の公開キー appl_…)はまだ入れていない。空のあいだは「準備中」と出て、買う画面は動かない。
// 鍵を入れる・商品を作るのは、App Store Connect と RevenueCat の設定が済んでから(総合担当が行う)。
import { useEffect, useState, useCallback } from "react";
import { Platform } from "react-native";
import { pickPackages, storeInfo } from "./platform.js";
import { PRODUCTS, ENTITLEMENTS } from "./texts.js";

export const RC_KEYS = { ios: "", android: "" };
const RC_KEY = Platform.OS === "ios" ? process.env.EXPO_PUBLIC_RC_IOS || RC_KEYS.ios
  : Platform.OS === "android" ? process.env.EXPO_PUBLIC_RC_ANDROID || RC_KEYS.android : "";
export const MANAGE_URL = storeInfo(Platform.OS).manage;

let Purchases = null;
const load = () => {
  if (Purchases || !RC_KEY || Platform.OS === "web") return Purchases;
  try { Purchases = require("react-native-purchases").default; } catch { Purchases = null; }
  return Purchases;
};

const entitled = (info) => {
  const a = info?.entitlements?.active || {};
  return { pass: !!a[ENTITLEMENTS.pass], deep: !!a[ENTITLEMENTS.deep] };
};

export function usePurchases() {
  const [ready, setReady] = useState(false);
  const [pkgs, setPkgs] = useState({});
  const [own, setOwn] = useState({ pass: false, deep: false });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const can = !!RC_KEY && Platform.OS !== "web";

  useEffect(() => {
    if (!can) return;
    (async () => {
      try {
        const P = load(); if (!P) return;
        P.configure({ apiKey: RC_KEY });
        const o = await P.getOfferings();
        const all = o.current?.availablePackages || [];
        setPkgs(pickPackages(all, Platform.OS));
        setOwn(entitled(await P.getCustomerInfo()));
        setReady(true);
      } catch {}
    })();
  }, [can]);

  const buy = useCallback(async (kind) => {
    const pkg = pkgs[kind]; const P = load();
    if (!pkg || !P || busy) return;
    setBusy(true); setMsg("");
    try { const r = await P.purchasePackage(pkg); setOwn(entitled(r?.customerInfo)); setMsg("ありがとうございます。ご購入の内容が使えるようになりました。"); }
    catch (e) { if (!e?.userCancelled) setMsg("購入できませんでした。時間をおいてもう一度お試しください。"); }
    setBusy(false);
  }, [pkgs, busy]);

  const restore = useCallback(async () => {
    const P = load(); if (!P || busy) return;
    setBusy(true); setMsg("");
    try { const e = entitled(await P.restorePurchases()); setOwn(e); setMsg(e.pass || e.deep ? "購入を復元しました。" : "復元できる購入は見つかりませんでした。"); }
    catch { setMsg("復元できませんでした。時間をおいてもう一度お試しください。"); }
    setBusy(false);
  }, [busy]);

  const price = (kind) => pkgs[kind]?.product?.priceString || PRODUCTS[kind].price;
  return { can, ready, own, busy, msg, buy, restore, price, available: kind => !!pkgs[kind] };
}
