// テストが見る場所。UK_APP_ROOT を指定すると別の場所(わざと壊した写し)を調べる(check_breakage.mjs が使う)。
import path from "path";
import { pathToFileURL, fileURLToPath } from "url";
export const APP = process.env.UK_APP_ROOT ? path.resolve(process.env.UK_APP_ROOT) : path.resolve(fileURLToPath(new URL("../", import.meta.url)));
export const BASE = path.resolve(APP, "..");
export const p = (...xs) => path.join(APP, ...xs);
export const base = (...xs) => path.join(BASE, ...xs);
export const imp = (file) => import(pathToFileURL(file).href + "?t=" + Date.now());
export function checker() {
  let ok = true;
  const check = (n, c, extra = "") => { console.log((c ? "OK  " : "NG  ") + n + (c ? "" : extra)); ok &&= !!c; };
  const done = () => { console.log(ok ? "\nすべて合格" : "\n不合格あり"); process.exit(ok ? 0 : 1); };
  return { check, done };
}
