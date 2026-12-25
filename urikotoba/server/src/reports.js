// AIの文の報告の保存場所(Durable Object「Reports」)。回数の記録係(Limiter)とは別にして、記録係には数字しか入れない決まりを守る。
// ・残すのは、日時・種類・理由・報告された文だけ。端末の番号とIPは残さない(1日の件数を数える間だけ、短い符号にして使う)
// ・30日たった報告は、予約(alarm)で自動的に消す。中身はログに出さない
export const REPORT_REASONS = ["wrong", "overclaim", "offensive", "personal", "other"];
export const REPORT_MAX = 2000; // 報告する文の長さの上限
export const REPORT_DAYS = 30;
const PER_DEVICE = 10, PER_PLACE = 30, PER_MIN = 5, PAGE = 200, DAY = 86400000;
const json = (b, status = 200) => new Response(JSON.stringify(b), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

export function validateReport(b, kinds) {
  if (!b || typeof b !== "object" || Array.isArray(b)) return "bad_report";
  if (Object.keys(b).some((k) => !["deviceId", "kind", "reason", "text"].includes(k))) return "bad_report";
  if (!kinds.includes(b.kind) || !REPORT_REASONS.includes(b.reason)) return "bad_report";
  if (typeof b.text !== "string" || !b.text.trim() || b.text.length > REPORT_MAX) return "bad_report";
  return "";
}

export class Reports {
  constructor(state) { this.storage = state.storage; this.hits = new Map(); this.minute = -1; }

  async fetch(request) {
    try {
      const op = new URL(request.url).pathname.slice(1), p = await request.json();
      if (op === "add") return json(await this.add(p, Date.now()));
      if (op === "list") return json(await this.list(p, Date.now()));
      return json({ error: "not_found" }, 404);
    } catch { return json({ error: "server_error" }, 500); }
  }

  // 新しい順に200件ずつ。続きがあれば more:true と、次に渡す next を返す。消す予約が遅れていても、30日より古い物は出さない
  async list({ before }, now) {
    const got = [...(await this.storage.list({ prefix: "r:", reverse: true, limit: PAGE + 1, ...(before ? { end: before } : {}) }))]
      .filter(([k]) => k >= `r:${new Date(now - REPORT_DAYS * DAY).toISOString()}`);
    const page = got.slice(0, PAGE), more = got.length > PAGE;
    return { reports: page.map(([, v]) => JSON.parse(v)), more, ...(more ? { next: page[PAGE - 1][0] } : {}) };
  }

  async add({ device, who, kind, reason, text, max }, now) {
    const m = Math.floor(now / 60000);
    if (m !== this.minute) { this.hits.clear(); this.minute = m; }
    if ((this.hits.get(who) || 0) >= PER_MIN) return { error: "too_fast" };
    this.hits.set(who, (this.hits.get(who) || 0) + 1);
    const day = new Date(now).toISOString().slice(0, 10), mine = `n:${day}:${device}`, place = `n:${day}:w:${who}`, all = `n:${day}:all`;
    await this.dropOldCounts(day);
    const n = Number((await this.storage.get(mine)) || 0), total = Number((await this.storage.get(all)) || 0);
    if (n >= PER_DEVICE) return { error: "report_limit" };
    const near = Number((await this.storage.get(place)) || 0);
    if (near >= PER_PLACE) return { error: "report_limit" };
    if (total >= max) return { error: "report_full" };
    const at = new Date(now).toISOString();
    await this.storage.put(mine, String(n + 1));
    await this.storage.put(place, String(near + 1));
    await this.storage.put(all, String(total + 1));
    await this.storage.put(`r:${at}:${crypto.randomUUID()}`, JSON.stringify({ at, kind, reason, text }));
    if ((await this.storage.getAlarm()) === null) await this.storage.setAlarm(now + REPORT_DAYS * DAY);
    return { ok: true };
  }

  async drop(prefix, end) {
    for (;;) {
      const old = [...(await this.storage.list({ prefix, end, limit: 128 })).keys()];
      if (old.length) await this.storage.delete(old);
      if (old.length < 128) return;
    }
  }
  dropOldCounts(day) { return this.drop("n:", `n:${day}`); }

  // 30日たった報告を消し、残りがあれば次に消す時刻を予約する
  async alarm() {
    const now = Date.now();
    await this.drop("r:", `r:${new Date(now - REPORT_DAYS * DAY).toISOString()}`);
    await this.dropOldCounts(new Date(now).toISOString().slice(0, 10));
    const next = [...(await this.storage.list({ prefix: "r:", limit: 1 })).values()][0];
    if (next) await this.storage.setAlarm(Math.max(now + 60000, Date.parse(JSON.parse(next).at) + REPORT_DAYS * DAY + 1000));
  }
}
