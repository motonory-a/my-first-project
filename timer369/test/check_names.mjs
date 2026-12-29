// アプリの名前を確かめる。 node test/check_names.mjs
// 代表の決定(2026-12-20):アプリ名は「みろく自習室」、英語名は「Miroku Study Room」。bundleId・商品IDは変えない。
// ・前の仮の名前(369集中タイマー・369タイマー・369 Focus Timer・369 Timer)や「仮名」が、画面・文書・テストに残っていない
// ・新しい名前が app.json・画面の文言・プライバシーポリシー・利用規約に入っている
// このファイル自体は古い名前を見張るために書いているので、調べる対象から外す。
import fs from "fs";
import path from "path";

const ROOT = new URL("../", import.meta.url).pathname;
let ok = true;
const check = (n, c, extra = "") => { console.log((c ? "OK  " : "NG  ") + n + extra); ok &&= !!c; };

const JA = "みろく自習室", EN = "Miroku Study Room";
const OLD = [/369\s*集中タイマー/, /369\s*タイマー/, /集中タイマー/, /369\s*Focus\s*Timer/i, /\b369\s*Timer\b/i, /仮名/, /[(（]仮[)）]/];
const TEXT = /\.(js|mjs|json|html|md|txt)$/;

const files = [];
const walk = (d) => {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    if (["node_modules", ".git", ".expo", "dist"].includes(f.name)) continue;
    const p = path.join(d, f.name);
    if (f.isDirectory()) walk(p);
    else if (TEXT.test(f.name) && f.name !== "package-lock.json" && f.name !== "check_names.mjs") files.push(p);
  }
};
walk(ROOT);
check(`調べるファイルが見つかる(${files.length}個)`, files.length >= 20 && files.some((f) => f.endsWith("App.js")) && files.some((f) => f.endsWith("terms.html")));
const hits = files.flatMap((f) => fs.readFileSync(f, "utf8").split("\n").flatMap((line, i) =>
  OLD.filter((r) => r.test(line) || r.test(line.replace(/%20/g, " "))).map((r) => `\n    ${path.relative(ROOT, f)}:${i + 1}(${r.source})`)));
check("前の仮の名前・「仮名」が、画面・文書・テストに残っていない", !hits.length, hits.join(""));

const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const app = JSON.parse(read("app.json")).expo;
check(`app.json のアプリ名が「${JA}」`, app.name === JA);
check("bundleId は変えていない(jp.co.ryuride.timer369)", app.ios?.bundleIdentifier === "jp.co.ryuride.timer369" && app.android?.package === "jp.co.ryuride.timer369" && app.slug === "timer369");
check(`ホーム画面の表示名が「${JA}」/「${EN}」`, app.ios?.infoPlist?.CFBundleDisplayName === JA
  && JSON.parse(read("locales/ja.json")).ios?.CFBundleDisplayName === JA && JSON.parse(read("locales/en.json")).ios?.CFBundleDisplayName === EN
  && JSON.parse(read("locales/ja.json")).android?.app_name === JA && JSON.parse(read("locales/en.json")).android?.app_name === EN);
const i18n = read("src/i18n.js");
check("画面の文言のアプリ名が日英とも新しい名前", i18n.includes(`appName: "${JA}"`) && i18n.includes(`appName: "${EN}"`));
for (const f of ["legal/privacy.html", "legal/terms.html"]) {
  const h = read(f);
  check(`${f}:題名と本文に日英の新しい名前がある`, new RegExp(`<title>[^<]*${JA}[^<]*${EN}[^<]*</title>`).test(h) && h.includes(`「${JA}」`) && h.includes(`"${EN}"`));
}
check("商品ID(買い切りのプロ)は変えていない(jp.co.ryuride.timer369.pro・480円)", read("src/access.js").includes('PRODUCT = Object.freeze({ id: "jp.co.ryuride.timer369.pro", priceJa: "480円"'));

console.log(ok ? "\nすべて合格" : "\n不合格あり");
process.exit(ok ? 0 : 1);
