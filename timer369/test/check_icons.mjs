// 代表が選んだアイコンA(緑・本と時計)が、決めた用途にそのまま入っているかを確かめる。 node test/check_icons.mjs
import fs from "fs";
import { createHash } from "crypto";
const ROOT = new URL("../", import.meta.url);
const read = (f) => fs.readFileSync(new URL(f, ROOT));
const app = JSON.parse(read("app.json")).expo;
const want = JSON.parse(read("scripts/icons.json"));
const plug = (n) => app.plugins.find((p) => Array.isArray(p) && p[0] === n)?.[1];
const ad = app.android.adaptiveIcon;
let ok = true;
const check = (n, c) => { console.log((c ? "OK  " : "NG  ") + n); ok &&= !!c; };
for (const [role, file] of [["icon", app.icon], ["icon", app.ios.icon], ["foreground", ad.foregroundImage],
  ["background", ad.backgroundImage], ["mono", ad.monochromeImage], ["notification", plug("expo-notifications")?.icon],
  ["launch", plug("expo-splash-screen")?.image], ["web", app.web?.favicon], ["play", "./review/google-play-512.png"]]) {
  check(`${role}:正式な絵(${file})`, !!file && fs.existsSync(new URL(file, ROOT)) && createHash("sha256").update(read(file)).digest("hex") === want[role]);
}
process.exit(ok ? 0 : 1);
