// アプリの大事な決まりが外れていないかを確かめる。 node test/check_features.mjs
// ・入力は同意のあとでしか送らない ・送る中身は決まった欄だけ ・入力は保存しない(作った文の保存はこの iPhone の中だけ)
// ・危ない言葉が残っているとコピー・共有の前に確認が出る ・鍵はアプリに入れない ・課金(月額・年額)は形だけ(鍵は空)
import fs from "fs";
import path from "path";
import { build } from "esbuild";
import { p, base, imp, checker } from "./_root.mjs";
const { check, done } = checker();
const app = fs.readFileSync(p("App.js"), "utf8");
const src = (f) => fs.readFileSync(p("src", f), "utf8");
const allApp = [app, ...fs.readdirSync(p("src")).map(src)].join("\n");

// esbuild で部品を差し替えて、本物のコードを動かす
const load = async (file, stubs) => {
  const plugin = { name: "stub", setup(b) {
    for (const [i, [re, code]] of stubs.entries()) {
      b.onResolve({ filter: re }, () => ({ path: "s" + i, namespace: "stub" }));
      b.onLoad({ filter: new RegExp("^s" + i + "$"), namespace: "stub" }, () => ({ contents: code, resolveDir: p("src") }));
    }
  } };
  const out = await build({ entryPoints: [file], bundle: true, write: false, format: "esm", platform: "neutral", plugins: [plugin], logLevel: "silent" });
  return import("data:text/javascript;base64," + Buffer.from(out.outputFiles[0].text).toString("base64"));
};
const CFG = (url) => [/config\.js$/, `export const API_URL=${JSON.stringify(url)};`];

// 1. 同意と送る中身(api.js を動かして確かめる)
{
  const api = await load(p("src/api.js"), [CFG("https://api.example.test")]);
  const sent = []; globalThis.fetch = async (u, o) => { sent.push({ u: String(u), o }); return new Response(JSON.stringify({ ok: true, result: {}, issues: {}, status: { left: 2 } }), { status: 200 }); };
  const form = { name: "いちごタルト", features: "朝摘み", price: "480円", mood: "", season: "", category: "sweets", secretNote: "送らない" };
  let r = await api.generate({ consent: false, deviceId: "x".repeat(20), tone: "gentle", form });
  check("同意が無いと、入力はどこにも送られない(動かして確認)", sent.length === 0 && r.error === "no_consent");
  r = await api.generate({ consent: true, deviceId: "x".repeat(20), tone: "gentle", form: { ...form, name: " " } });
  check("商品名が空なら送らない", sent.length === 0 && r.error === "no_name");
  r = await api.generate({ consent: true, deviceId: "x".repeat(20), tone: "gentle", form });
  check("同意があれば、当社のサーバー(/generate)にだけ送る", sent.length === 1 && sent[0].u === "https://api.example.test/generate" && r.ok === true);
  const body = JSON.parse(sent[0].o.body);
  check("送るのは端末の印・トーン・入力だけ", JSON.stringify(Object.keys(body).sort()) === JSON.stringify(["deviceId", "input", "tone"]));
  check("入力は決まった欄(商品名・特徴・値段・雰囲気・季節・業種)だけ。空の欄と知らない欄は送らない", JSON.stringify(body.input) === JSON.stringify({ name: "いちごタルト", features: "朝摘み", price: "480円", category: "sweets" }));
  globalThis.fetch = async () => { throw new Error("offline"); };
  r = await api.generate({ consent: true, deviceId: "x".repeat(20), tone: "gentle", form });
  check("つながらないときは「つながりませんでした」の扱い", r.ok === false && r.error === "offline");
  globalThis.fetch = async () => new Response(JSON.stringify({ error: "free_used_up", status: { left: 0 } }), { status: 429 });
  r = await api.generate({ consent: true, deviceId: "x".repeat(20), tone: "gentle", form });
  check("サーバーの答え(回数切れなど)をそのまま画面に伝える", r.ok === false && r.error === "free_used_up" && r.status.left === 0);
  const api2 = await load(p("src/api.js"), [CFG("")]);
  const n = sent.length; globalThis.fetch = async (u, o) => { sent.push(u); return new Response("{}"); };
  r = await api2.generate({ consent: true, deviceId: "x".repeat(20), tone: "gentle", form });
  check("サーバーの住所が空のあいだは、どこにも送らず「準備中」", r.error === "not_ready" && sent.length === n);
}

// 2. 入力を保存しない・作った文の保存はこの iPhone の中だけ(storage.js を動かして確かめる)
{
  const mem = new Map();
  globalThis.__AS = { getItem: async (k) => mem.get(k) ?? null, setItem: async (k, v) => { mem.set(k, v); }, removeItem: async (k) => { mem.delete(k); } };
  const st = await load(p("src/storage.js"), [[/^@react-native-async-storage\/async-storage$/, "export default globalThis.__AS;"]]);
  const result = { instagram: { text: "a", hashtags: ["#b"] }, pop: { headline: "c", body: "d" }, line: { text: "e" }, shop: { title: "f", body: "g" } };
  let list = await st.saveItem({ title: "いちごタルト", tone: "gentle", result, features: "送らない", price: "保存しない" });
  const savedJson = mem.get(st.SAVED_KEY);
  check("保存するのは 番号・日時・商品名・トーン・作った文 だけ(特徴・値段などの入力は保存しない)", JSON.stringify(Object.keys(JSON.parse(savedJson)[0]).sort()) === JSON.stringify(["at", "id", "result", "title", "tone"]) && !savedJson.includes("送らない") && !savedJson.includes("保存しない"));
  for (let i = 0; i < 205; i++) list = await st.saveItem({ title: "t" + i, tone: "gentle", result });
  check(`保存は新しい順に ${st.SAVED_MAX} 件まで`, list.length === st.SAVED_MAX && list[0].title === "t204");
  list = await st.updateItem(list[0].id, { ...result, line: { text: "書きかえ" } });
  check("保存した文を書きかえると、そのまま保存し直す", (await st.loadSaved())[0].result.line.text === "書きかえ");
  list = await st.deleteItem(list[0].id);
  check("保存した文を消せる", list.length === st.SAVED_MAX - 1 && (await st.loadSaved()).length === st.SAVED_MAX - 1);
  mem.set(st.SAVED_KEY, "壊れたデータ");
  check("保存のデータが壊れていても落ちない", (await st.loadSaved()).length === 0);
  check("保存の処理は外に何も送らない(fetch を使わない)", !/fetch\(/.test(src("storage.js")));
  check("App.js の保存は 商品名・トーン・作った文 だけを渡す", /saveItem\(\{ title: usedTitle, tone, result \}\)/.test(app) && (app.match(/saveItem\(/g) || []).length === 1);
  check("入力欄の中身(form)は端末にも保存しない(AsyncStorage・SecureStore に書かない)", !/AsyncStorage|SecureStore/.test(app) && !/form/.test(src("storage.js")));
  check("サーバーの住所以外に送る処理がない(fetch は api.js だけ)", fs.readdirSync(p("src")).filter((f) => f !== "api.js").every((f) => !/fetch\(/.test(src(f))) && !/fetch\(/.test(app));
}

// 3. 画面の流れ(App.js)
{
  check("入力を送る処理(generate)を呼ぶのは1か所だけで、同意の状態を渡している", (app.match(/\bgenerate\(/g) || []).length === 1 && /generate\(\{ consent, deviceId, tone, form \}\)/.test(app));
  check("「文をつくる」は、同意が無ければ同意の画面へ行く", /if \(!consent\) \{ setScreen\("consent"\); return; \}/.test(app));
  check("初めて開いたとき(まだ同意していない)は同意の画面から始まる", /setScreen\(agreed \? "home" : "consent"\)/.test(app));
  check("設定から同意を取り消せる", /saveConsent\(false\)/.test(app) && /T\.consentWithdraw/.test(app));
  check("同意の画面・入力の画面・設定から、プライバシーポリシー・利用規約・特商法の表記を開ける", (app.match(/<Links \/>/g) || []).length >= 3 && /PRIVACY_URL/.test(app) && /TERMS_URL/.test(app) && /TOKUSHOHO_URL/.test(app));
  check("危ない言葉が残っていると、コピー・共有の前に確認が出る", /if \(!hasNg\(issues\[kind\]\)\) return then\(\);/.test(app) && /const copy = \(kind\) => guard\(kind,/.test(app) && /const share = \(kind\) => guard\(kind,/.test(app));
  check("言い換え候補を押すと、その欄の言葉が置き換わる", /replaceWord\(fieldValue\(result, kind, x\.field\), x, alt\)/.test(app));
  check("書きかえるたびに言葉のチェックをやり直す(checkResult を result から計算)", /useMemo\(\(\) => checkResult\(result, inputText\), \[result, inputText\]\)/.test(app));
  check("入力の欄も、打つたびに危ない言葉を調べて知らせる", /const inputIssues = useMemo\(\(\) => findIssues\(/.test(app) && /T\.inputWarnTitle/.test(app));
  check("入力欄に上限の文字数を設定している(サーバーと同じ上限)", /maxLength=\{INPUT_LIMITS\[f\.key\]\}/.test(app));
  check("コピーは expo-clipboard、共有は iPhone の共有の画面", /Clipboard\.setStringAsync\(kindText\(result, kind\)\)/.test(app) && /Share\.share\(\{ message: kindText\(result, kind\) \}\)/.test(app));
  check("4種類それぞれにコピーと共有のボタンがある", /KINDS\.map\(\(kind\) =>/.test(app) && /label=\{T\.copy\}/.test(app) && /label=\{T\.share\}/.test(app));
  check("保存した文の一覧から、開く・消すができる(消す前に確認)", /onOpen\(x\)/.test(app) && /T\.removeTitle/.test(app) && /deleteItem\(id\)/.test(app));
  check("設定に、自動更新の説明・購入の復元・サブスクリプションの確認がある", /T\.autoRenew/.test(app) && /T\.restore/.test(app) && /MANAGE_URL/.test(app));
}

// 4. 組み立て(コピーする文)
{
  const { kindText, setField } = await imp(p("src/compose.js"));
  const R = { instagram: { text: "本文", hashtags: ["#a", "#b"] }, pop: { headline: "見出し", body: "説明" }, line: { text: "配信" }, shop: { title: "商品名", body: "説明文" } };
  check("Instagram は本文の下にハッシュタグ", kindText(R, "instagram") === "本文\n\n#a #b");
  check("POP は見出しと説明、LINE は本文、ネットショップは商品名と説明", kindText(R, "pop") === "見出し\n説明" && kindText(R, "line") === "配信" && kindText(R, "shop") === "商品名\n\n説明文");
  const R2 = setField(R, "instagram", "hashtags", "#x  #y ");
  check("ハッシュタグを書きかえると並びに戻り、元の結果は変わらない", JSON.stringify(R2.instagram.hashtags.filter(Boolean)) === '["#x","#y"]' && R.instagram.hashtags.length === 2);
  check("打っている途中の空白は消えない(次のタグを打てる)", R2.instagram.hashtags.join(" ") === "#x #y ");
  check("コピーする文には空のタグを入れない", kindText(R2, "instagram") === "本文\n\n#x #y");
}

// 5. 端末の印(サーバーの決まりに合う形)
{
  const store = new Map();
  globalThis.__SS = { getItemAsync: async (k) => store.get(k) ?? null, setItemAsync: async (k, v) => { store.set(k, v); }, deleteItemAsync: async (k) => { store.delete(k); } };
  const dv = await load(p("src/device.js"), [[/^expo-secure-store$/, "export const getItemAsync=(...a)=>globalThis.__SS.getItemAsync(...a); export const setItemAsync=(...a)=>globalThis.__SS.setItemAsync(...a); export const deleteItemAsync=(...a)=>globalThis.__SS.deleteItemAsync(...a);"]]);
  const id = await dv.getDeviceId();
  check("端末の印はサーバーが受け付ける形(英数字 16〜64 文字)", /^[A-Za-z0-9_-]{16,64}$/.test(id));
  check("端末の印は一度作ったら変わらない(鍵置き場に残す)", (await dv.getDeviceId()) === id);
  check("同意はまだしていない状態から始まる", (await dv.loadConsent()) === false);
  await dv.saveConsent(true);
  check("同意すると覚える", (await dv.loadConsent()) === true);
  await dv.saveConsent(false);
  check("同意を取り消すと消える", (await dv.loadConsent()) === false);
}

// 6. 鍵と課金の形
{
  check("アプリに鍵が書かれていない(AIの鍵・RevenueCat の鍵)", !/sk-ant-|sk_[A-Za-z0-9]{10,}|appl_[A-Za-z0-9]{6,}|x-api-key|api\.anthropic\.com/.test(allApp));
  check("RevenueCat の公開キーは空のまま(本番の準備ができるまで買う画面は動かない)", /export const RC_KEYS = \{ ios: "", android: "" \};/.test(src("purchases.js")));
  check("RevenueCat の利用者IDは端末の印(サーバーが会員かを確かめられる)", /appUserID: deviceId/.test(src("purchases.js")));
  check("月額・年額の2つを読みこむ", /monthly: find\(PRODUCTS\.monthly\.id\)/.test(src("purchases.js")) && /yearly: find\(PRODUCTS\.yearly\.id\)/.test(src("purchases.js")));
  check("会員かどうかは権利(pro)が有効かで決める", /entitlements\?\.active\?\.\[ENTITLEMENT\]/.test(src("purchases.js")));
  check("中継サーバーの住所(API_URL)は今は空", /^export const API_URL = "";$/m.test(src("config.js")));
  const gi = fs.readFileSync(p(".gitignore"), "utf8");
  check(".gitignore で鍵のファイル(.env・証明書)を除いている", [".env*", "*.p8", "*.p12", "*.key", "node_modules/"].every((x) => gi.includes(x)));
}
done();
