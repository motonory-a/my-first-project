// 文言のそろいを確かめる。 node test/check_texts.mjs
// ・日本語と英語で鍵(キー)がそろっている/空の文がない/{n} などの差し込みがそろっている
// ・英語の文に日本語が混じっていない
// ・画面(App.js)に文言を直接書いていない。画面で使う鍵が全部ある
// ・受験生をあおる言い方、合格や成績を約束する言い方がない
import fs from "fs";
import * as acorn from "acorn";
import { transformSync } from "esbuild";
import { STRINGS, LANGS, t, pickLang, fmtClock, fmtDuration } from "../src/i18n.js";
import { allRewards } from "../src/rewards.js";
import { THEMES } from "../src/access.js";

let ok = true;
const check = (n, c, extra = "") => { console.log((c ? "OK  " : "NG  ") + n + extra); ok &&= !!c; };
const CJK = /[\u3040-\u30ff\u3400-\u9fff\uff01-\uff60]/;
const ja = STRINGS.ja, en = STRINGS.en;

check("ことばは日本語と英語の2つ", LANGS.join() === "ja,en" && Object.keys(STRINGS).sort().join() === "en,ja");
const onlyJa = Object.keys(ja).filter((k) => !(k in en)), onlyEn = Object.keys(en).filter((k) => !(k in ja));
check(`日本語と英語で鍵がそろっている(${Object.keys(ja).length}個)`, !onlyJa.length && !onlyEn.length, onlyJa.concat(onlyEn).map((k) => "\n    " + k).join(""));
const empty = LANGS.flatMap((l) => Object.entries(STRINGS[l]).filter(([, v]) => typeof v !== "string" || !v.trim()).map(([k]) => `${l}.${k}`));
check("空の文がない", !empty.length, empty.join(" "));
const ph = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join();
const phBad = Object.keys(ja).filter((k) => k in en && ph(ja[k]) !== ph(en[k]));
check("{n} などの差し込みが日英でそろっている", !phBad.length, phBad.map((k) => `\n    ${k}: ${ph(ja[k])} / ${ph(en[k])}`).join(""));
const enCjk = Object.entries(en).filter(([, v]) => CJK.test(v));
check("英語の文に日本語が混じっていない", !enCjk.length, enCjk.map(([k, v]) => `\n    ${k}: ${v}`).join(""));
const jaPlain = Object.entries(ja).filter(([k, v]) => !CJK.test(v) && !["weekdays"].includes(k));
check("日本語の文が英語のまま残っていない", !jaPlain.length, jaPlain.map(([k]) => k).join(" "));
check("曜日の並びが日英とも7つ(日曜から)", ja.weekdays.split(",").length === 7 && en.weekdays.split(",").length === 7 && ja.weekdays.startsWith("日") && en.weekdays.startsWith("Sun"));

// あおり・約束の言葉(受験生向けなので、合格・成績を約束しない。ほかの人と比べさせない)
const BANNED = [/必ず/, /絶対/, /確実/, /保証/, /合格でき/, /合格する/, /成績が上が/, /点数が上が/, /頭が良く/, /ランキング/, /負け/, /guarantee/i, /\bwill pass\b/i, /\bsure to\b/i, /\balways works\b/i, /\branking\b/i];
const banned = LANGS.flatMap((l) => Object.entries(STRINGS[l]).flatMap(([k, v]) => BANNED.filter((r) => r.test(v)).map((r) => `${l}.${k}(${r.source})`)));
check("あおる言い方・合格や成績を約束する言い方がない", !banned.length, banned.join(" "));

// OS ごとの文:Android の画面に「iPhone」「Apple」「App Store」、iPhone の画面に「Android」「Google」が出ない
const OS_WORDS = { android: /iPhone|iPad|iOS|Apple|App Store/i, ios: /Android|Google|Play ストア|Play Store/i };
for (const os of ["ios", "android"]) {
  const bad = LANGS.flatMap((l) => Object.keys(ja).map((k) => [l, k, t(l, k, {}, os)])).filter(([, k, v]) => OS_WORDS[os].test(v) || (k.endsWith("_ios") || k.endsWith("_android") ? false : /_(ios|android)$/.test(v)));
  const visible = bad.filter(([, k]) => !/_(ios|android)$/.test(k));
  check(`${os} の画面に、もう一方のOSの言葉が出ない`, !visible.length, visible.map(([l, k, v]) => `\n    ${l}.${k}: ${v}`).join(""));
}
check("お知らせの設定の場所は、OSごとに違う文が出る", t("ja", "notifDenied", null, "ios") !== t("ja", "notifDenied", null, "android") && /iPhone/.test(t("ja", "notifDenied", null, "ios")) && /アプリ/.test(t("ja", "notifDenied", null, "android")));
check("Android では、お知らせが少し遅れることがあると正直に書く", /遅れ/.test(t("ja", "notifHint", null, "android")) && /late/.test(t("en", "notifHint", null, "android")));

// 画面(App.js)の文字列を取り出す
const src = fs.readFileSync(new URL("../App.js", import.meta.url), "utf8");
const js = transformSync(src, { loader: "jsx", jsx: "transform", format: "esm" }).code;
const strs = [];
const walk = (x) => {
  if (!x || typeof x.type !== "string") return;
  if (x.type === "Literal" && typeof x.value === "string") strs.push(x.value);
  if (x.type === "TemplateElement") strs.push(x.value.cooked || "");
  for (const k in x) { const v = x[k]; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === "string") walk(v); }
};
walk(acorn.parse(js, { ecmaVersion: "latest", sourceType: "module" }));
const jaInApp = strs.filter((s) => CJK.test(s) && s !== "日本語" && !/^[\s・]+$/.test(s));
check("画面(App.js)に日本語の文言を直接書いていない(ことば選びの「日本語」と区切りの「・」だけは例外)", !jaInApp.length, jaInApp.map((s) => `\n    「${s}」`).join(""));
const used = [...src.matchAll(/\bL\(\s*"(\w+)"\s*[,)]/g)].map((m) => m[1]);
const missing = [...new Set(used)].filter((k) => !(k in ja));
check(`画面で使う鍵(${new Set(used).size}個)が全部ある`, used.length > 50 && !missing.length, missing.join(" "));
// 組み立てて使う鍵(札・テーマ・購入の結果・リズムの単位)
const built = [...allRewards().map((r) => "reward_" + r.id), ...allRewards().map((r) => "rewardHow_" + r.kind), ...THEMES.map((x) => "theme_" + x.id),
  "proThanks", "proFailed", "proRestored", "proNothing", "proRestoreFailed", "cheer3", "cheer6", "cheerGoal", "unitMin", "unitTimes"];
const builtMissing = built.filter((k) => !(k in ja) || !(k in en));
check("組み立てて使う鍵(札・テーマ・購入の結果など)も全部ある", !builtMissing.length, builtMissing.join(" "));
const pur = fs.readFileSync(new URL("../src/purchases.js", import.meta.url), "utf8");
const purMsgs = [...pur.matchAll(/"(pro[A-Z]\w+)"/g)].map((m) => m[1]);
check("購入の結果の鍵(purchases.js)が全部ある", purMsgs.length >= 5 && purMsgs.every((k) => k in ja));
// 文言の鍵が、画面・お知らせ・購入・表示の部品のどこかで使われているか(文字列として出てくるか)
const i18nSrc = fs.readFileSync(new URL("../src/i18n.js", import.meta.url), "utf8");
const corpus = src + fs.readFileSync(new URL("../src/notify_core.js", import.meta.url), "utf8") + pur + i18nSrc.slice(i18nSrc.indexOf("export function pickLang"));
const unused = Object.keys(ja).filter((k) => !built.includes(k) && !corpus.includes(`"${k.replace(/_(ios|android)$/, "")}"`) && k !== "appName");
check("使われていない文言が残っていない", !unused.length, unused.join(" "));

// 差し込み・表示の形
check("差し込み:t('ja','roundOf',{n:3,goal:9}) は「今日 3 / 9 回」", t("ja", "roundOf", { n: 3, goal: 9 }) === "今日 3 / 9 回" && t("en", "roundOf", { n: 3, goal: 9 }) === "Today 3 / 9");
check("鍵がないときは日本語に、それもなければ鍵そのものを出す(画面が空にならない)", t("fr", "start") === "開始" && t("ja", "nope_key") === "nope_key");
check("ことば選び:日本の端末は日本語、それ以外は英語、手で選べば優先", pickLang("auto", "ja-JP") === "ja" && pickLang("auto", "en-US") === "en" && pickLang("auto", "zh-TW") === "en" && pickLang("en", "ja-JP") === "en" && pickLang("auto", "") === "en");
check("残り時間の表示 mm:ss(端数は切り上げ。0未満にしない。60分以上は h:mm:ss)",
  fmtClock(30 * 60000) === "30:00" && fmtClock(1) === "00:01" && fmtClock(59001) === "01:00" && fmtClock(-5) === "00:00" && fmtClock(90 * 60000) === "1:30:00");
check("時間の表示:75分 →「1時間15分」/「1 h 15 min」、45分 →「45分」", fmtDuration("ja", 75) === "1時間15分" && fmtDuration("en", 75) === "1 h 15 min" && fmtDuration("ja", 45) === "45分");
check("アプリ名が日英で決まっている(みろく自習室 / Miroku Study Room)", ja.appName === "みろく自習室" && en.appName === "Miroku Study Room");
check("プロ版の説明に「広告なし」がない(無料版にも広告がないため)", !LANGS.some((l) => Object.entries(STRINGS[l]).some(([k, v]) => k.startsWith("pro") && /広告|\bads?\b|ad-free/i.test(v))));

console.log(ok ? "\nすべて合格" : "\n不合格あり");
process.exit(ok ? 0 : 1);
