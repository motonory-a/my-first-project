// 各画面の文言を確かめる。 node test/check_texts.mjs
// ・画面の文言に、危ない言葉(景品表示法・薬機法)が入っていない ・使っている文言が全部ある・使っていない文言がない
// ・同意・自動更新・回数・値段など、必ず書くことが書いてある ・サーバーと同じ決まり(上限・トーン・業種)
import fs from "fs";
import { p, base, imp, checker } from "./_root.mjs";
const { check, done } = checker();
const X = await imp(p("src/texts.js"));
const { findIssues } = await imp(p("src/checker.js"));
const cfgSrc = fs.readFileSync(p("src/config.js"), "utf8");
const app = fs.readFileSync(p("App.js"), "utf8");
const server = fs.readFileSync(base("server/src/index.js"), "utf8");
const toml = fs.readFileSync(base("server/wrangler.toml"), "utf8");
const { T, ERROR_TEXT, FORM, TONES, CATEGORIES, KIND_LABEL, FIELD_LABEL, INPUT_LIMITS, fmt } = X;

// 1. 画面の文言に危ない言葉がない
const all = [
  ...Object.entries(X.REPORT_REASONS || {}).map(([k, v]) => [`REPORT.${k}`, v]),
  ...Object.entries(T).map(([k, v]) => [`T.${k}`, v]),
  ...Object.entries(ERROR_TEXT).map(([k, v]) => [`ERROR_TEXT.${k}`, v]),
  ...FORM.flatMap((f) => [[`FORM.${f.key}.label`, f.label], [`FORM.${f.key}.ph`, f.ph]]),
  ...Object.entries({ ...TONES, ...CATEGORIES, ...KIND_LABEL, ...FIELD_LABEL }).map(([k, v]) => [k, v]),
];
const bad = all.filter(([, v]) => findIssues(v).length);
check(`画面の文言(${all.length}個)に、危ない言葉(景品表示法・薬機法)が入っていない`, bad.length === 0, "\n    " + bad.map(([k, v]) => `${k}「${v}」→ ${findIssues(v).map((x) => x.word).join(",")}`).join("\n    "));
// App.js に日本語の文言を直接書いていない(全部 texts.js に置く。コメントは除く)
const noComments = app.replace(/\/\/[^\n]*/g, "").replace(/\{\/\*[\s\S]*?\*\/\}/g, "");
const kana = noComments.match(/[\u3041-\u3096\u30A1-\u30FA\u4E00-\u9FFF]+/g) || [];
check("App.js に日本語の文言を直接書いていない(全部 src/texts.js に置く)", kana.length === 0, `(${kana.slice(0, 5).join(",")})`);

// 2. 使っている文言が全部ある・使っていない文言がない
const used = new Set([...app.matchAll(/\bT\.([A-Za-z_0-9]+)/g)].map((m) => m[1]));
// 購入のお知らせ(pur.msg)は T[pur.msg] で出す
// 並べる文の名前(fact_…)は T[`fact_${x.label}`] で出す
if (/T\[`fact_\$\{x\.label\}`\]/.test(app)) Object.keys(T).filter((k) => k.startsWith("fact_")).forEach((k) => used.add(k));
if (/T\.noteHead/.test(fs.readFileSync(p("src/compose.js"), "utf8"))) used.add("noteHead");
const msgKeys = [...fs.readFileSync(p("src/purchases.js"), "utf8").matchAll(/setMsg\(([^)]*)\)/g)].flatMap((m) => [...m[1].matchAll(/"([A-Za-z]+)"/g)].map((x) => x[1]));
// 買った結果の文言の名前は billing.js の buyResult が返す
msgKeys.push(...[...fs.readFileSync(p("src/billing.js"), "utf8").matchAll(/"(buy[A-Z][A-Za-z]+|bought)"/g)].map((m) => m[1]));
msgKeys.forEach((k) => used.add(k));
const missing = [...used].filter((k) => !(k in T));
const unused = Object.keys(T).filter((k) => !used.has(k));
check("画面が使っている文言が、全部 texts.js にある", missing.length === 0, `(無い: ${missing.join(",")})`);
check("texts.js に、使っていない文言が残っていない", unused.length === 0, `(使っていない: ${unused.join(",")})`);
check("購入のお知らせ(買えた・復元・失敗)の文言がある", msgKeys.length >= 4 && msgKeys.every((k) => T[k]));
// サーバーが返す答え(error)に、全部画面の文言がある
const serverErrors = new Set([...server.matchAll(/error: "([a-z_]+)"/g)].map((m) => m[1]).concat([...server.matchAll(/return "([a-z_]+)";/g)].map((m) => m[1])));
const appErrors = new Set([...fs.readFileSync(p("src/api.js"), "utf8").matchAll(/error: "([a-z_]+)"/g)].map((m) => m[1]));
const NOT_SHOWN = new Set(["not_found", "bad_request", "bad_device", "bad_tone", "too_large"]); // 普通に使っていて出ない答え(出たら server_error の文言)
const noText = [...serverErrors, ...appErrors].filter((e) => !NOT_SHOWN.has(e) && !ERROR_TEXT[e]);
check("サーバーとアプリの答えに、全部画面の文言がある", noText.length === 0 && serverErrors.size >= 10, `(文言が無い: ${noText.join(",")})`);
check("知らない答えのときに出す文言(server_error)がある", !!ERROR_TEXT.server_error && /ERROR_TEXT\.server_error/.test(app));

// 3. 必ず書くこと
check("同意の文:入力がAI(Anthropic社のClaude)に送られる・当社は保存しない・30日以内に削除・長く残る場合がある",
  /Anthropic社のClaude/.test(T.consentBody) && /当社は入力を保存しません/.test(T.consentBody) && /30日以内に自動で削除/.test(T.consentBody) && /規約違反の調査/.test(T.consentBody) && /法律で必要/.test(T.consentBody));
check("個人の情報を入れないよう、入力画面と同意画面で伝える", /個人の情報は入れないでください/.test(T.personalNote) && (app.match(/T\.personalNote/g) || []).length >= 2);
check("自動更新の説明(Apple のアカウントに請求・24時間前までに解約・自動的に更新・解約のしかた)", /Apple のアカウント/.test(T.autoRenewIos) && /24時間前まで/.test(T.autoRenewIos) && /自動的に更新/.test(T.autoRenewIos) && /サブスクリプション/.test(T.autoRenewIos));
check("言葉のチェックは目安で、法律の判断ではないと書いてある", /機械による目安/.test(T.checkNote) && /法律の判断ではありません/.test(T.checkNote));
check("トーンは4つ(やさしい・元気・上品・面白い)", JSON.stringify(Object.values(TONES)) === JSON.stringify(["やさしい", "元気", "上品", "面白い"]));
check("4種類の名前(Instagram・POP・LINE・ネットショップ)", /Instagram/.test(KIND_LABEL.instagram) && /POP/.test(KIND_LABEL.pop) && /LINE/.test(KIND_LABEL.line) && /ネットショップ/.test(KIND_LABEL.shop));
check("入力欄は5つ(商品名・特徴・値段・お店の雰囲気・季節など)で、商品名は必須", JSON.stringify(FORM.map((f) => f.key)) === JSON.stringify(["name", "features", "price", "mood", "season"]) && /必須/.test(FORM[0].label));
check("限定・値引きは入力に書いたときだけ文に入る、と伝える", /ここに書いたときだけ/.test(T.seasonNote));
check("回数の表示(無料・会員)", fmt(T.leftFree, { n: 2, max: 3 }) === "今日はあと2回つくれます(無料は1日3回)" && fmt(T.leftPaid, { n: 49, max: 50 }) === "今日はあと49回つくれます(会員は1日50回)");
check("会員の説明に1日50回・無料1日3回", fmt(T.planBody, { paid: 50, free: 3 }) === "1日50回まで文をつくれます(無料は1日3回)。");
check("無料の回数を使い切ったときの文言で会員の回数(50回)を伝える", /50回/.test(ERROR_TEXT.free_used_up));
const when = ["month_paused", "free_used_up", "day_limit", "too_many_tries", "ai_paused", "free_paused"];
check("回数や上限で止まったときは、いつ戻るか(朝9時)を書く", when.every((k) => /朝9時/.test(ERROR_TEXT[k])), when.filter((k) => !/朝9時/.test(ERROR_TEXT[k])).join(","));
check("1日の上限で止まったときに「混み合っています」と書かない(待っても直らないため)", !/混み合/.test(ERROR_TEXT.month_paused + ERROR_TEXT.ai_paused + ERROR_TEXT.free_paused));
check("つくれなかったときは、回数が減っていないことを書く", ["ai_paused", "free_paused", "month_paused", "ai_busy", "ai_failed", "ai_bad_answer", "not_suitable"].every((k) => /回数は減っていません/.test(ERROR_TEXT[k] || "")));
check("つながらない・時間切れのときは、送り直しても二重に数えないことを書く", ["offline", "timeout"].every((k) => /二重には数えません/.test(ERROR_TEXT[k] || "")));
check("どの文にも、いつも注意が付く(機械の見のがしがあるため)", /確かめてください/.test(T.always) && /確かめてください/.test(T.gateListNone) && /見のがす/.test(T.gateListNone));
check("写す前の確認に、効き目・成分や日持ち・数字と期間の3つがある", /効き目/.test(T.gate1) && /アレルギー/.test(T.gate2) && /成分や日持ち/.test(T.gate2) && /数字と期間/.test(T.gate3));
check("会員のお申し込みの前に、全体の上限で会員も止まることがあると伝える", /会員の方も/.test(T.planLimit) && /T\.planLimit/.test(app));
check("問い合わせ先は info@ryuride.co.jp", /export const CONTACT_MAIL = "info@ryuride\.co\.jp";/.test(cfgSrc) && /\{mail\}/.test(T.contact));

// 4. サーバー・料金と同じ決まり
const S = await imp(base("server/src/index.js"));
check("報告の理由と、文の長さの上限がサーバーと同じ", !!X.REPORT_REASONS && JSON.stringify(Object.keys(X.REPORT_REASONS)) === JSON.stringify(S.REPORT_REASONS) && X.REPORT_MAX === S.REPORT_MAX && X.REPORT_MAX === 2000);
check("報告で何を送り、いつ消すかを書いてある", /30日/.test(T.reportSends || "") && /AIには送りません/.test(T.reportSends || ""));
check("入力の上限がサーバーと同じ", JSON.stringify(INPUT_LIMITS) === JSON.stringify(S.INPUT_LIMITS));
check("トーンがサーバーと同じ", JSON.stringify(TONES) === JSON.stringify(S.TONES));
check("業種がサーバーと同じ", JSON.stringify(CATEGORIES) === JSON.stringify(S.CATEGORIES));
const tv = (k) => Number((toml.match(new RegExp(`^${k} = "(\\d+)"`, "m")) || [])[1]);
check("無料1日3回・会員1日50回が、アプリとサーバー(wrangler.toml)で同じ", /export const FREE_PER_DAY = 3;/.test(cfgSrc) && /export const PAID_PER_DAY = 50;/.test(cfgSrc) && tv("FREE_PER_DAY") === 3 && tv("PAID_PER_DAY") === 50);
check("月額 980円・年額 9,800円、商品の名前が決まりどおり",
  /monthly: \{ id: "jp\.co\.ryuride\.urikotoba\.monthly", price: "980円"/.test(cfgSrc) && /yearly: \{ id: "jp\.co\.ryuride\.urikotoba\.yearly", price: "9,800円"/.test(cfgSrc));
check("会員の権利の名前(pro)がアプリとサーバーで同じ", /export const ENTITLEMENT = "pro";/.test(cfgSrc) && S.ENTITLEMENT === "pro");
done();
