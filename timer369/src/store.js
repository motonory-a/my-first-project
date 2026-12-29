// 記録と設定の保存(このスマホの中だけ)。記録が消えないための決まりをここにまとめる。保存場所(storage)は外から渡す。
// ・読み終わるまでは、絶対に書かない(読めなかったのに空の記録で上書きすると、全部消えるため)
// ・記録が変わるたびに、控え(:bak)も書く。本体がこわれた・無くなったときは、控えから戻す
//   (JSON としては読めても、中に記録の一覧が無ければ「こわれた」とみなす)
// ・こわれた中身は捨てずに取っておく(:broken)
// ・保存は1つずつ順番に行う。待っている間に新しいものが来たら、一番新しいものだけ書く
// ・動いている間の定期の保存と、裏に回るときの保存は、時計だけを別の鍵(:clock)に書く(記録を毎回全部書き直さない)。
//   本体と時計には同じ印(rev)を付ける。印が合わない時計は、前の本体のものなので使わない
import { STORAGE_KEY, parseSaved, serialize } from "./persist.js";
import { sanitizeState } from "./timer.js";
import { sanitizeSessions } from "./stats.js";

export const BAK_KEY = STORAGE_KEY + ":bak";
export const BROKEN_KEY = STORAGE_KEY + ":broken";
export const CLOCK_KEY = STORAGE_KEY + ":clock";

const parse = (text) => { try { return JSON.parse(text); } catch { return null; } };
// 記録の一覧があるか。1件以上あるのに、正しいものが1つも無いときも、こわれたとみなす(0件の一覧は正しい)
const readable = (o) => Array.isArray(o?.sessions) && (!o.sessions.length || sanitizeSessions(o.sessions).length > 0);
const newRev = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function createStore(storage) {
  let ready = false, next = null, busy = null, bakOf = null, last = true;
  let rev = null, full = null; // full = 最後に本体と控えまで書けたもの(失敗したら null)

  // 読み込む。返事:{ ok, data, from }。ok が false なら、読めなかった(何も書いていない)
  // from:"main"/"bak"(控えから戻した)/"new"(はじめて)/"lost"(こわれていて、控えも使えない)
  async function load() {
    let main, bak, clock = null;
    try { main = await storage.getItem(STORAGE_KEY); } catch { return { ok: false }; }
    const m = parse(main);
    if (readable(m)) {
      try { clock = parse(await storage.getItem(CLOCK_KEY)); } catch {} // 読めなくても、本体の時計がある
      const data = parseSaved(main);
      if (m.rev && clock?.rev === m.rev && clock.timer) data.timer = sanitizeState(clock.timer);
      ready = true;
      return { ok: true, from: "main", data };
    }
    try { bak = await storage.getItem(BAK_KEY); } catch { return { ok: false }; }
    const broken = main ?? (readable(parse(bak)) ? null : bak);
    if (broken != null) try { await storage.setItem(BROKEN_KEY, broken); } catch {}
    ready = true;
    if (readable(parse(bak))) return { ok: true, from: "bak", data: parseSaved(bak) };
    return { ok: true, from: broken == null ? "new" : "lost", data: parseSaved(main) };
  }

  async function write({ d, light }) {
    try {
      if (light && full && d.sessions === full.sessions && d.settings === full.settings) {
        await storage.setItem(CLOCK_KEY, JSON.stringify({ rev, timer: d.timer }));
        return true;
      }
      full = null;
      const r = newRev(), text = serialize(d, r);
      await storage.setItem(STORAGE_KEY, text);
      rev = r;
      if (d.sessions !== bakOf) { await storage.setItem(BAK_KEY, text); bakOf = d.sessions; }
      full = d;
      return true;
    } catch { return false; }
  }
  const loop = async () => { while (next) { const x = next; next = null; last = await write(x); } busy = null; return last; };
  // 保存する。返事:書けたか(読み終わる前は書かずに true を返す。守っているだけで、失敗ではない)
  // light:時計しか変わっていないとき(記録か設定も変わっていれば、全部書く)
  const save = (d, { light = false } = {}) => { if (!ready) return Promise.resolve(true); next = { d, light: light && (next?.light ?? true) }; return (busy ||= loop()); };
  // 「記録を全部消す」(d は記録を空にしたもの)。返事:{ ok: 本体と控えを空にできたか, rest: 取っておいたこわれた中身も消せたか }
  async function erase(d) {
    if (!(await save(d))) return { ok: false, rest: false };
    try { await storage.removeItem(BROKEN_KEY); return { ok: true, rest: true }; } catch { return { ok: true, rest: false }; }
  }

  return { load, save, erase, isReady: () => ready };
}
