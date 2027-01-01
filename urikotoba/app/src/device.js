// 端末の印(ID)と同意を、スマホの鍵置き場(Keychain)に保存する。消して入れ直しても無料の回数が戻らないようにするため。
// 端末の印はでたらめな文字の並びで、お名前などとは結びつかない。
import * as SecureStore from "expo-secure-store";
import { CONSENT_V } from "./config.js";

const ID_KEY = "urikotobaDeviceId";
const CONSENT_KEY = "urikotobaAiConsent";

const randomId = (head = "uk_") => {
  const a = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let s = head;
  const bytes = globalThis.crypto?.getRandomValues ? globalThis.crypto.getRandomValues(new Uint8Array(29)) : Array.from({ length: 29 }, () => Math.floor(Math.random() * 256));
  for (const b of bytes) s += a[b % a.length];
  return s;
};

// 依頼の番号(「文をつくる」を1回押すごとに1つ)
export const newRequestId = () => randomId("rq_");

export async function getDeviceId() {
  let id = null;
  try { id = await SecureStore.getItemAsync(ID_KEY); } catch {}
  if (!id) { id = randomId(); try { await SecureStore.setItemAsync(ID_KEY, id); } catch {} }
  return id;
}

export async function loadConsent() {
  try { const v = JSON.parse((await SecureStore.getItemAsync(CONSENT_KEY)) || "null"); return !!v && v.v === CONSENT_V && v.agree === true; } catch { return false; }
}
export async function saveConsent(agree) {
  try {
    if (agree) await SecureStore.setItemAsync(CONSENT_KEY, JSON.stringify({ v: CONSENT_V, agree: true, at: new Date().toISOString() }));
    else await SecureStore.deleteItemAsync(CONSENT_KEY);
  } catch {}
}
