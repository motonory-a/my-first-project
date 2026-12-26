// 画面(App.js)を、スマホなしで本当に動かして確かめるための道具。テスト(check_app_*.mjs)から使う。
// ・スマホの部品(保存・お知らせ・画面の表と裏・戻るボタン)は、下の偽物に差し替える
// ・時計は手で進める。run = 画面を開いたまま時間がたつ / sleep = JavaScript が止まったまま時間だけたつ(画面を消した・裏に回った)
import fs from "fs";
import os from "os";
import path from "path";
import { pathToFileURL } from "url";
import { build } from "esbuild";

const ROOT = new URL("../", import.meta.url).pathname;
const STUBS = {
  "react-native": `
    import React from "react";
    const S = globalThis.__stub, h = React.createElement;
    const el = (n) => (p) => h(n, p, p.children);
    export const View = el("View"), Text = el("Text"), ScrollView = el("ScrollView");
    export const Pressable = (p) => h("Pressable", { ...p, style: typeof p.style === "function" ? p.style({ pressed: false }) : p.style }, p.children);
    export const StyleSheet = { create: (x) => x, hairlineWidth: 0.5, flatten: (x) => Object.assign({}, ...[x].flat(9).filter(Boolean)) };
    export const Platform = { get OS() { return S.os; }, select: (o) => o[S.os] ?? o.default };
    export const AppState = { get currentState() { return S.appState; }, addEventListener: (_, f) => { S.appListeners.add(f); return { remove: () => S.appListeners.delete(f) }; } };
    export const BackHandler = { addEventListener: (_, f) => { S.back.push(f); return { remove: () => { S.back = S.back.filter((x) => x !== f); } }; } };
    export const Alert = { alert: (title, body, buttons) => S.alerts.push({ title, body, buttons }) };
    export const Linking = { openURL: async (u) => { S.opened.push(u); if (S.openFails) throw new Error("no app"); }, openSettings: async () => { S.opened.push("settings:"); } };
    export const Share = { share: async (x) => { S.shared.push(x); } };
    export const useColorScheme = () => "dark";
    export const useWindowDimensions = () => ({ width: S.width, height: S.height, fontScale: S.fontScale, scale: 2 });`,
  "react-native-safe-area-context": `import React from "react"; export const SafeAreaProvider = (p) => p.children; export const SafeAreaView = (p) => React.createElement("SafeAreaView", p, p.children); export const useSafeAreaInsets = () => ({ top: 24, bottom: 48, left: 0, right: 0 });`,
  "expo-status-bar": `export const StatusBar = () => null;`,
  "@react-native-async-storage/async-storage": `export default globalThis.__stub.storage;`,
  "expo-notifications": `
    const S = globalThis.__stub, N = S.notif;
    export const AndroidImportance = { DEFAULT: 5, HIGH: 6 };
    export const setNotificationHandler = () => {};
    export const { getExactAlarmPermissionsAsync, requestExactAlarmPermissionsAsync, getPermissionsAsync, requestPermissionsAsync, setNotificationChannelAsync, scheduleNotificationAsync, cancelScheduledNotificationAsync, getPresentedNotificationsAsync } = N;`,
  "react-native-purchases": `throw new Error("鍵が空なのに、購入の部品を読み込んだ");`,
  "expo-file-system": `export const { File, Paths } = globalThis.__stub.fs;`,
  "expo-sharing": `export const { isAvailableAsync, shareAsync } = globalThis.__stub.sharing;`,
};

// 画面を動かす部品(react-test-renderer)の「古い部品です」という注意だけ消す。ほかの注意は出す
const cerr = console.error; console.error = (...a) => { if (!String(a[0]).includes("react-test-renderer is deprecated")) cerr(...a); };
const real = { setImmediate: globalThis.setImmediate, Date: globalThis.Date };
const settle = async () => { for (let i = 0; i < 12; i++) await new Promise((r) => real.setImmediate(r)); };
let mod = null;
async function load() {
  if (mod) return mod;
  const r = await build({
    stdin: { contents: `export { default as App } from "./App.js"; export { default as TR, act } from "react-test-renderer"; export { default as React } from "react";`, resolveDir: ROOT, loader: "js" },
    bundle: true, write: false, format: "esm", platform: "node", jsx: "automatic", loader: { ".js": "jsx" }, define: { "process.env.NODE_ENV": '"development"' }, logLevel: "silent",
    banner: { js: `import { createRequire } from "module"; const require = createRequire(import.meta.url);` },
    plugins: [{ name: "stubs", setup(b) {
      b.onResolve({ filter: /.*/ }, (a) => (a.path in STUBS ? { path: a.path, namespace: "stub" } : undefined));
      b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => ({ contents: STUBS[a.path], loader: "js", resolveDir: ROOT }));
    } }],
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "timer369-app-"));
  const f = path.join(dir, "app.mjs");
  fs.writeFileSync(f, r.outputFiles[0].text);
  mod = await import(pathToFileURL(f).href);
  fs.rmSync(dir, { recursive: true, force: true });
  return mod;
}

export const T0 = Date.UTC(2027, 0, 14, 12, 0, 0);
const clock = { wall: T0, mono: 1000, timers: new Map(), id: 1 };
const S = globalThis.__stub = { os: "android", width: 360, height: 640, fontScale: 1 };

// スマホのことばは日本語
const ro = Intl.DateTimeFormat.prototype.resolvedOptions; Intl.DateTimeFormat.prototype.resolvedOptions = function () { return { ...ro.call(this), locale: "ja-JP" }; };

// ---- 偽物の時計 ----
// 日付の計算をした回数(S.dates)も数える。記録を数え直すと、記録の数だけ増える
globalThis.Date = class extends real.Date { constructor(...a) { super(...a); S.dates++; } };
S.dates = 0;
Date.now = () => clock.wall;
performance.now = () => clock.mono;
globalThis.setInterval = (fn, ms) => { const id = clock.id++; clock.timers.set(id, { fn, ms, at: clock.mono + ms, every: true }); return id; };
globalThis.setTimeout = (fn, ms = 0) => { const id = clock.id++; clock.timers.set(id, { fn, ms, at: clock.mono + ms }); return id; };
globalThis.clearInterval = globalThis.clearTimeout = (id) => clock.timers.delete(id);
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// ---- 偽物の保存場所(disk は、アプリを閉じても残る)----
S.disk = new Map();
S.fail = { get: 0, set: 0 }; // key を入れると、その鍵だけ失敗する。remove は消すときの失敗
S.bytes = 0;
S.storage = {
  getItem: async (k) => { await S.gate; if (S.fail.get > 0) { S.fail.get--; throw new Error("read"); } return S.disk.has(k) ? S.disk.get(k) : null; },
  setItem: async (k, v) => { if (S.fail.set > 0 && (!S.fail.key || S.fail.key === k)) { S.fail.set--; throw new Error("full"); } S.disk.set(k, v); S.writes.push(k); S.bytes += Buffer.byteLength(v); },
  removeItem: async (k) => { if (S.fail.remove > 0) { S.fail.remove--; throw new Error("remove"); } S.disk.delete(k); },
  multiRemove: async (ks) => { ks.forEach((k) => S.disk.delete(k)); },
};
// ---- 偽物のお知らせ(queue は、アプリを閉じても残る)。delay = Android の省電力で遅れるミリ秒 ----
const N = S.notif = {
  queue: new Map(), presented: [], rang: [], log: [], granted: true, canAskAgain: true, answer: true, delay: 0,
  getExactAlarmPermissionsAsync: async () => ({ granted: N.exact }),
  requestExactAlarmPermissionsAsync: async () => { N.log.push("exact"); N.exact = N.exactAnswer; return { granted: N.exact }; },
  getPermissionsAsync: async () => { const g = N.permGate; N.permGate = null; await g; return N.perm(); },
  perm: () => ({ granted: N.granted, canAskAgain: N.canAskAgain }),
  requestPermissionsAsync: async () => { N.log.push("ask"); await N.askGate; N.granted = N.answer; return { granted: N.granted }; },
  setNotificationChannelAsync: async (id, c) => { N.log.push("channel:" + id); N.channel = { id, ...c }; return c; },
  cancelScheduledNotificationAsync: async (id) => { await null; N.queue.delete(id); },
  scheduleNotificationAsync: async ({ identifier: id, content, trigger }) => {
    await null; await null;
    if (trigger?.type === "date") N.queue.set(id, { at: trigger.date.getTime(), delivery: trigger.delivery, content, channelId: trigger.channelId });
    else ring(id, content, trigger?.channelId, "now");
    return id;
  },
  getPresentedNotificationsAsync: async () => N.presented.map((p) => ({ date: p.at, request: { identifier: p.id } })),
};
const ring = (id, content, channelId, how) => { const x = { id, content, channelId, how, at: clock.wall }; N.presented = N.presented.filter((p) => p.id !== id).concat(x); N.rang.push(x); };
const deliver = () => { for (const [id, q] of [...N.queue]) if (q.at + N.delay <= clock.wall) { N.queue.delete(id); ring(id, q.content, q.channelId, "alarm"); } };
// ---- 偽物のファイルと共有 ----
S.files = new Set(); const body = new Map();
S.fs = { Paths: { cache: "file:///cache" }, File: class { constructor(...p) { this.uri = p.join("/"); } get exists() { return S.files.has(this.uri); } create() { S.files.add(this.uri); } async write(t) { await null; S.files.add(this.uri); body.set(this.uri, t); } delete() { S.files.delete(this.uri); } } };
S.sharing = { isAvailableAsync: async () => true, shareAsync: async (uri, o) => { if (S.sendFails) throw new Error("share"); S.sent.push({ uri, ...o, text: body.get(uri) }); } };

const flat = (n) => (n == null || typeof n === "boolean" ? "" : typeof n === "string" ? n : Array.isArray(n) ? n.map(flat).join("") : flat(n.children));

// 起動する。saved を渡すと保存を入れ替え、fresh で全部まっさらにする
export async function boot({ saved, fresh = false, wait = true, os: osName = "android", granted } = {}) {
  const { App, TR, act, React } = await load();
  if (fresh) { S.disk.clear(); N.queue.clear(); N.exact = N.exactAnswer = true; N.presented = []; N.rang = []; N.log = []; N.granted = true; N.canAskAgain = true; N.answer = true; N.delay = 0; N.askGate = N.permGate = null; clock.wall = T0; S.fail = { get: 0, set: 0 }; S.fontScale = 1; S.width = 360; S.openFails = false; S.gate = null; S.sendFails = false; S.files.clear(); }
  S.os = osName;
  if (granted !== undefined) N.granted = granted;
  if (saved !== undefined) S.disk.set("timer369:v1", typeof saved === "string" ? saved : JSON.stringify({ sessions: [], ...saved }));
  clock.timers.clear(); S.appListeners = new Set(); S.back = []; S.alerts = []; S.opened = []; S.shared = []; S.sent = []; S.writes = []; S.appState = "active"; clock.mono = 1000;
  let root;
  await act(async () => { root = TR.create(React.createElement(App)); if (wait) await settle(); });
  const h = {
    S, N, clock, root,
    do: async (f) => { await act(async () => { await f(); await settle(); }); },
    text: () => flat(root.toJSON()),
    saved: (k = "timer369:v1") => JSON.parse(S.disk.get(k) ?? "null"),
    // 画面を開いたまま ms たつ(1秒ずつ進め、時間の来た処理を動かす)
    run: async (ms) => { for (let left = ms; left > 0;) { const d = Math.min(1000, left); left -= d; clock.wall += d; clock.mono += d; await h.do(() => { deliver(); fire(); }); } },
    // JavaScript が止まったまま ms たつ(経過時間 mono も止まる端末がある)
    sleep: async (ms) => { clock.wall += ms; deliver(); },
    state: async (st) => { S.appState = st; await h.do(() => { for (const f of [...S.appListeners]) f(st); }); },
    fireLate: async () => { for (const t of clock.timers.values()) t.at = Math.min(t.at, clock.mono); await h.do(fire); },
    all: (t) => root.root.findAll((n) => n.type === "Pressable" && (n.props.accessibilityLabel === t || textOf(n) === t), { deep: true }),
    press: async (t) => { const b = h.all(t)[0]; if (!b) throw new Error(`「${t}」が画面にない:` + h.text()); if (b.props.disabled) throw new Error(`「${t}」は押せない`); await h.do(() => { b.props.onPress(); }); },
    back: async () => { let used = false; await h.do(() => { for (const f of [...S.back].reverse()) if (f()) { used = true; break; } }); return used; },
    close: async () => {
      await act(async () => root.unmount());
      // 待っている途中の処理(お知らせの入れ直しなど)は終わらせてから閉じる。残すと次の起動が待たされ続ける
      for (let i = 0; i < 3; i++) { for (const [id, t] of [...clock.timers]) if (!t.every) { clock.timers.delete(id); t.fn(); } await settle(); }
      clock.timers.clear();
    },
  };
  return h;
}
export const textOf = (n) => n.children.map((c) => (typeof c === "string" ? c : textOf(c))).join("");
function fire() { for (const [id, t] of [...clock.timers]) if (clock.timers.has(id) && t.at <= clock.mono) { if (t.every) t.at = clock.mono + t.ms; else clock.timers.delete(id); t.fn(); } }

export const MIN = 60000;
export const SETTINGS = { lang: "ja", mode: "dark", themeId: "night", notif: true, askedNotif: true, proCache: false };
export function reporter() {
  let ok = true;
  return { check: (n, c, extra = "") => { console.log((c ? "OK  " : "NG  ") + n + (c ? "" : extra)); ok &&= !!c; }, done: () => { console.log(ok ? "\nすべて合格" : "\n不合格あり"); process.exit(ok ? 0 : 1); } };
}
