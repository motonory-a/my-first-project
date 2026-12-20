// お知らせの予約(スマホの中だけで予約する。サーバーからは送らない)。
// 予約の中身を決める計算と、予約・取り消しの手順をここに置く。expo-notifications は外から渡す(テストでは偽物を渡す)。
import { breakLenMs } from "./timer.js";
import { t } from "./i18n.js";

// 予約に使う名前(同じ名前で予約し直すと上書きになる。取り消しもこの名前で行う)
export const IDS = Object.freeze({ focusEnd: "timer369-focus-end", breakEnd: "timer369-break-end" });

// いまの状態から、これから鳴らすお知らせの一覧を作る(過去の時刻は入れない)
export function planNotifications(st, r, now, lang) {
  if (st.status !== "running") return [];
  const out = [];
  if (st.phase === "focus") {
    const round = st.round + 1;
    out.push({ id: IDS.focusEnd, at: st.endsAt, title: t(lang, "notifFocusEndTitle"), body: t(lang, "notifFocusEndBody", { n: round, min: breakLenMs(r, round) / 60000 }) });
    out.push({ id: IDS.breakEnd, at: st.endsAt + breakLenMs(r, round), title: t(lang, "notifBreakEndTitle"), body: t(lang, "notifBreakEndBody") });
  } else if (st.phase === "break") {
    out.push({ id: IDS.breakEnd, at: st.endsAt, title: t(lang, "notifBreakEndTitle"), body: t(lang, "notifBreakEndBody") });
  }
  return out.filter((p) => p.at > now);
}

// 予約を入れ直す:前の予約(この2つの名前)を必ず取り消してから、新しい分だけ入れる。
// enabled が false、または許可がないときは、取り消しだけ行う。
export async function syncNotifications(api, plan, { enabled, granted }) {
  for (const id of Object.values(IDS)) {
    try { await api.cancelScheduledNotificationAsync(id); } catch {}
  }
  if (!enabled || !granted) return [];
  const done = [];
  for (const p of plan) {
    await api.scheduleNotificationAsync({
      identifier: p.id,
      content: { title: p.title, body: p.body, sound: "default", data: { kind: p.id } },
      trigger: { type: "date", date: new Date(p.at) },
    });
    done.push(p.id);
  }
  return done;
}
