// 作った文の保存(この iPhone の中だけ)。サーバーには送らない・保存しない。
// 保存するのは「商品名(一覧に出す名前)・トーン・作った文・保存した日時」だけ。入力欄の中身(特徴・値段など)は保存しない。
import AsyncStorage from "@react-native-async-storage/async-storage";

export const SAVED_KEY = "urikotoba.saved.v1";
export const SAVED_MAX = 200;

export async function loadSaved() {
  try { const v = JSON.parse((await AsyncStorage.getItem(SAVED_KEY)) || "[]"); return Array.isArray(v) ? v : []; } catch { return []; }
}
export async function saveItem({ title, tone, result }) {
  const list = await loadSaved();
  const item = { id: `${Date.now()}_${Math.floor(Math.random() * 1e6)}`, at: new Date().toISOString(), title: String(title || "").slice(0, 40), tone, result };
  const next = [item, ...list].slice(0, SAVED_MAX);
  await AsyncStorage.setItem(SAVED_KEY, JSON.stringify(next));
  return next;
}
export async function updateItem(id, result) {
  const next = (await loadSaved()).map((x) => (x.id === id ? { ...x, result } : x));
  await AsyncStorage.setItem(SAVED_KEY, JSON.stringify(next));
  return next;
}
export async function deleteItem(id) {
  const next = (await loadSaved()).filter((x) => x.id !== id);
  await AsyncStorage.setItem(SAVED_KEY, JSON.stringify(next));
  return next;
}
