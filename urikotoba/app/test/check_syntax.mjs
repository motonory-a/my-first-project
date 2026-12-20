// アプリとサーバーのコードの書き方の誤り(構文)を esbuild で確かめる。 node test/check_syntax.mjs
import fs from "fs";
import { buildSync } from "esbuild";
import { p, base, checker } from "./_root.mjs";
const { check, done } = checker();
const files = [
  ...["App.js", "index.js"].map((f) => p(f)),
  ...fs.readdirSync(p("src")).filter((f) => f.endsWith(".js")).map((f) => p("src", f)),
  ...fs.readdirSync(base("server/src")).filter((f) => f.endsWith(".js")).map((f) => base("server/src", f)),
];
for (const f of files) {
  const name = f.slice(base("").length);
  try {
    const r = buildSync({
      entryPoints: [f], bundle: true, write: false, format: "esm", platform: "neutral",
      jsx: "automatic", loader: { ".js": "jsx", ".png": "empty" }, logLevel: "silent",
      external: ["react", "react/*", "react-native", "expo", "expo-*", "@react-native-async-storage/*", "react-native-*"],
    });
    check(`${name} の構文に誤りがない`, r.errors.length === 0);
  } catch (e) { check(`${name} の構文に誤りがない`, false, "\n" + (e.errors || []).map((x) => `    ${x.location?.file}:${x.location?.line} ${x.text}`).join("\n")); }
}
check("JSON(app.json・eas.json・package.json)が読める", ["app.json", "eas.json", "package.json"].every((f) => { try { JSON.parse(fs.readFileSync(p(f), "utf8")); return true; } catch { return false; } }));
done();
