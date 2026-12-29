// App.js と src/ の書き方の誤り(構文)を esbuild で確かめる。 node test/check_syntax.mjs
import { buildSync } from "esbuild";
let ok = true;
const check = (n, c, extra = "") => { console.log((c ? "OK  " : "NG  ") + n + extra); ok &&= !!c; };
for (const f of ["App.js", "index.js", "src/engine.js", "src/daily.js", "src/texts.js", "src/billing.js", "src/journal.js", "src/scheduler.js", "src/platform.js", "src/notify.js", "src/purchases.js", "src/images.js", "src/access.js", "src/daily_hints_add.js"]) {
  try {
    const r = buildSync({
      entryPoints: [new URL("../" + f, import.meta.url).pathname], bundle: true, write: false, format: "esm", platform: "neutral",
      jsx: "automatic", loader: { ".js": "jsx", ".webp": "empty", ".png": "empty" }, logLevel: "silent",
      external: ["react", "react/*", "react-native", "expo", "expo-*", "@react-native-async-storage/*", "react-native-*"],
    });
    check(`${f} の構文に誤りがない`, r.errors.length === 0, r.warnings.length ? `(注意 ${r.warnings.length}件)` : "");
  } catch (e) { check(`${f} の構文に誤りがない`, false, "\n" + (e.errors || []).map((x) => `    ${x.location?.file}:${x.location?.line} ${x.text}`).join("\n")); }
}
console.log(ok ? "\nすべて合格" : "\n不合格あり");
process.exit(ok ? 0 : 1);
