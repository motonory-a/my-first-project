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
    out.push({ id: IDS.focusEnd, at: st.endsAt, title: t(lang, "notifFocusEndTitle"), body: t(lang, "notifFocusEndBody", { n: st.today + 1, min: breakLenMs(r, round) / 60000 }) });
    out.push({ id: IDS.breakEnd, at: st.endsAt + breakLenMs(r, round), title: t(lang, "notifBreakEndTitle"), body: t(lang, "notifBreakEndBody") });
  } else if (st.phase === "break") {
    out.push({ id: IDS.breakEnd, at: st.endsAt, title: t(lang, "notifBreakEndTitle"), body: t(lang, "notifBreakEndBody") });
  }
  return out.filter((p) => p.at > now);
}

// いま鳴らすべきお知らせ:アプリを開いている間に、集中・休憩が終わったとき(events は tick の出来事)。
// Android は省電力で予約が遅れることがあり、画面が先に次へ進むと予約が取り消されて鳴らない。それを防ぐために使う。
// 終わってから RING_WITHIN より後に気づいた分(画面を消していた・閉じていた)は、ここでは鳴らさない。
export const RING_WITHIN = 5000;
export function ringFor(events, r, now, lang) {
  const e = [...events].reverse().find((x) => x.type === "focusDone" || x.type === "breakDone");
  if (!e || now - e.at > RING_WITHIN || now < e.at) return null;
  return e.type === "focusDone"
    ? { id: IDS.focusEnd, at: e.at, title: t(lang, "notifFocusEndTitle"), body: t(lang, "notifFocusEndBody", { n: e.today, min: breakLenMs(r, e.round) / 60000 }) }
    : { id: IDS.breakEnd, at: e.at, title: t(lang, "notifBreakEndTitle"), body: t(lang, "notifBreakEndBody") };
}

// 予約を入れ直す:前の予約(この2つの名前)を必ず取り消してから、新しい分だけ入れる。
// enabled が false、または許可がないときは、取り消しだけ行う。
// ring があるときは、予約どおり鳴ったかを少し待って確かめ、鳴っていなければその場で鳴らす(同じ名前なので二重に並ばない)。
// channelId は Android の入れ物の名前(iPhone では渡さない)。
export async function syncNotifications(api, plan, { enabled, granted, ring = null, channelId, exact = false, wait } = {}) {
  let rung = true;
  if (ring && enabled && granted) {
    if (wait) await wait(1500);
    try { rung = (await api.getPresentedNotificationsAsync()).some((n) => n.request?.identifier === ring.id && n.date >= ring.at - 2000); } catch { rung = false; }
  }
  for (const id of Object.values(IDS)) {
    try { await api.cancelScheduledNotificationAsync(id); } catch {}
  }
  if (!enabled || !granted) return [];
  const content = (p) => ({ title: p.title, body: p.body, sound: "default", data: { kind: p.id } });
  if (!rung) try { await api.scheduleNotificationAsync({ identifier: ring.id, content: content(ring), trigger: channelId ? { channelId } : null }); } catch {}
  const done = [];
  for (const p of plan) {
    if (ring && p.id === ring.id) continue; // いま鳴らした名前は、ここでは使わない
    const trigger = { type: "date", date: new Date(p.at), ...(channelId ? { channelId } : {}) };
    // 許可が照会直後に変わった場合も、同じIDで通常の予約を試す。
    const modes = exact && channelId ? [{ ...trigger, delivery: "alarmClock" }, trigger] : [trigger];
    for (const mode of modes) {
      try {
        await api.scheduleNotificationAsync({ identifier: p.id, content: content(p), trigger: mode });
        done.push(p.id);
        break;
      } catch { /* 次の予約を妨げない */ }
    }
  }
  return done;
}

// 入れ直しを1つずつ順番に行う。待っている間に新しい頼みが来たら、古い頼みは飛ばして一番新しいものだけ行う。
// (同時に走ると、先の「予約する」があとの「取り消す」を追い越し、一時停止中なのに鳴ることがある)
export function latestOnly(run) {
  let next = null, busy = null;
  const loop = async () => { while (next) { const a = next; next = null; try { await run(a); } catch {} } busy = null; };
  return (args) => { next = { ...args, ring: args.ring || next?.ring || null }; return (busy ||= loop()); };
}
