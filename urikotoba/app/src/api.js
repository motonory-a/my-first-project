// 中継サーバーとのやりとり。入力(商品の情報)を送るのは generate だけ。同意が無いときは送らない。
// 送るのは、入力欄の5つ・業種・トーン・端末の印・依頼の番号だけ(それ以外は送らない)。
// 依頼の番号:返事が届かず送り直したとき、サーバーが同じ依頼だと分かるための、でたらめな文字。
import { API_URL } from "./config.js";
import { INPUT_LIMITS, REPORT_REASONS, REPORT_MAX } from "./texts.js";

// 返事を待つ長さ。サーバーがAIを待つ長さ(30秒)より長くする
export const WAIT_MS = 45000;
const withTimeout = async (ms, run) => {
  const ctl = new AbortController(); let late = false;
  const timer = setTimeout(() => { late = true; ctl.abort(); }, ms);
  try { return await run(ctl.signal); } catch (e) { throw late ? Object.assign(new Error("timeout"), { late }) : e; } finally { clearTimeout(timer); }
};

export function pickInput(form) {
  const out = {};
  for (const k of Object.keys(INPUT_LIMITS)) { const v = String(form?.[k] ?? "").trim(); if (v) out[k] = v.slice(0, INPUT_LIMITS[k]); }
  if (form?.category) out.category = String(form.category);
  return out;
}

export async function generate({ consent, deviceId, requestId, tone, form, timeoutMs = WAIT_MS }) {
  if (!consent) return { ok: false, error: "no_consent" };
  const input = pickInput(form);
  if (!input.name) return { ok: false, error: "no_name" };
  if (!API_URL) return { ok: false, error: "not_ready" };
  try {
    return await withTimeout(timeoutMs, async (signal) => {
      const r = await fetch(`${API_URL}/generate`, {
        method: "POST", headers: { "content-type": "application/json" }, signal,
        body: JSON.stringify({ deviceId, requestId, tone, input }),
      });
      const d = await r.json();
      if (r.ok && d.ok) return d;
      return { ok: false, error: d.error || "server_error", status: d.status };
    });
  } catch (e) { return { ok: false, error: e?.late ? "timeout" : "offline" }; }
}

// AIの文の報告。画面で中身を見せ、本人が「送る」を押した時だけ呼ぶ。入力欄の中身は送らない
export async function sendReport({ deviceId, kind, reason, text, timeoutMs = 15000 }) {
  if (!Object.hasOwn(REPORT_REASONS, String(reason))) return { ok: false, error: "bad_input" };
  if (!API_URL) return { ok: false, error: "not_ready" };
  try {
    return await withTimeout(timeoutMs, async (signal) => {
      const r = await fetch(`${API_URL}/report`, { method: "POST", headers: { "content-type": "application/json" }, signal, body: JSON.stringify({ deviceId, kind, reason, text: String(text).slice(0, REPORT_MAX) }) });
      const d = await r.json();
      return r.ok && d.ok ? { ok: true } : { ok: false, error: d.error || "server_error" };
    });
  } catch { return { ok: false, error: "offline" }; }
}

export async function fetchStatus(deviceId, timeoutMs = 8000) {
  if (!API_URL || !deviceId) return null;
  try { return await withTimeout(timeoutMs, async (signal) => { const r = await fetch(`${API_URL}/status?deviceId=${encodeURIComponent(deviceId)}`, { signal }); return r.ok ? await r.json() : null; }); } catch { return null; }
}
