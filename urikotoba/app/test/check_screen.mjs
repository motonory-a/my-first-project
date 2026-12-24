// 画面(App.js)を本当に動かして確かめる。 node test/check_screen.mjs
// ブラウザの代わり(jsdom)の中で、文字を入れてボタンを押す。通信はにせ物で、外へは何も送らない。
import path from "path";
import { build } from "esbuild";
import { JSDOM } from "jsdom";
import { APP, p, checker } from "./_root.mjs";
const { check, done } = checker();

const STUBS = {
  "expo-clipboard": "export const setStringAsync = async () => {};",
  "expo-secure-store": "const m = new Map(); export const getItemAsync = async (k) => m.get(k) ?? null; export const setItemAsync = async (k, v) => { m.set(k, v); }; export const deleteItemAsync = async (k) => { m.delete(k); };",
  "@react-native-async-storage/async-storage": "const m = new Map(); export default { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => { m.set(k, v); } };",
  "expo-status-bar": "export const StatusBar = () => null;",
};
const plugin = { name: "screen", setup(b) {
  b.onResolve({ filter: /^react-native$/ }, () => ({ path: path.join(APP, "node_modules/react-native-web/dist/index.js") }));
  b.onResolve({ filter: /.*/ }, (a) => (a.path in STUBS ? { path: a.path, namespace: "stub" } : a.path === "react-native-purchases" ? { path: a.path, external: true } : undefined));
  b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => ({ contents: STUBS[a.path], resolveDir: APP }));
  b.onLoad({ filter: /[\\/]src[\\/]config\.js$/ }, async (a) => ({ contents: (await import("fs")).readFileSync(a.path, "utf8").replace(/export const API_URL = "[^"]*"/, 'export const API_URL = "https://api.example.test"') }));
} };
const out = await build({
  stdin: { contents: 'import React from "react"; import { createRoot } from "react-dom/client"; import App from "./App.js"; createRoot(document.getElementById("root")).render(React.createElement(App));', resolveDir: APP, loader: "js" },
  bundle: true, write: false, format: "iife", platform: "browser", jsx: "automatic", loader: { ".js": "jsx" }, define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" },
  resolveExtensions: [".web.js", ".js", ".json", ".ts", ".tsx"], preserveSymlinks: true, plugins: [plugin], logLevel: "silent",
});

const GOOD = { ok: true, result: { instagram: { text: "焼けました。", hashtags: ["#a"] }, pop: { headline: "タルト", body: "" }, line: { text: "来てね。" }, shop: { title: "タルト", body: "冷蔵。" } }, removed: 0, status: { paid: false, left: 2 } };
async function open(answer = GOOD) {
  const sent = [];
  const dom = new JSDOM('<!DOCTYPE html><div id="root"></div>', { runScripts: "outside-only", pretendToBeVisual: true, url: "http://localhost/" });
  const w = dom.window;
  w.fetch = async (u, o) => { if (String(u).endsWith("/generate")) sent.push(JSON.parse(o.body)); return { ok: true, json: async () => (String(u).endsWith("/generate") ? answer : { paid: false, left: 3 }) }; };
  Object.assign(w, { AbortController, TextEncoder });
  w.eval(out.outputFiles[0].text);
  const tick = () => new Promise((r) => setTimeout(r, 40));
  const find = (t) => [...w.document.querySelectorAll("[role=button]")].find((e) => e.textContent === t);
  const until = async (f) => { for (let i = 0; i < 100 && !f(); i++) await tick(); return f(); };
  const tap = async (t) => { const e = await until(() => find(t)); if (!e) throw new Error(`ボタンが無い:${t}`); e.click(); await tick(); };
  const type = async (n, v) => { const e = w.document.querySelectorAll("input,textarea")[n]; Object.getOwnPropertyDescriptor(e.tagName === "INPUT" ? w.HTMLInputElement.prototype : w.HTMLTextAreaElement.prototype, "value").set.call(e, v); e.dispatchEvent(new w.Event("input", { bubbles: true })); await tick(); };
  await tap("同意してはじめる"); await until(() => find("文をつくる"));
  return { sent, tap, type, find, until, text: () => w.document.body.textContent, close: () => w.close() };
}

try {
  const a = await open();
  await a.type(0, "いちごタルト"); await a.type(1, "予約は 090-1234-5678 まで");
  await a.tap("文をつくる");
  check("電話番号が入っていると、「文をつくる」を押しても送らない", a.sent.length === 0, `(${a.sent.length}回送った)`);
  check("何が見つかったかを画面で見せる", /090-1234-5678/.test(a.text()) && !!a.find("もどって直す") && !!a.find("このままつくる"));
  if (a.find("もどって直す")) await a.tap("もどって直す");
  check("「もどって直す」では送らない", a.sent.length === 0);
  if (a.sent.length === 0) { await a.tap("文をつくる"); await a.tap("このままつくる"); }
  check("「このままつくる」を押すと、1回だけ送る", a.sent.length === 1, `(${a.sent.length}回)`);
  check("つくった文が画面に出る", !!(await a.until(() => /できあがった文/.test(a.text()))));
  a.close();
  const b = await open();
  await b.type(0, "いちごタルト"); await b.type(1, "朝摘みのいちごです"); await b.tap("文をつくる");
  check("個人の情報が無ければ、確認なしで1回送る", b.sent.length === 1, `(${b.sent.length}回)`);
  b.close();
  const c = await open({ ...GOOD, removed: 1, removedList: [{ kind: "line", field: "text", gone: ["必ず痩せる。"], before: "来てね。必ず痩せる。" }] });
  await c.type(0, "いちごタルト"); await c.tap("文をつくる"); await c.until(() => /できあがった文/.test(c.text()));
  check("外した文があると知らせ、はじめは閉じている", /1か所を外しました/.test(c.text()) && !/必ず痩せる/.test(c.text()));
  await c.tap("外した文と、元の文を見る");
  check("押すと、外した文と元の文が見える", /必ず痩せる。/.test(c.text()) && /来てね。必ず痩せる。/.test(c.text()) && /LINE公式/.test(c.text()));
  await c.tap("閉じる");
  check("閉じられる", !/必ず痩せる/.test(c.text()));
  c.close();
} catch (e) { check("画面が最後まで動く", false, `\n    ${e.message}`); }
done();
