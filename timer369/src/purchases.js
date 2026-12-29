// 有料の機能「369 プロ」(買い切り・RevenueCat)。形だけ用意してある。
// 鍵(RevenueCat の公開キー appl_…)はまだ入れていない。空のあいだは「準備中」と出て、買う画面は動かない。
// 鍵を入れる・商品を作るのは、App Store Connect と RevenueCat の設定が済んでから(総合担当が行う)。
import { useEffect, useState, useCallback } from "react";
import { Platform } from "react-native";
import { PRODUCT, ENTITLEMENT } from "./access.js";

// 代表の決定後はここで "free" または "oneTime" にする。販売には別途商品設定が必要。
export const OFFER_MODE = "pending";
export const RC_KEYS = { ios: "", android: "" };
const RC_KEY = OFFER_MODE === "oneTime" ? RC_KEYS[Platform.OS] || "" : "";

let Purchases = null;
const load = () => {
  if (Purchases || !RC_KEY || Platform.OS === "web") return Purchases;
  try { Purchases = require("react-native-purchases").default; } catch { Purchases = null; }
  return Purchases;
};

const entitled = (info) => ({ pro: !!info?.entitlements?.active?.[ENTITLEMENT] && info.entitlements.active[ENTITLEMENT].isActive !== false });

export function usePurchases() {
  const [ready, setReady] = useState(false);
  const [pkg, setPkg] = useState(null);
  const [own, setOwn] = useState({ pro: false });
  const [known, setKnown] = useState(false); // RevenueCat から購入の状態を受け取ったか
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [lock] = useState({ busy: false, revision: 0 });
  const can = !!RC_KEY && Platform.OS !== "web";

  useEffect(() => {
    if (!can) return;
    (async () => {
      try {
        const P = load(); if (!P) return;
        P.configure({ apiKey: RC_KEY });
        // 商品一覧の失敗・遅延で既存購入の確認を妨げない。
        const catalog = async () => {
          const o = await P.getOfferings();
          const all = o.current?.availablePackages || [];
          setPkg(all.find((p) => p.product?.identifier === PRODUCT.id && typeof p.product.priceString === "string" && p.product.priceString.trim()) || null);
        };
        catalog().catch(() => {});
        const revision = lock.revision;
        const info = await P.getCustomerInfo();
        // A completed restore takes precedence over the startup snapshot.
        if (revision !== lock.revision) return;
        if (!info?.entitlements?.active) { setMsg("proPending"); return; }
        setOwn(entitled(info));
        setKnown(true);
        setReady(true);
      } catch {}
    })();
  }, [can, lock]);

  // 結果は文言の鍵(proThanks など)で返す。画面側で日本語・英語にする
  const buy = useCallback(async () => {
    const P = load();
    if (!pkg || !P || !ready || own.pro || lock.busy) return;
    lock.busy = true;
    setBusy(true); setMsg("");
    try {
      const r = await P.purchasePackage(pkg);
      const next = entitled(r?.customerInfo);
      if (next.pro) { setOwn(next); setKnown(true); setMsg("proThanks"); }
      else { setReady(false); setMsg("proPending"); }
    }
    catch (e) { if (!e?.userCancelled) setMsg("proFailed"); }
    lock.busy = false; setBusy(false);
  }, [pkg, ready, own.pro, lock]);

  const restore = useCallback(async () => {
    if (!can || lock.busy) return;
    const P = load();
    if (!P) { setMsg("proRestoreFailed"); return; }
    lock.busy = true;
    setBusy(true); setMsg("");
    try {
      const info = await P.restorePurchases();
      if (!info?.entitlements?.active) throw new Error();
      lock.revision++;
      const next = entitled(info);
      setOwn(next); setKnown(true); setReady(true);
      setMsg(next.pro ? "proRestored" : "proNothing");
    }
    catch { setMsg("proRestoreFailed"); }
    lock.busy = false; setBusy(false);
  }, [can, lock]);

  const price = () => pkg?.product?.priceString || "";
  return { can, ready: ready && !!pkg, own, known, busy, msg, buy, restore, price };
}
