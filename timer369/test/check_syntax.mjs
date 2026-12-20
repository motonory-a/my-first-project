// App.js と src/ の書き方の誤り(構文)を esbuild で確かめる。 node test/check_syntax.mjs
import fs from "fs";
import { buildSync } from "esbuild";
let ok = true;
const check = (n, c, extra = "") => { console.log((c ? "OK  " : "NG  ") + n + extra); ok &&= !!c; };
const files = ["App.js", "index.js", ...fs.readdirSync(new URL("../src/", import.meta.url)).filter((f) => f.endsWith(".js")).map((f) => "src/" + f)];
for (const f of files) {
  try {
    const r = buildSync({
      entryPoints: [new URL("../" + f, import.meta.url).pathname], bundle: true, write: false, format: "esm", platform: "neutral",
      jsx: "automatic", loader: { ".js": "jsx", ".png": "empty" }, logLevel: "silent",
      external: ["react", "react/*", "react-native", "expo", "expo-*", "@react-native-async-storage/*", "react-native-*"],
    });
    check(`${f} の構文に誤りがない`, r.errors.length === 0, r.warnings.length ? `(注意 ${r.warnings.length}件)` : "");
  } catch (e) { check(`${f} の構文に誤りがない`, false, "\n" + (e.errors || []).map((x) => `    ${x.location?.file}:${x.location?.line} ${x.text}`).join("\n")); }
}
check(`調べたファイルは ${files.length} 個(App.js・index.js・src/ の全部)`, files.length >= 12);
console.log(ok ? "\nすべて合格" : "\n不合格あり");
process.exit(ok ? 0 : 1);
