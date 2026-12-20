// 今日のひとこと・ラッキーデーなど、日付で変わるものの計算(スマホの中だけで計算する)。
// 系統・ラッキーデーの計算そのものはサイトから写した engine.js を使う。
import { SOULS, soulIndexOf, fortune, luckyDays, dayIndex, STONES } from "./engine.js";
import { GROUP_LEAD, DAILY_HINTS, LUCKY_TODAY, LUCKY_EVE } from "./texts.js";

const pad = (v) => String(v).padStart(2, "0");

// 入力された年・月・日が、本当にある日付かどうか(サイトの入力欄と同じく 1900年〜今日まで)
export function validBirth(y, m, d, today = new Date()) {
  y = Number(y); m = Number(m); d = Number(d);
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return null;
  if (y < 1900 || m < 1 || m > 12 || d < 1) return null;
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  if (d > last) return null;
  const b = `${y}-${pad(m)}-${pad(d)}`;
  const t = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
  if (b > t) return null;
  return b;
}

// 生年月日(YYYY-MM-DD)→ 系統。サイトの soulOf と同じ
export const soulOfBirth = (birth) => SOULS[soulIndexOf(birth)];

// 端末の今日(サイトと同じく、端末の時計の日付を使う)
export const ymd = (dt) => [dt.getFullYear(), dt.getMonth() + 1, dt.getDate()];

// 今日のひとこと。系統と日付から決まる(同じ日なら何度開いても同じ文。翌日は別の文になるよう順番に進める)
export function dailyMessage(birth, date = new Date()) {
  const soul = soulOfBirth(birth);
  const si = soulIndexOf(birth);
  const [y, m, d] = ymd(date);
  const di = dayIndex(y, m, d);
  const N = DAILY_HINTS.length;
  const hint = DAILY_HINTS[(((di + si * 7) % N) + N) % N];
  const leads = GROUP_LEAD[soul.g] || ["{name}のあなたへ。"];
  const lead = leads[((di % leads.length) + leads.length) % leads.length].replace("{name}", soul.name);
  return { lead, hint, text: lead + hint };
}

// その月のラッキーデー(サイトの luckyDays と同じ)
export function luckyDaysOf(birth, date = new Date()) {
  const F = fortune(birth, date);
  F.birth = birth;
  return luckyDays(F, date);
}
export function isLuckyDay(birth, date = new Date()) {
  return luckyDaysOf(birth, date).days.includes(date.getDate());
}

// 今日の石:ラッキーデーは守護石、それ以外は守護石と同じ属性の石を日替わりで
const STONE_KEYS = Object.keys(STONES);
export function todayStone(birth, date = new Date()) {
  const soul = soulOfBirth(birth);
  if (isLuckyDay(birth, date)) return { key: soul.stone, ...STONES[soul.stone] };
  const [y, m, d] = ymd(date);
  const k = STONE_KEYS[((dayIndex(y, m, d) + soulIndexOf(birth)) % STONE_KEYS.length + STONE_KEYS.length) % STONE_KEYS.length];
  return { key: k, ...STONES[k] };
}

export function todayCard(birth, date = new Date()) {
  const lucky = isLuckyDay(birth, date);
  return { ...dailyMessage(birth, date), lucky, luckyText: lucky ? LUCKY_TODAY : "", stone: todayStone(birth, date) };
}

// これから先 days 日ぶんのお知らせの予定(朝のひとこと・ラッキーデー前日)を作る。実際の予約は notify.js
// iOS は予約できるお知らせが64件までなので、合計がそれを超えないようにする
export function planNotifications(birth, { from = new Date(), days = 30, hour = 7, minute = 30, morning = true, luckyEve = false, eveHour = 20 } = {}) {
  const soul = soulOfBirth(birth);
  const out = [];
  for (let i = 0; i < days; i++) {
    const day = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i);
    if (morning) {
      const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute, 0);
      if (at > from) out.push({ kind: "morning", at, title: "今日のひとこと", body: dailyMessage(birth, day).text });
    }
    if (luckyEve) {
      const next = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1);
      if (isLuckyDay(birth, next)) {
        const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), eveHour, 0, 0);
        if (at > from) out.push({ kind: "luckyEve", at, title: "明日はラッキーデー", body: LUCKY_EVE(soul.name) });
      }
    }
  }
  return out.slice(0, 60);
}
