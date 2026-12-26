// 有料の機能(RevenueCat)。形だけ用意してある。
// 鍵(RevenueCat の公開キー appl_…)はまだ入れていない。空のあいだは「準備中」と出て、買う画面は動かない。
// 鍵を入れる・商品を作るのは、App Store Connect と RevenueCat の設定が済んでから(総合担当が行う)。
import { useEffect, useState, useRef } from "react";
import { AppState, Platform } from "react-native";
import { storeInfo } from "./platform.js";
import { PRODUCTS } from "./texts.js";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { createBilling, initialBilling } from "./billing.js";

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

export function usePurchases() {
  const [state, setState] = useState(initialBilling);
  const controller = useRef(null);
  const can = !!RC_KEY && Platform.OS !== "web";
  useEffect(() => {
    if (!can) return;
    const sdk = load();
    if (!sdk) return;
    try { sdk.configure({apiKey: RC_KEY}); } catch { return; }
    const bill = createBilling(sdk, Platform.OS, AsyncStorage, value => {
      if (controller.current === bill) setState(value);
    });
    controller.current = bill;
    void bill.start();
    sdk.addCustomerInfoUpdateListener?.(bill.receive);
    const subscription = AppState.addEventListener("change", status => {
      if (status === "active") void bill.refresh();
    });
    return () => {
      subscription.remove();
      sdk.removeCustomerInfoUpdateListener?.(bill.receive);
      controller.current = null;
    };
  }, [can]);

  useEffect(() => {
    if (!state.pending || state.busy) return;
    const timers = [5000, 20000, 60000].map(ms => setTimeout(() => {
      if (AppState.currentState === "active") void controller.current?.refresh();
    }, ms));
    return () => timers.forEach(clearTimeout);
  }, [state.pending, state.busy]);

  return {
    ...state, can,
    price: kind => state.pkgs[kind]?.product?.priceString || PRODUCTS[kind].price,
    available: kind => !!controller.current?.available(kind),
    buy: kind => controller.current?.buy(kind),
    restore: () => controller.current?.restore(),
    retry: () => { void controller.current?.refresh(); void controller.current?.catalog(); },
  };
}
