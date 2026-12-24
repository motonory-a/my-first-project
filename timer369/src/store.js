// 記録と設定の保存(このスマホの中だけ)。記録が消えないための決まりをここにまとめる。保存場所(storage)は外から渡す。
// ・読み終わるまでは、絶対に書かない(読めなかったのに空の記録で上書きすると、全部消えるため)
// ・記録が変わるたびに、控え(:bak)も書く。本体がこわれた・無くなったときは、控えから戻す
// ・こわれた中身は捨てずに取っておく(:broken)
// ・保存は1つずつ順番に行う。待っている間に新しいものが来たら、一番新しいものだけ書く
import { STORAGE_KEY, parseSaved, serialize } from "./persist.js";

export const BAK_KEY = STORAGE_KEY + ":bak";
export const BROKEN_KEY = STORAGE_KEY + ":broken";

const readable = (text) => { try { const o = JSON.parse(text); return !!o && typeof o === "object" && !Array.isArray(o); } catch { return false; } };

export function createStore(storage) {
  let ready = false, next = null, busy = null, bakOf = null, last = true;

  // 読み込む。返事:{ ok, data, from: "main"・"bak"・"new" }。ok が false なら、読めなかった(何も書いていない)
  async function load() {
    let main, bak;
    try { main = await storage.getItem(STORAGE_KEY); } catch { return { ok: false }; }
    if (main != null && readable(main)) { ready = true; return { ok: true, from: "main", data: parseSaved(main) }; }
    try { bak = await storage.getItem(BAK_KEY); } catch { return { ok: false }; }
    if (main != null) try { await storage.setItem(BROKEN_KEY, main); } catch {}
    ready = true;
    return bak != null && readable(bak) ? { ok: true, from: "bak", data: parseSaved(bak) } : { ok: true, from: "new", data: parseSaved(null) };
  }

  async function write(d) {
    try {
      const text = serialize(d);
      await storage.setItem(STORAGE_KEY, text);
      if (d.sessions !== bakOf) { await storage.setItem(BAK_KEY, text); bakOf = d.sessions; }
      return true;
    } catch { return false; }
  }
  const loop = async () => { while (next) { const d = next; next = null; last = await write(d); } busy = null; return last; };
  // 保存する。返事:書けたか(読み終わる前は書かずに true を返す。守っているだけで、失敗ではない)
  const save = (d) => { if (!ready) return Promise.resolve(true); next = d; return (busy ||= loop()); };
  // 「記録を全部消す」:取っておいたこわれた中身も消す(本体と控えは、このあとの save が空で上書きする)
  const forget = async () => { try { await storage.removeItem(BROKEN_KEY); } catch {} };

  return { load, save, forget, isReady: () => ready };
}
