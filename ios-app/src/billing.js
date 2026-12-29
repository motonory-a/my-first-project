import { ENTITLEMENTS } from "./texts.js";
import { pickPackages } from "./platform.js";

// Retain only the expected entitlement across a restart, never a receipt or customer ID.
const pendingKey = "tamashii.pending.v1";
const checking = "購入内容を確認中です。もう一度購入せず、しばらくしてから再確認してください。";
const unavailable = "購入済みの内容を確認できませんでした。再確認または復元をお試しください。";
const success = "ご購入の内容が使えるようになりました。";
const right = kind => kind === "deep" ? "deep" : "pass";

export const initialBilling = {
  ready: false, verified: false, busy: false, pending: null, msg: "",
  own: { pass: false, deep: false }, pkgs: {},
};

export function createBilling(sdk, os, storage, publish) {
  let state = initialBilling;
  let revision = 0, catalogRevision = 0;
  let readingMarker = false, markerKnown = false;
  async function readMarker(id) {
    readingMarker = true;
    try {
      const pending = await storage.getItem(pendingKey);
      if (id !== revision) return;
      if (pending && !["pass","deep"].includes(pending)) throw Error();
      markerKnown = true;
      update({pending, msg: pending ? checking : ""});
    } catch {
      // Still ask the store for access. No new purchase while local status is unknown.
      if (id === revision) markerKnown = false;
    } finally {
      if (id === revision) readingMarker = false;
    }
  }

  function update(change) {
    state = { ...state, ...change };
    publish(state);
  }
  function available(kind) {
    return !!state.pkgs[kind] && state.verified && !state.pending &&
      !state.busy && !state.own[right(kind)];
  }

  // Catalog errors must never block access to owned products or restoration.
  async function catalog() {
    const id = ++catalogRevision;
    try {
      const o = await sdk.getOfferings();
      if (id === catalogRevision) update({pkgs: pickPackages(o.current?.availablePackages || [], os)});
    } catch {
      if (id === catalogRevision) update({pkgs: {}});
    }
  }

  async function accept(info, id, restored = false) {
    const active = info?.entitlements?.active;
    if (id !== revision) return;
    if (!active || typeof active !== "object" || Array.isArray(active)) {
      update({verified: false, msg: state.pending ? checking : unavailable});
      return;
    }
    const own = { pass: !!active[ENTITLEMENTS.pass], deep: !!active[ENTITLEMENTS.deep] };
    if (!markerKnown) {
      update({own, verified: false, msg: "端末の確認記録を読み込めません。購入は停止中です。再確認してください。"});
      return;
    }
    const pending = state.pending;
    if (pending && !own[pending]) {
      update({own, verified: true, msg: checking});
      return;
    }
    if (pending) {
      try { await storage.removeItem(pendingKey); }
      catch {
        if (id === revision) update({own, verified: true, msg: "購入の確認記録を更新できません。再確認してください。"});
        return;
      }
    }
    if (id !== revision) return;
    const msg = restored ? (own.pass || own.deep ? "購入を復元しました。" : "復元できる購入は見つかりませんでした。")
      : pending ? success : "";
    update({own, pending: null, verified: true, msg});
  }

  async function query(fresh) {
    const id = ++revision;
    try {
      if (fresh) await sdk.invalidateCustomerInfoCache?.();
      await accept(await sdk.getCustomerInfo(), id);
    } catch {
      if (id === revision) update({verified: false, msg: state.pending ? checking : unavailable});
    }
  }
  async function refresh() {
    if (state.busy) return;
    const id = ++revision;
    update({verified: false});
    await readMarker(id);
    if (id !== revision) return;
    await query(true);
  }
  async function start() {
    update({ready: true});
    void catalog();
    await refresh();
  }
  async function buy(kind) {
    if (!available(kind)) return;
    ++revision;
    const pkg = state.pkgs[kind], pending = right(kind);
    update({busy: true, msg: ""});
    try {
      // Write before launching the native sheet: a process exit can lose its reply.
      try { await storage.setItem(pendingKey, pending); }
      catch { update({msg: "確認記録を保存できないため購入を開始しませんでした。"}); return; }
      update({pending});
      try {
        const result = await sdk.purchasePackage(pkg);
        await accept(result?.customerInfo, ++revision);
      } catch (e) {
        const code = String(e?.code);
        if (e?.userCancelled || ["1","3","4","5"].includes(code)) {
          try {
            await storage.removeItem(pendingKey);
            update({pending: null, msg: e?.userCancelled || code === "1" ? "" : "購入を開始できませんでした。"});
          } catch { update({msg: checking}); }
          return;
        }
        update({msg: checking});
      }
      if (state.pending) await query(true);
    } finally { update({busy: false}); }
  }
  async function restore() {
    if (!state.ready || state.busy) return;
    const id = ++revision;
    update({busy: true, msg: ""});
    try {
      // A failed local read must not prevent a native restore.
      await readMarker(id);
      const result = await sdk.restorePurchases();
      await accept(result, id, true);
    } catch {
      update({verified: false, msg: state.pending ? checking : "復元できませんでした。時間をおいてもう一度お試しください。"});
    } finally { update({busy: false}); }
  }
  async function receive(info) {
    // Do not race a purchase callback or the initial read of the pending marker.
    if (state.busy || readingMarker) return;
    await accept(info, ++revision);
  }
  return { get state(){return state}, start, available, buy, restore, refresh, catalog, receive };
}
