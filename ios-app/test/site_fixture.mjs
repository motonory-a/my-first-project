import vm from "vm";
import fs from "fs";
import * as E from "../src/engine.js";

const html = fs.readFileSync(new URL("../../index.html", import.meta.url), "utf8");
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
const siteSrc = scripts.sort((a, b) => b.length - a.length)[0];

// 画面の部品(document など)は、何をしても何も起きない作り物で置き換える
const mk = () => {
  const f = function () {};
  return new Proxy(f, {
    get: (t, k) => (k === Symbol.toPrimitive ? () => "" : k === "length" ? 0 : k === Symbol.iterator ? function* () {} : mk()),
    apply: () => mk(), construct: () => mk(), set: () => true, has: () => true,
  });
};
const stub = mk();
const mem = {};
const ctx = {
  document: stub, window: stub, history: stub,
  navigator: { userAgent: "node" },
  location: { search: "", hash: "", href: "https://example.invalid/", pathname: "/" },
  localStorage: { getItem: (k) => mem[k] ?? null, setItem: (k, v) => (mem[k] = String(v)), removeItem: (k) => delete mem[k] },
  sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  matchMedia: () => ({ matches: false, addEventListener() {} }),
  setTimeout: () => 0, clearTimeout() {}, requestAnimationFrame: () => 0, gtag() {}, addEventListener() {}, scrollTo() {},
  Image: function () {}, IntersectionObserver: function () { return { observe() {} }; },
  URLSearchParams, console: { log() {}, warn() {}, error() {} }, Math, Date, JSON, Intl,
  fetch: () => new Promise(() => {}), performance: { now: () => 0 }, screen: { width: 400 }, innerWidth: 400, innerHeight: 800,
};
ctx.self = ctx;
vm.createContext(ctx);
const names = Object.keys(E);
vm.runInContext(siteSrc + `
;globalThis.__site={${names.join(",")},propose(birth,gender,avoidStones){
  Object.assign(S,BLANK(),{birth,gender,avoidStones});
  return makeDesigns().designs.map(x=>x.d);
}};`, ctx, { timeout: 20000 });
export const site = ctx.__site;
