// 画面(App.js)を、ブラウザの代わり(jsdom)の中で本当に動かす道具。通信はにせ物で、外へは何も送らない。
import path from "path";
import { build } from "esbuild";
import { JSDOM } from "jsdom";
import { APP } from "./_root.mjs";

const STUBS = {
  "expo-clipboard": "export const setStringAsync = async (t) => { window.__out.push(t); };",
  "expo-secure-store": "const m = new Map(); export const getItemAsync = async (k) => m.get(k) ?? null; export const setItemAsync = async (k, v) => { m.set(k, v); }; export const deleteItemAsync = async (k) => { m.delete(k); };",
  "@react-native-async-storage/async-storage": "const m = new Map(); export default { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => { m.set(k, v); } };",
  // 会員の購入。window.__shop を真にすると売り場が開き、買おうとした物は __bought にたまる
  "purchases": 'export const usePurchases = () => { const on = !!window.__shop; return { can: on, ready: on, has: () => on, price: () => "980円", pro: false, busy: false, msg: "", buy: async (k) => { window.__bought.push(k); return true; }, restore: async () => false, reload() {} }; };',
  "expo-status-bar": "export const StatusBar = () => null;",
};
const plugin = { name: "screen", setup(b) {
  b.onResolve({ filter: /^react-native$/ }, () => ({ path: path.join(APP, "node_modules/react-native-web/dist/index.js") }));
  b.onResolve({ filter: /src[\\/]purchases\.js$/ }, () => ({ path: "purchases", namespace: "stub" }));
  b.onResolve({ filter: /.*/ }, (a) => (a.path in STUBS ? { path: a.path, namespace: "stub" } : a.path === "react-native-purchases" ? { path: a.path, external: true } : undefined));
  b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => ({ contents: STUBS[a.path], resolveDir: APP }));
  b.onLoad({ filter: /[\\/]src[\\/]config\.js$/ }, async (a) => ({ contents: (await import("fs")).readFileSync(a.path, "utf8").replace(/export const API_URL = "[^"]*"/, 'export const API_URL = "https://api.example.test"').replace(/TAP_LOCK_MS = \d+/, "TAP_LOCK_MS = window.__lock") }));
} };
const out = await build({
  stdin: { contents: 'import React from "react"; import { createRoot } from "react-dom/client"; import App from "./App.js"; createRoot(document.getElementById("root")).render(React.createElement(App));', resolveDir: APP, loader: "js" },
  bundle: true, write: false, format: "iife", platform: "browser", jsx: "automatic", loader: { ".js": "jsx" }, define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" },
  resolveExtensions: [".web.js", ".js", ".json", ".ts", ".tsx"], preserveSymlinks: true, plugins: [plugin], logLevel: "silent",
});

export const GOOD = { ok: true, result: { instagram: { text: "焼けました。", hashtags: ["#a"] }, pop: { headline: "タルト", body: "" }, line: { text: "来てね。" }, shop: { title: "タルト", body: "冷蔵。" } }, status: { paid: false, left: 2 } };
export async function open(answer = GOOD, { shop = false, lock = 0 } = {}) {
  const sent = []; const server = { answer, status: { paid: false, left: 3 } }; // 途中で書きかえると、サーバーの返事が変わる
  const dom = new JSDOM('<!DOCTYPE html><div id="root"></div>', { runScripts: "outside-only", pretendToBeVisual: true, url: "http://localhost/" });
  const w = dom.window;
  w.fetch = async (u, o) => { if (!server.status && !String(u).endsWith("/generate")) throw new Error("offline"); if (String(u).endsWith("/generate")) sent.push(JSON.parse(o.body)); return { ok: true, json: async () => (String(u).endsWith("/generate") ? server.answer : server.status) }; };
  Object.assign(w, { AbortController, TextEncoder, __out: [], __bought: [], __shop: shop, __lock: lock });
  w.navigator.share = async (d) => { w.__out.push(d.text); }; // コピー・共有で外へ出た文は、どちらも __out にたまる
  w.eval(out.outputFiles[0].text);
  const tick = () => new Promise((r) => setTimeout(r, 15));
  const find = (t) => [...w.document.querySelectorAll("[role=button]")].find((e) => e.textContent === t);
  const until = async (f) => { for (let i = 0; i < 100 && !f(); i++) await tick(); return f(); };
  const tap = async (t) => { const e = await until(() => find(t)); if (!e) throw new Error(`ボタンが無い:${t}`); e.click(); await tick(); };
  const put = async (e, v) => { Object.getOwnPropertyDescriptor(e.tagName === "INPUT" ? w.HTMLInputElement.prototype : w.HTMLTextAreaElement.prototype, "value").set.call(e, v); e.dispatchEvent(new w.Event("input", { bubbles: true })); await tick(); };
  const type = (n, v) => put(w.document.querySelectorAll("input,textarea")[n], v);
  const ph = (t) => [...w.document.querySelectorAll("input,textarea")].find((e) => e.placeholder === t);
  const all = (t) => [...w.document.querySelectorAll("[role=button]")].filter((e) => e.textContent === t);
  const area = () => w.document.querySelectorAll("textarea");
  const more = { all, area,
    // n 番目の種類(0=Instagram 1=POP 2=LINE 3=ネットショップ)を書きかえられるようにする。開いている欄は、先に閉じる
    edit: async (n) => { if (find("書きかえを終える")) await tap("書きかえを終える"); all("文を書きかえる")[n].click(); await tick(); },
    unselectable: (t) => { const e = [...w.document.querySelectorAll("div,span")].filter((x) => x.textContent === t).at(-1); return !!e && w.getComputedStyle(e).userSelect === "none"; }, typeIn: (t, v) => put(ph(t), v), value: (t) => ph(t)?.value, typeAt: (n, v) => put(area()[n], v),
    tapAt: async (t, n) => { all(t)[n].click(); await tick(); },
    tapText: async (t) => { const e = [...w.document.querySelectorAll("[role=button]")].find((x) => x.textContent.startsWith(t)); e.click(); await tick(); } };
  await tap("同意してはじめる"); await until(() => find("文をつくる"));
  return { server, bought: w.__bought, disabled: (t) => find(t)?.getAttribute("aria-disabled") === "true", sent, tap, type, find, until, out: w.__out, tick, ...more, text: () => w.document.body.textContent, close: () => w.close() };
}
