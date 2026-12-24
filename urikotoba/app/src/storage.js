// 作った文の保存(この iPhone の中だけ)。サーバーには送らない・保存しない。
// 保存するのは「商品名(一覧に出す名前)・トーン・作った文・保存した日時」だけ。入力欄の中身(特徴・値段など)は保存しない。
import AsyncStorage from "@react-native-async-storage/async-storage";

export const SAVED_KEY = "urikotoba.saved.v1";
export const SAVED_MAX = 200;

export async function loadSaved() {
  try { const v = JSON.parse((await AsyncStorage.getItem(SAVED_KEY)) || "[]"); return Array.isArray(v) ? v : []; } catch { return []; }
}
// 書きかえの保存は順番に1つずつ行う(続けて打ったとき、古い文があとから上書きしないように)
let queue = Promise.resolve();
const change = (fn) => { const run = queue.then(async () => { const next = fn(await readForWrite()); await AsyncStorage.setItem(SAVED_KEY, JSON.stringify(next)); return next; }); queue = run.catch(() => {}); return run; };
// 書く前の読み込み。読めないときは「空だった」ことにせず失敗にする(保存した文を上書きで消さないため)。壊れたデータは別の名前で残す
async function readForWrite() {
  const raw = await AsyncStorage.getItem(SAVED_KEY);
  if (!raw) return [];
  try { const v = JSON.parse(raw); if (Array.isArray(v)) return v; } catch {}
  await AsyncStorage.setItem(`${SAVED_KEY}.broken`, raw);
  return [];
}
export function saveItem({ title, tone, result }) {
  const item = { id: `${Date.now()}_${Math.floor(Math.random() * 1e6)}`, at: new Date().toISOString(), title: String(title || "").slice(0, 40), tone, result };
  return change((list) => [item, ...list].slice(0, SAVED_MAX));
}
export const updateItem = (id, result) => change((list) => list.map((x) => (x.id === id ? { ...x, result } : x)));
export const deleteItem = (id) => change((list) => list.filter((x) => x.id !== id));
