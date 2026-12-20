// 中継サーバーとのやりとり。入力(商品の情報)を送るのは generate だけ。同意が無いときは送らない。
// 送るのは、入力欄の5つ・業種・トーン・端末の印だけ(それ以外は送らない)。
import { API_URL } from "./config.js";
import { INPUT_LIMITS } from "./texts.js";

export function pickInput(form) {
  const out = {};
  for (const k of Object.keys(INPUT_LIMITS)) { const v = String(form?.[k] ?? "").trim(); if (v) out[k] = v.slice(0, INPUT_LIMITS[k]); }
  if (form?.category) out.category = String(form.category);
  return out;
}

export async function generate({ consent, deviceId, tone, form }) {
  if (!consent) return { ok: false, error: "no_consent" };
  const input = pickInput(form);
  if (!input.name) return { ok: false, error: "no_name" };
  if (!API_URL) return { ok: false, error: "not_ready" };
  try {
    const r = await fetch(`${API_URL}/generate`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ deviceId, tone, input }),
    });
    const d = await r.json().catch(() => ({}));
    if (r.ok && d.ok) return d;
    return { ok: false, error: d.error || "server_error", status: d.status };
  } catch { return { ok: false, error: "offline" }; }
}

export async function fetchStatus(deviceId) {
  if (!API_URL || !deviceId) return null;
  try { const r = await fetch(`${API_URL}/status?deviceId=${encodeURIComponent(deviceId)}`); return r.ok ? await r.json() : null; } catch { return null; }
}
