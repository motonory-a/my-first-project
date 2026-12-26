// 本番前の点検(scripts/check_release.mjs)が、本当に止めるべきときに止めるかを確かめる。 node test/check_release.mjs
import fs from "fs";
import os from "os";
import path from "path";
import { spawnSync } from "child_process";
import { makePng } from "../scripts/make_placeholder_icon.mjs";
const ROOT = new URL("../", import.meta.url).pathname;
let ok = true;
const check = (n, c, extra = "") => { console.log((c ? "OK  " : "NG  ") + n + extra); ok &&= !!c; };

// 本番の物が全部そろった写しを作る(鍵は、この確認のためのにせ物)
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "timer369-rel-"));
const w = (f, s) => { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), s); };
const fakeKey = (p) => p + "_" + "TESTONLY".repeat(2);
const good = () => {
  for (const f of fs.readdirSync(dir)) fs.rmSync(path.join(dir, f), { recursive: true, force: true });
  const app = JSON.parse(fs.readFileSync(ROOT + "app.json", "utf8"));
  app.expo.extra = { eas: { projectId: "00000000-0000-4000-8000-000000000000" } };
  const pic = makePng(1024, (x, y) => (x > 300 && x < 700 && y > 300 && y < 700 ? [200, 210, 230, 255] : [14, 18, 32, 255]), false);
  for (const f of ["icon", "fg", "mono", "note", "splash"]) w(`assets/${f}.png`, pic);
  app.expo.icon = app.expo.ios.icon = "./assets/icon.png";
  app.expo.android.adaptiveIcon = { backgroundColor: "#0E1220", foregroundImage: "./assets/fg.png", monochromeImage: "./assets/mono.png" };
  for (const p of app.expo.plugins) { if (p[0] === "expo-notifications") p[1].icon = "./assets/note.png"; if (p[0] === "expo-splash-screen") p[1].image = "./assets/splash.png"; }
  w("app.json", JSON.stringify(app));
  w("src/purchases.js", `export const OFFER_MODE = "oneTime";\nexport const RC_KEYS = { ios: "${fakeKey("appl")}", android: "${fakeKey("goog")}" };\n`);
};
const run = (profile, platform = "") => spawnSync(process.execPath, [ROOT + "scripts/check_release.mjs"], { env: { ...process.env, TIMER369_APP_ROOT: dir, EAS_BUILD_PROFILE: profile, EAS_BUILD_PLATFORM: platform }, encoding: "utf8" });
const edit = (f, fn) => w(f, fn(fs.readFileSync(path.join(dir, f), "utf8")));

good();
let r = run("production");
check("全部そろっていれば、本番を止めない", r.status === 0, r.status ? "\n" + r.stdout + r.stderr : "");
good(); edit("src/purchases.js", () => 'export const OFFER_MODE = "free";\n');
check("明示的な無料版では購入設定を使わない", run("production").status===0);
const CASES = [
  ["販売方式が未確定", () => edit("src/purchases.js", s => s.replace("oneTime","pending")), "android"],
  ["販売方式なし", () => edit("src/purchases.js", s => s.split("\n").slice(1).join("\n")), "ios"],
  ["iPhone の鍵が空", () => edit("src/purchases.js", (s) => s.replace(/ios: "[^"]*"/, 'ios: ""')), "ios"],
  ["Android の鍵が空", () => edit("src/purchases.js", (s) => s.replace(/android: "[^"]*"/, 'android: ""')), "android"],
  ["Android の欄に iPhone の鍵が入っている", () => edit("src/purchases.js", (s) => s.replace(/android: "[^"]*"/, `android: "${fakeKey("appl")}"`)), "android"],
  ["EAS のプロジェクト番号がない", () => edit("app.json", (s) => { const a = JSON.parse(s); delete a.expo.extra; return JSON.stringify(a); }), ""],
  ["アイコンが単色のまま", () => w("assets/icon.png", makePng(1024, () => [14, 18, 32, 255], false)), ""],
  ["アイコンのファイルがない", () => fs.rmSync(path.join(dir, "assets/icon.png")), ""],
  ["Android の前景が仮の絵(名前に placeholder)", () => { fs.renameSync(path.join(dir, "assets/fg.png"), path.join(dir, "assets/placeholder-fg.png")); edit("app.json", (s) => s.replace("./assets/fg.png", "./assets/placeholder-fg.png")); }, "android"],
  ["お知らせのアイコンが仮の絵", () => { fs.renameSync(path.join(dir, "assets/note.png"), path.join(dir, "assets/placeholder-note.png")); edit("app.json", (s) => s.replace("./assets/note.png", "./assets/placeholder-note.png")); }, "android"],
];
for (const [name, brk, platform] of CASES) {
  good(); brk();
  check(`本番を止める:${name}`, run("production").status !== 0 && run("production", platform).status !== 0);
  check(`試し版は止めず、注意だけ出す:${name}`, (() => { const x = run("preview"); return x.status === 0 && /注意/.test(x.stdout); })());
}
good(); edit("src/purchases.js", (s) => s.replace(/android: "[^"]*"/, 'android: ""'));
check("iPhone だけを組み立てるときは、Android の鍵が空でも止めない", run("production", "ios").status === 0);
check("鍵の中身を表示しない", !run("production").stdout.includes("TESTONLY"));
const pkg = JSON.parse(fs.readFileSync(ROOT + "package.json", "utf8"));
check("EAS の組み立ての前に自動で動く(package.json の eas-build-pre-install)", pkg.scripts?.["eas-build-pre-install"] === "node scripts/check_release.mjs");
r = spawnSync(process.execPath, [ROOT + "scripts/check_release.mjs"], { env: { ...process.env, TIMER369_APP_ROOT: "", EAS_BUILD_PROFILE: "production", EAS_BUILD_PLATFORM: "" }, encoding: "utf8" });
console.log(r.status ? "注意 いまのリポジトリは、まだ本番に出せない状態(仮の絵・空の鍵など)。点検が止める" : "いまのリポジトリは本番に出せる状態");
fs.rmSync(dir, { recursive: true, force: true });
console.log(ok ? "\nすべて合格" : "\n不合格あり");
process.exit(ok ? 0 : 1);
