// app.json に、アプリ名・bundleId・アイコンがきちんと入っているかを確かめる。 node test/check_app_json.mjs
// アイコンは会社の決まりで dot(ChatGPT)が作る。今は「仮の単色」。仮のままの本番ビルドは check_release が止める。
import fs from "fs";
import zlib from "zlib";
import { p, checker } from "./_root.mjs";
const { check, done } = checker();
const app = JSON.parse(fs.readFileSync(p("app.json"), "utf8")).expo;

check("アプリ名が「ウレコトバ」", app.name === "ウレコトバ");
check("ホーム画面の表示名も「ウレコトバ」", app.ios?.infoPlist?.CFBundleDisplayName === "ウレコトバ");
check("bundleIdentifier が jp.co.ryuride.urikotoba", app.ios?.bundleIdentifier === "jp.co.ryuride.urikotoba");
check("iPhone と Android の両方(platforms)", JSON.stringify(app.platforms) === '["ios","android"]');
const an = app.android || {};
check("Android の package が jp.co.ryuride.urikotoba", an.package === "jp.co.ryuride.urikotoba");
check("Android:使わない許可を外している", ["SYSTEM_ALERT_WINDOW", "READ_EXTERNAL_STORAGE", "WRITE_EXTERNAL_STORAGE", "RECORD_AUDIO"].every((x) => (an.blockedPermissions || []).includes("android.permission." + x)));
check("Android:保存した文を Google のバックアップに出さない(「スマホの中だけ」を守る)", an.allowBackup === false);
check("Android:キーボードが出たら画面を縮める", an.softwareKeyboardLayoutMode === "resize");
check("Android:アイコンの前景と背景がある", !!an.adaptiveIcon?.foregroundImage && fs.existsSync(p(an.adaptiveIcon.foregroundImage)) && /^#[0-9A-Fa-f]{6}$/.test(an.adaptiveIcon.backgroundColor || ""));
const eas = JSON.parse(fs.readFileSync(p("eas.json"), "utf8")).build;
check("eas.json:試しは apk、本番は app-bundle", eas.preview.android?.buildType === "apk" && eas.production.android?.buildType === "app-bundle");
check("暗号化の申告(ITSAppUsesNonExemptEncryption=false)がある", app.ios?.infoPlist?.ITSAppUsesNonExemptEncryption === false);
check("カメラ・写真・位置・マイクの許可は聞かない(使わない)", !/NSCamera|NSPhotoLibrary|NSLocation|NSMicrophone/.test(JSON.stringify(app)));
check("Face ID の許可は聞かない", JSON.stringify(app.plugins).includes('"faceIDPermission":false'));

function png(file) {
  const b = fs.readFileSync(file);
  if (b.readUInt32BE(0) !== 0x89504e47) return null;
  let q = 8, w, h, depth, type;
  while (q < b.length) { const len = b.readUInt32BE(q), t = b.toString("ascii", q + 4, q + 8), d = b.subarray(q + 8, q + 8 + len); if (t === "IHDR") { w = d.readUInt32BE(0); h = d.readUInt32BE(4); depth = d[8]; type = d[9]; } q += 12 + len; }
  return { w, h, depth, type };
}
for (const [label, path] of [["アイコン(expo.icon)", app.icon], ["アイコン(ios.icon)", app.ios?.icon], ["起動画面の絵(splash)", app.splash?.image]]) {
  check(`${label} が設定されている`, typeof path === "string" && path.length > 0);
  const exists = !!path && fs.existsSync(p(path));
  check(`${label} のファイルがある(${path})`, exists);
  if (!exists) continue;
  const im = png(p(path));
  check(`${label} は PNG・1024×1024`, !!im && im.w === 1024 && im.h === 1024);
  check(`${label} に透明がない(Apple の決まり)`, !!im && im.type === 2 && im.depth === 8);
}
check("仮のアイコンを作る道具(scripts/make_icon.mjs)がある", fs.existsSync(p("scripts/make_icon.mjs")));
done();
