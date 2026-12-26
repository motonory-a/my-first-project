// 画面・お知らせ・有料の入口・同意など、決まりごとが外れていないかを確かめる。 node test/check_features.mjs
import fs from "fs";
import { execFileSync } from "child_process";
import os from "os";
import path from "path";
import { createHash } from "crypto";
import * as E from "../src/engine.js";
import { dailyMessage, planNotifications, luckyDaysOf, isLuckyDay, validBirth, soulOfBirth, todayCard } from "../src/daily.js";
import { PRODUCTS, ENTITLEMENTS, DISCLAIMER, PRIVACY_URL, FREE_MATCH_LIMIT, PASS_FEATURES, DEEP_FEATURES, DAILY_HINTS, DAILY_HINTS_BASE } from "../src/texts.js";
import { DAILY_HINTS_ADD } from "../src/daily_hints_add.js";
import { canSeeDeep, canAddMatch, calendarLocked } from "../src/access.js";

const ROOT = new URL("../", import.meta.url);
const read = (f) => fs.readFileSync(new URL(f, ROOT), "utf8");
const app = read("App.js"), pur = read("src/purchases.js"), texts = read("src/texts.js"), notify = read("src/notify.js");
let ok = true;
const check = (n, c, extra = "") => { console.log((c ? "OK  " : "NG  ") + n + extra); ok &&= !!c; };

// --- 部品の作り直し忘れ ---
const tmp = path.join(os.tmpdir(), `engine_${process.pid}.js`);
execFileSync(process.execPath, [new URL("scripts/build_engine.mjs", ROOT).pathname], { env: { ...process.env, ENGINE_OUT: tmp }, stdio: "ignore" });
check("src/engine.js がサイトの今の index.html から作ったものと同じ(作り直し忘れがない)", fs.readFileSync(tmp, "utf8") === read("src/engine.js"));
fs.unlinkSync(tmp);

// --- 絵 ---
const img = read("src/images.js");
const reqs = [...img.matchAll(/require\("\.\.\/(assets\/soul\/[^"]+)"\)/g)].map((m) => m[1]);
check("系統の絵が 94種×2枚 そろっていて、ファイルもある", reqs.length === 188 && reqs.every((f) => fs.existsSync(new URL(f, ROOT))));
check("絵の並びがサイトの対応表(SOUL_BUST・SOUL_IMG)と同じ", E.SOULS.every((s, i) => reqs[i] === "assets/" + E.SOUL_BUST[s.name] && reqs[94 + i] === "assets/" + E.SOUL_IMG[s.name]));
const siteSame = reqs.every((f) => Buffer.compare(fs.readFileSync(new URL(f, ROOT)), fs.readFileSync(new URL("../" + f.replace("assets/", ""), ROOT))) === 0);
check("絵の中身がサイトの絵と同じ(手を加えていない)", siteSame);

// --- 同意・楽しみとしての表示・プライバシー ---
check("同意(楽しみとしての内容・プライバシーポリシー)にチェックしないと始められない", /disabled=\{!birth \|\| !ok\}/.test(app) && /accessibilityRole="checkbox"/.test(app));
check("同意していないときは、はじめの画面から始まる", /!agreed \? \(\s*<Welcome/.test(app));
check("「楽しみとしての内容です」の文がある", DISCLAIMER.includes("楽しみのためのもの") && /DISCLAIMER_SHORT = "楽しみとしての内容です。"/.test(texts));
check("はじめの画面・設定・結果画面に楽しみとしての表示がある", (app.match(/\{DISCLAIMER\}/g) || []).length >= 2 && /<Note \/>/.test(app));
check("プライバシーポリシーのページがある(ios-app/privacy.html)", PRIVACY_URL.endsWith("/my-first-project/ios-app/privacy.html") && fs.existsSync(new URL("privacy.html", ROOT)));
check("はじめの画面・設定・購入画面からプライバシーポリシーを開ける", (app.match(/open\(PRIVACY_URL\)/g) || []).length >= 3);
check("入力を全部消せる", /createJournal\(AsyncStorage, KEY/.test(app) && /journal\.current\.reset\(/.test(app)
  && /await db\.removeItem\(key\)/.test(read("src/journal.js")) && /入力を全部消す/.test(app));
check("外へ送る通信が無い(fetch・XMLHttpRequest を使っていない)", !/\bfetch\(|XMLHttpRequest/.test(app + pur + notify + read("src/daily.js") + read("src/billing.js") + read("src/journal.js")));

// --- 有料の入口(RevenueCat は形だけ。鍵は入れない) ---
check("商品IDが jp.co.ryuride.tamashii. で始まる", Object.values(PRODUCTS).every((p) => p.id.startsWith("jp.co.ryuride.tamashii.")));
check("値段の表示が決定どおり(月480円・年3,800円・買い切り980円)", PRODUCTS.monthly.price === "月480円" && PRODUCTS.yearly.price === "年3,800円" && PRODUCTS.deep.price === "980円");
check("RevenueCat の鍵は空のまま", /RC_KEYS = \{ ios: "", android: "" \}/.test(pur));
check("鍵らしい文字列がどこにも入っていない", !/appl_[A-Za-z0-9]{10,}|goog_[A-Za-z0-9]{10,}|sk_[A-Za-z0-9]{10,}|-----BEGIN/.test(app + pur + texts + notify));
check("鑑定結果(Result)は有料の確認なしで出る", !/function Result[\s\S]*?own\./.test(app.slice(app.indexOf("function Result"), app.indexOf("// ---------- 魂の設計図"))));
// 2026-12-20 代表の決定:深掘りパス(月額・年額)を持つ人は魂の設計図も見られる。買い切りだけの人は魂の設計図のみ
const NONE = { pass: false, deep: false }, PASS = { pass: true, deep: false }, DEEP = { pass: false, deep: true }, BOTH = { pass: true, deep: true };
check("画面は、見られるかどうかを src/access.js の決まりで判断している",
  /if \(!canSeeDeep\(own\)\) return <Locked kind="deep"/.test(app) && /const canAdd = canAddMatch\(own, friends\.length\)/.test(app) && /const locked = calendarLocked\(own, i\)/.test(app)
  && !/own\.(pass|deep)/.test(app.slice(app.indexOf("function Deep"), app.indexOf("// ---------- 5. 94の図鑑")))
  && !/own\.(pass|deep)/.test(app.slice(app.indexOf("function Calendar"), app.indexOf("// ---------- 7. 石とブレスレット")).replace("{!own.pass ? <Btn", "")));
check("魂の設計図:何も買っていない人は見られない", canSeeDeep(NONE) === false && canSeeDeep(undefined) === false && canSeeDeep({}) === false);
check("魂の設計図:買い切り(980円)の人は見られる", canSeeDeep(DEEP) === true && ENTITLEMENTS.deep === "deep");
check("魂の設計図:深掘りパス(月額・年額)の人も見られる", canSeeDeep(PASS) === true && canSeeDeep(BOTH) === true && ENTITLEMENTS.pass === "pass");
check(`相性:無料と買い切りだけの人は${FREE_MATCH_LIMIT}人まで、深掘りパスの人は無制限`, FREE_MATCH_LIMIT === 1
  && canAddMatch(NONE, 0) && !canAddMatch(NONE, 1) && canAddMatch(DEEP, 0) && !canAddMatch(DEEP, 1) && canAddMatch(PASS, 1) && canAddMatch(PASS, 50) && canAddMatch(BOTH, 50));
check("開運カレンダー:今月は全員無料、来月以降は深掘りパスの人だけ(買い切りだけでは見られない)",
  [NONE, DEEP, PASS, BOTH].every((o) => !calendarLocked(o, 0)) && calendarLocked(NONE, 1) && calendarLocked(DEEP, 5) && !calendarLocked(PASS, 1) && !calendarLocked(BOTH, 11));
check("購入画面の説明が決定どおり(パスに魂の設計図が入る・買い切りの欄にパスなら読めると書く)",
  PASS_FEATURES.some((x) => x.includes("魂の設計図")) && DEEP_FEATURES.some((x) => x.includes("深掘りパス") && x.includes("読めます")));
check("購入の復元・定期購入の説明・利用規約がある", /pur\.restore/.test(app) && /SUBSCRIPTION_NOTE/.test(app) && /open\(TERMS_URL\)/.test(app));

// --- 生年月日の入力 ---
check("ない日付を受け付けない(2月30日・うるう年でない2月29日・13月)", !validBirth(2001, 2, 29) && !validBirth(2000, 2, 30) && !validBirth(2000, 13, 1) && validBirth(2000, 2, 29) === "2000-02-29");
check("未来の日付・1899年以前を受け付けない", !validBirth(2099, 1, 1, new Date(2026, 11, 20)) && !validBirth(1899, 12, 31) && validBirth(1900, 1, 1) === "1900-01-01");
check("入力の形(ゼロ埋めあり・なし)で結果が変わらない", validBirth("1974", "4", "5") === "1974-04-05" && soulOfBirth("1974-04-05") === E.SOULS[E.soulIndexOf("1974-4-5")]);

// --- 今日のひとこと ---
let sameNext = 0, total = 0;
for (let i = 0; i < 94; i++) {
  const b = ["1950-01-01", "1974-04-15", "1988-08-08", "2000-02-29", "2010-12-31"][i % 5].replace(/-\d\d$/, (x) => "-" + String((i % 28) + 1).padStart(2, "0"));
  for (let d = 0; d < 366; d++) {
    total++;
    const a = dailyMessage(b, new Date(2026, 0, 1 + d)).text, c = dailyMessage(b, new Date(2026, 0, 2 + d)).text;
    if (a === c) sameNext++;
  }
}
check(`今日のひとことが、次の日と同じ文にならない(${total}日分)`, sameNext === 0);
check("同じ日なら何度開いても同じ文", dailyMessage("1974-04-15", new Date(2026, 11, 20, 7)).text === dailyMessage("1974-04-15", new Date(2026, 11, 20, 23)).text);
// 追加の置き場所(src/daily_hints_add.js)に足した文も、決まりを守っているか
const hintLen = (x) => [...x].length;
const badHint = DAILY_HINTS_ADD.filter((x) => typeof x !== "string" || hintLen(x) < 15 || hintLen(x) > 70 || !x.endsWith("。") || /[\n\r"{}]/.test(x));
check(`追加のひとこと(${DAILY_HINTS_ADD.length}件)が 15〜70文字・「。」で終わる・改行や記号が入っていない`, badHint.length === 0, badHint.map((x) => `\n    「${x}」`).join(""));
const dup = DAILY_HINTS.filter((x, i) => DAILY_HINTS.indexOf(x) !== i);
check(`今日のひとこと 全${DAILY_HINTS.length}件(はじめからの${DAILY_HINTS_BASE.length}件+追加${DAILY_HINTS_ADD.length}件)に同じ文がない`, dup.length === 0, dup.join(" / "));
check("追加したひとことは、アプリの今日のひとことに自動で入る", DAILY_HINTS.length === DAILY_HINTS_BASE.length + DAILY_HINTS_ADD.length && DAILY_HINTS_ADD.every((x) => DAILY_HINTS.includes(x)));
check("今日のひとことに系統の名前が入る", dailyMessage("1974-04-15", new Date(2026, 11, 20)).text.includes(soulOfBirth("1974-04-15").name));

// --- お知らせ ---
const from = new Date(2026, 11, 20, 6, 0);
const plan = planNotifications("1974-04-15", { from, hour: 7, minute: 30, morning: true, luckyEve: true });
check("予約は iOS の上限(64件)を超えない", plan.length <= 64 && plan.length > 30, `(${plan.length}件)`);
check("朝のお知らせは毎日1件、選んだ時刻", plan.filter((p) => p.kind === "morning").every((p) => p.at.getHours() === 7 && p.at.getMinutes() === 30) && plan.filter((p) => p.kind === "morning").length === 30);
const eves = plan.filter((p) => p.kind === "luckyEve");
check("ラッキーデーの前日のお知らせは、本当に翌日がラッキーデーの日だけ", eves.length > 0 && eves.every((p) => isLuckyDay("1974-04-15", new Date(p.at.getFullYear(), p.at.getMonth(), p.at.getDate() + 1))));
const allLucky = [];
for (let i = 1; i <= 30; i++) { const d = new Date(2026, 11, 20 + i); if (isLuckyDay("1974-04-15", d)) allLucky.push(d.toDateString()); }
check("30日先までのラッキーデーの前日を漏れなく予約", allLucky.every((x) => eves.some((p) => new Date(p.at.getFullYear(), p.at.getMonth(), p.at.getDate() + 1).toDateString() === x)));
check("過去の時刻には予約しない", plan.every((p) => p.at > from));
check("初期設定は朝のお知らせだけオン", /DEFAULT_PREFS = \{ morning: true, luckyEve: false/.test(app));
check("お知らせの許可は、説明を見せてからボタンで聞く(起動直後にいきなり聞かない)", /onPress=\{onNotif\}/.test(app) && !/useEffect\(\(\) => \{[^}]*askPermission/.test(app));
check("月の変わり目(12/31→1/1)でもラッキーデーを正しく出す", luckyDaysOf("1974-04-15", new Date(2027, 0, 1)).month === 1);


// --- 画面に書いたサイトの決まり文句が、サイトと一字一句同じ ---
const site = fs.readFileSync(new URL("../index.html", ROOT), "utf8");
const PHRASES = ["あなたの魂の系統は？", "アッキーの「ニギハヤヒと俺日記」に登場", "地球での使命：", "守護石：", "あなたと縁のある魂",
  "あなたのまわりにも、こんな魂の人がいるかもしれません。思い当たる人はいますか？", "相性ぴったり", "心地よい仲間", "刺激をくれる相手",
  "数秘術と九星気学をもとにした、お楽しみの読み解きです。", "これから3か月", "ラッキーアイテム", "アッキーより", "魂の設計図",
  "算命学・西洋占星術・マヤ暦で、生まれ持った設計図を読み解きます", "生まれ日の守護石", "のエネルギーと響き合う石です。",
  "天中殺は、新しいことを無理に広げるより、今あるものを整えたり学んだりするのに向く時期といわれます。", "(各年とも節分の翌日から1年間)",
  "毎年の天中殺の月：", "星座の境目の日に生まれた方は、生まれ年によって前後の星座になることがあります。", "人生の大きな流れを表す紋章です",
  "算命学・西洋占星術・マヤ暦をもとにした、お楽しみの読み解きです。", "毎日の過ごし方", "伸びやすい分野 ", "じっくり向き合うテーマ "];
const miss = PHRASES.filter((x) => !site.includes(x) || !app.includes(x));
check(`画面の決まり文句 ${PHRASES.length}個がサイトと一字一句同じ`, miss.length === 0, miss.join(" / "));

// --- 時差:誕生日からの計算は時間帯に左右されない(run_all.mjs が時間帯を変えて、この指紋を比べる) ---
const h = createHash("sha256");
for (let t = Date.UTC(1900, 0, 1); t <= Date.UTC(2030, 11, 31); t += 864e5) {
  const d = new Date(t), b = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
  h.update(b + E.soulIndexOf(b) + JSON.stringify(E.maya(b)) + E.fortune(b, new Date(2026, 5, 15, 12)).hon);
}
console.log("FINGERPRINT " + h.digest("hex"));
console.log(ok ? "\nすべて合格" : "\n不合格あり");
process.exit(ok ? 0 : 1);
