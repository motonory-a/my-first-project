// 本番の住所(API_URL)の差し替えと、本番ビルド前の点検を確かめる。 node test/check_release.mjs
// 本物のファイルは書き換えない(一時フォルダの写しで試す)。
import fs from "fs";
import os from "os";
import path from "path";
import zlib from "zlib";
import { spawnSync } from "child_process";
import { APP, BASE, p, checker } from "./_root.mjs";
const { check, done } = checker();

// 1. 住所はアプリ全体で src/config.js の1か所だけ
const files = ["App.js", ...fs.readdirSync(p("src")).map((f) => "src/" + f)];
const urlLines = files.flatMap((f) => fs.readFileSync(p(f), "utf8").split("\n").map((l) => [f, l])).filter(([, l]) => /export const API_URL\b/.test(l));
check("API_URL を決めているのは src/config.js の1か所だけ", urlLines.length === 1 && urlLines[0][0] === "src/config.js");
const others = files.filter((f) => f !== "src/config.js").filter((f) => /workers\.dev|https:\/\/[^"'`\s]*\/(generate|status)\b/.test(fs.readFileSync(p(f), "utf8")));
check("ほかのファイルにサーバーの住所を直接書いていない", others.length === 0, ` (${others.join(", ")})`);
check("今は仮の値(空)のまま(本番の住所はまだ無い)", /^export const API_URL = "";$/m.test(fs.readFileSync(p("src/config.js"), "utf8")));
const pkg = JSON.parse(fs.readFileSync(p("package.json"), "utf8"));
check("EAS のビルド前に本番の点検が自動で動く(eas-build-pre-install)", pkg.scripts?.["eas-build-pre-install"] === "node scripts/check_release.mjs");

// 2. 一時フォルダの写しで、差し替えと点検を試す
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "urikotoba-release-"));
try {
  fs.cpSync(APP, path.join(tmp, "app"), { recursive: true, filter: (s) => !s.includes("node_modules") });
  fs.cpSync(path.join(BASE, "legal"), path.join(tmp, "legal"), { recursive: true });
  const A = path.join(tmp, "app");
  const run = (script, args = [], env = {}) => spawnSync(process.execPath, [path.join(A, "scripts", script), ...args], { env: { ...process.env, UK_APP_ROOT: A, ...env }, encoding: "utf8" });
  const cfg = () => fs.readFileSync(path.join(A, "src/config.js"), "utf8");

  const r0 = run("check_release.mjs", [], { EAS_BUILD_PROFILE: "production" });
  check("本番ビルド:仮の値のままだと止まる", r0.status === 1);
  check("本番ビルド:アイコンが仮の単色のままだと止まる", /アイコンが仮の単色/.test(r0.stdout));
  check("本番ビルド:プライバシーポリシーなどが下書きのままだと止まる", /legal\/privacy\.html が下書き/.test(r0.stdout) && /legal\/tokushoho\.html が下書き/.test(r0.stdout));
  check("試しのビルド(preview):注意を出して続ける", run("check_release.mjs", [], { EAS_BUILD_PROFILE: "preview" }).status === 0);
  for (const bad of ["http://urikotoba-api.x.workers.dev", "https://urikotoba-api.x.workers.dev/", "https://urikotoba-api.x.workers.dev/generate", "urikotoba-api.x.workers.dev", "https://a.workers.dev?x=1"]) {
    const r = run("set_api_url.mjs", [bad]);
    check(`おかしい住所は書き込まない(${bad})`, r.status !== 0 && /^export const API_URL = "";$/m.test(cfg()));
  }
  const good = "https://urikotoba-api.example.workers.dev";
  const r = run("set_api_url.mjs", [good]);
  check("正しい住所は src/config.js に書き込まれる", r.status === 0 && cfg().includes(`export const API_URL = "${good}";`));
  check("書き込んだあとも API_URL の行は1つだけ", (cfg().match(/export const API_URL/g) || []).length === 1);
  const rel = run("check_release.mjs", [], { EAS_BUILD_PROFILE: "production" });
  check("住所を入れても、ほかが仮のままなら本番は止まる", rel.status === 1 && !/API_URL/.test(rel.stdout) && /RevenueCat/.test(rel.stdout) && /projectId/.test(rel.stdout));
  // 全部そろえる(RevenueCat の公開キー・EAS の番号・本番のアイコン・確定した法務の文書)
  fs.writeFileSync(path.join(A, "src/purchases.js"), fs.readFileSync(path.join(A, "src/purchases.js"), "utf8").replace('RC_KEYS = { ios: "", android: "" }', 'RC_KEYS = { ios: "appl_TESTONLY123", android: "" }'));
  const aj = JSON.parse(fs.readFileSync(path.join(A, "app.json"), "utf8")); aj.expo.extra = { eas: { projectId: "00000000-0000-0000-0000-000000000000" } };
  fs.writeFileSync(path.join(A, "app.json"), JSON.stringify(aj, null, 2));
  const w = 1024, raw = Buffer.alloc(w * (w * 3 + 1)); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const o = y * (w * 3 + 1) + 1 + x * 3; raw[o] = x % 256; raw[o + 1] = y % 256; raw[o + 2] = 90; }
  const crcT = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const ch = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const h = Buffer.alloc(13); h.writeUInt32BE(w, 0); h.writeUInt32BE(w, 4); h[8] = 8; h[9] = 2;
  fs.writeFileSync(path.join(A, "assets/icon.png"), Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch("IHDR", h), ch("IDAT", zlib.deflateSync(raw)), ch("IEND", Buffer.alloc(0))]));
  check("本番のアイコン(色がいくつもある絵)に替えても、法務の文書が下書きなら止まる", run("check_release.mjs", [], { EAS_BUILD_PROFILE: "production" }).status === 1);
  for (const f of ["privacy.html", "terms.html", "tokushoho.html"]) {
    const lp = path.join(tmp, "legal", f);
    fs.writeFileSync(lp, fs.readFileSync(lp, "utf8").replace(/<p class="draft">[\s\S]*?<\/p>\n/, "").replace(/【代表が記入】/g, "(確定した内容)"));
  }
  const plat = (x) => run("check_release.mjs", [], { EAS_BUILD_PROFILE: "production", ...(x ? { EAS_BUILD_PLATFORM: x } : {}) });
  check("iPhone だけの組み立てなら、Android の鍵が無くても合格", plat("ios").status === 0, plat("ios").stdout);
  check("Android の組み立ては、Android の鍵とアイコンの前景が無いと止まる", plat("android").status === 1 && /goog_/.test(plat("android").stdout) && /前景/.test(plat("android").stdout));
  check("どちらか分からないときは、両方を見て止まる", plat("").status === 1 && /goog_/.test(plat("").stdout));
  fs.writeFileSync(path.join(A, "src/purchases.js"), fs.readFileSync(path.join(A, "src/purchases.js"), "utf8").replace('android: ""', 'android: "goog_TESTONLY123"'));
  fs.copyFileSync(path.join(A, "assets/icon.png"), path.join(A, "assets/fg.png")); const aj2 = JSON.parse(fs.readFileSync(path.join(A, "app.json"), "utf8")); aj2.expo.android = { ...aj2.expo.android, adaptiveIcon: { ...aj2.expo.android?.adaptiveIcon, foregroundImage: "./assets/fg.png" } }; fs.writeFileSync(path.join(A, "app.json"), JSON.stringify(aj2, null, 2));
  const fin = run("check_release.mjs", [], { EAS_BUILD_PROFILE: "production" });
  check("全部そろえば本番の点検は合格", fin.status === 0, `\n${fin.stdout}`);
  check("--clear で空に戻せる", run("set_api_url.mjs", ["--clear"]).status === 0 && /^export const API_URL = "";$/m.test(cfg()));
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }
done();
