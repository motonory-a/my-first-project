// 無料と「369 プロ」の分かれ目・購入の形・保存の形・費用0円の約束を確かめる。 node test/check_access.mjs
import fs from "fs";
import { PRODUCT, ENTITLEMENT, isPro, effectiveRhythm, canCustomizeRhythm, canExport, canUseTheme, effectiveTheme, resolveMode, THEMES } from "../src/access.js";
import { DEFAULT_RHYTHM, initialState, start } from "../src/timer.js";
import { parseSaved, serialize, sanitizeSettings, DEFAULT_SETTINGS, STORAGE_KEY } from "../src/persist.js";

let ok = true;
const check = (n, c, extra = "") => { console.log((c ? "OK  " : "NG  ") + n + extra); ok &&= !!c; };
const ROOT = new URL("../", import.meta.url);
const read = (f) => fs.readFileSync(new URL(f, ROOT), "utf8");
const FREE = { pro: false }, PRO = { pro: true };

// --- 商品(RevenueCat の形。鍵は入れない) ---
check("商品IDは jp.co.ryuride.timer369.pro(買い切り)", PRODUCT.id === "jp.co.ryuride.timer369.pro" && ENTITLEMENT === "pro");
check("参照用候補値は 480円(海外 $3.99)。画面は取得価格のみ", PRODUCT.priceJa === "480円" && PRODUCT.priceUs === "$3.99");
const pur = read("src/purchases.js");
check("RevenueCat の鍵は空のまま", /RC_KEYS = \{ ios: "", android: "" \}/.test(pur));
const allSrc = ["App.js", "src/purchases.js", "src/access.js", "src/notify.js", "src/notify_core.js", "src/i18n.js", "src/timer.js", "src/stats.js", "src/rewards.js", "src/persist.js", "src/store.js", "src/exporter.js", "src/links.js", "app.json", "eas.json"].map(read).join("\n");
check("鍵らしい文字列がどこにも入っていない", !/appl_[A-Za-z0-9]{10,}|goog_[A-Za-z0-9]{10,}|sk_[A-Za-z0-9]{10,}|-----BEGIN|AIza[0-9A-Za-z_-]{20,}/.test(allSrc));
check("鍵がないときは買う画面が動かない(準備中と出る)", /const can = !!RC_KEY/.test(pur) && /ready: ready && !!pkg/.test(pur) && /proNotReady/.test(read("App.js")));
check("購入の復元がある", /restorePurchases\(\)/.test(pur) && /pur\.restore/.test(read("App.js")));

// --- 無料とプロ ---
const custom = { focusMin: 50, breakMin: 10, longBreakMin: 30, longEvery: 4, dailyGoal: 6 };
check("無料:保存したリズムがあっても 3・6・9 のリズムで動く", JSON.stringify(effectiveRhythm(FREE, custom)) === JSON.stringify(DEFAULT_RHYTHM) && !canCustomizeRhythm(FREE));
check("プロ:自分で決めたリズムで動く(範囲外は直す)", JSON.stringify(effectiveRhythm(PRO, custom)) === JSON.stringify(custom) && effectiveRhythm(PRO, { ...custom, focusMin: 999 }).focusMin === 120 && canCustomizeRhythm(PRO));
check("記録の書き出し:プロだけ", !canExport(FREE) && canExport(PRO) && !canExport(undefined) && !canExport({}));
check("テーマ色:無料は「夜の藍」だけ、プロは全部", THEMES.filter((x) => x.free).map((x) => x.id).join() === "night" && THEMES.every((x) => canUseTheme(PRO, x.id)) && THEMES.filter((x) => !x.free).every((x) => !canUseTheme(FREE, x.id)));
check("無料の人が別のテーマ色を保存していても「夜の藍」で表示", effectiveTheme(FREE, "gold", "dark").id === "night" && effectiveTheme(PRO, "gold", "dark").id === "gold" && effectiveTheme(PRO, "nope", "dark").id === "night");
check("画面の明るさ:初期は暗い画面。スマホに合わせる設定も選べる", DEFAULT_SETTINGS.mode === "dark" && resolveMode("auto", "light") === "light" && resolveMode("auto", null) === "dark" && resolveMode("light", "dark") === "light");
check("どのテーマも暗い画面と明るい画面の色がそろっている", THEMES.every((x) => ["bg", "card", "text", "sub", "line"].every((k) => /^#[0-9A-F]{6}$/i.test(x.dark[k]) && /^#[0-9A-F]{6}$/i.test(x.light[k])) && /^#[0-9A-F]{6}$/i.test(x.accent)));
// 読みやすさ(文字と背景のコントラスト比 4.5 以上)
const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const lowC = THEMES.flatMap((x) => ["dark", "light"].flatMap((m) => [["text", 4.5], ["sub", 4.5]].filter(([k, need]) => ratio(x[m][k], x[m].bg) < need).map(([k]) => `${x.id}.${m}.${k}`)));
check("どのテーマでも、文字と背景のコントラストが十分(4.5 以上)", !lowC.length, lowC.join(" "));
check("ボタンの濃い文字とアクセント色のコントラストが十分", THEMES.every((x) => ratio("#101318", x.accent) >= 4.5));
const screens = read("App.js").slice(read("App.js").indexOf("// ---------- タイマー"));
check("各画面は access.js の決まり(isPro・canExport など)で判断している(own.pro を直接見ない)", screens.length > 1000 && !/own\.pro/.test(screens) && /canExport\(own\)/.test(screens) && /canUseTheme\(own, x\.id\)/.test(screens));

// --- 保存の形 ---
check("保存の鍵は timer369:v1", STORAGE_KEY === "timer369:v1");
const st = start(initialState(), DEFAULT_RHYTHM, 1e12, null).state;
const round = parseSaved(serialize({ timer: st, sessions: [{ s: 1e12, e: 1e12 + 60000, done: true }], settings: { ...DEFAULT_SETTINGS, lang: "en" } }));
check("保存して読み直すと、同じ状態に戻る", round.timer.endsAt === st.endsAt && round.sessions.length === 1 && round.settings.lang === "en");
const broken = parseSaved("{not json");
check("保存が壊れていても、初期の状態で起動できる", broken.timer.phase === "ready" && broken.sessions.length === 0 && broken.settings.mode === "dark");
check("設定の変な値は初期値に戻す", JSON.stringify(sanitizeSettings({ lang: "fr", mode: 3, themeId: "x", notif: "yes", rhythm: { focusMin: -1 } })) === JSON.stringify({ ...DEFAULT_SETTINGS, rhythm: { ...DEFAULT_RHYTHM, focusMin: 5 } }));
check("初期設定:お知らせはオン・許可はまだ聞いていない・ことばはスマホに合わせる", DEFAULT_SETTINGS.notif === true && DEFAULT_SETTINGS.askedNotif === false && DEFAULT_SETTINGS.lang === "auto");
check("起動直後は前回の購入の状態を使い、RevenueCat の返事が来たらそちらを優先して覚え直す",
  DEFAULT_SETTINGS.proCache === false && sanitizeSettings({ proCache: "true" }).proCache === false && sanitizeSettings({ proCache: true }).proCache === true
  && /const proNow = pur\.known \? pur\.own\.pro : data\.settings\.proCache;/.test(read("App.js")) && /proCache: pur\.own\.pro/.test(read("App.js")) && /setKnown\(true\)/.test(pur));
check("記録を全部消せる(確認してから)", /eraseConfirm/.test(read("App.js")) && /const empty = count\(\{ \.\.\.before, timer: T\.initialState\(\), sessions: \[\] \}\);[\s\S]*?store\.erase\(empty\)/.test(read("App.js")) && /next\.sessions \?\? prev\.sessions/.test(read("App.js")));

// --- 費用0円・オフラインの約束 ---
const pkg = JSON.parse(read("package.json"));
const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
const NG_DEPS = /openai|anthropic|gemini|elevenlabs|speech|tts|voice|admob|ads|analytics|firebase|sentry|amplitude|mixpanel|segment|facebook|appsflyer|adjust|tracking|axios|supabase|aws/i;
check("AI・音声合成・広告・解析・サーバーの部品が入っていない", !deps.some((d) => NG_DEPS.test(d)), deps.filter((d) => NG_DEPS.test(d)).join(" "));
const code = ["App.js", "src/purchases.js", "src/notify.js", "src/notify_core.js", "src/timer.js", "src/stats.js", "src/rewards.js", "src/persist.js", "src/store.js", "src/exporter.js", "src/i18n.js", "src/access.js"].map(read).join("\n");
check("外へデータを送る通信がない(fetch・XMLHttpRequest・WebSocket を使っていない)", !/\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon/.test(code));
check("広告・トラッキングの許可(ATT)を求めていない", !/NSUserTrackingUsageDescription|requestTrackingPermissions/.test(allSrc));
check("位置情報・カメラ・マイクなどの許可を使っていない", !/NSLocation|NSCamera|NSMicrophone|NSContacts|NSPhotoLibrary/.test(allSrc));

console.log(ok ? "\nすべて合格" : "\n不合格あり");
process.exit(ok ? 0 : 1);
