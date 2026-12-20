// アプリの名前を確かめる。 node test/check_names.mjs
// 代表の決定(2026-12-20):アプリ名は「ウレコトバ」。bundleId・商品ID・フォルダ名(urikotoba)は変えない。
// ・前の仮の名前(カタカナの「ウリ」+「コトバ」)や「仮名」が、アプリ・サーバー・法務の文書・README・テストに残っていない
//   (英字の urikotoba は、bundleId・商品ID・フォルダ名・保存の鍵などの「中の名前」なので残してよい)
// ・新しい名前が app.json・画面の文言・法務の3文書・README に入っている
// このファイル自体は古い名前を見張るために書いているので、調べる対象から外す。
import fs from "fs";
import path from "path";
import { APP, BASE, base, checker } from "./_root.mjs";
const { check, done } = checker();

const NAME = "ウレコトバ";
const OLD_KANA = "ウリ" + "コトバ";
const OLD = [new RegExp(OLD_KANA), /[ｳｩ]ﾘｺﾄﾊﾞ/, /Urikotoba/, /URIKOTOBA/, /仮名/, /[(（]仮[)）]/];
const TEXT = /\.(js|mjs|json|html|md|toml|txt)$/;

const files = [];
const walk = (d) => {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    if (["node_modules", ".git", ".expo", "dist", ".wrangler"].includes(f.name)) continue;
    const p = path.join(d, f.name);
    if (f.isDirectory()) walk(p);
    else if (TEXT.test(f.name) && f.name !== "package-lock.json" && f.name !== "check_names.mjs") files.push(p);
  }
};
walk(BASE);
check(`調べるファイルが見つかる(${files.length}個)`, files.length >= 20 && ["App.js", "tokushoho.html", "README.md", "index.js"].every((n) => files.some((f) => f.endsWith(n))));
const hits = files.flatMap((f) => fs.readFileSync(f, "utf8").split("\n").flatMap((line, i) =>
  OLD.filter((r) => r.test(line)).map((r) => `\n    ${path.relative(BASE, f)}:${i + 1}(${r.source})`)));
check("前の仮の名前・「仮名」が、アプリ・サーバー・文書・テストに残っていない", !hits.length, hits.join(""));

const read = (f) => fs.readFileSync(path.join(APP, f), "utf8");
const app = JSON.parse(read("app.json")).expo;
check(`app.json のアプリ名とホーム画面の表示名が「${NAME}」`, app.name === NAME && app.ios?.infoPlist?.CFBundleDisplayName === NAME);
check("bundleId・slug は変えていない(urikotoba)", app.ios?.bundleIdentifier === "jp.co.ryuride.urikotoba" && app.slug === "urikotoba");
const texts = read("src/texts.js");
check("画面の文言のアプリ名・会員の名前が新しい名前", texts.includes(`appName: "${NAME}"`) && texts.includes(`planTitle: "${NAME}会員"`));
const cfg = read("src/config.js");
check("商品ID(月額・年額)は変えていない", cfg.includes('id: "jp.co.ryuride.urikotoba.monthly"') && cfg.includes('id: "jp.co.ryuride.urikotoba.yearly"'));
for (const f of ["privacy.html", "terms.html", "tokushoho.html"]) {
  const h = fs.readFileSync(base("legal", f), "utf8");
  check(`legal/${f}:題名に新しい名前がある`, new RegExp(`<title>${NAME} `).test(h));
}
check("README の見出しが新しい名前", fs.readFileSync(base("README.md"), "utf8").startsWith(`# ${NAME}\n`));
done();
