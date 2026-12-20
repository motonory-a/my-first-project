// 中継サーバーの住所(API_URL)を src/config.js に書き込む。 node scripts/set_api_url.mjs https://urikotoba-api.xxxx.workers.dev
// 住所はアプリ全体で src/config.js の1か所だけ。手で書き換えると打ち間違いが起きるので、このコマンドを使う。
// 空に戻すとき: node scripts/set_api_url.mjs --clear
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const APP = process.env.UK_APP_ROOT ? path.resolve(process.env.UK_APP_ROOT) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const file = path.join(APP, "src/config.js");
const arg = (process.argv[2] || "").trim();

function checkUrl(u) {
  let x; try { x = new URL(u); } catch { return "住所の形になっていません"; }
  if (x.protocol !== "https:") return "https:// で始まる住所にしてください";
  if (x.username || x.password) return "住所に名前や合言葉を入れないでください";
  if (x.search || x.hash) return "? や # のついた住所は使えません";
  if (x.pathname !== "/" || u.endsWith("/")) return "住所の最後に / やパスを付けないでください(例 https://urikotoba-api.xxxx.workers.dev)";
  return "";
}

if (!arg) { console.error("使い方: node scripts/set_api_url.mjs https://urikotoba-api.xxxx.workers.dev  (空に戻す: --clear)"); process.exit(2); }
const value = arg === "--clear" ? "" : arg;
if (value) { const err = checkUrl(value); if (err) { console.error("NG  " + err + ": " + value); process.exit(1); } }
const src = fs.readFileSync(file, "utf8");
const re = /^export const API_URL = "[^"\n]*";$/m;
if (!re.test(src)) { console.error("NG  src/config.js に API_URL の行が見つかりません"); process.exit(1); }
fs.writeFileSync(file, src.replace(re, `export const API_URL = "${value}";`));
console.log(`OK  API_URL を「${value || "(空)"}」にしました。次に npm test を流してください。`);
