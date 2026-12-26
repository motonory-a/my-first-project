// Native calls are injected so no permission or delivery is needed in tests.
import { planNotifications } from "./daily.js";

export function scheduler(api, os, now = () => new Date()) {
  const channelId = "daily";
  async function channel() {
    if (os === "android") await api.setNotificationChannelAsync(channelId, {
      name: "今日のひとこと・ラッキーデー", importance: api.AndroidImportance.DEFAULT,
      sound: null, enableVibrate: false,
    });
  }
  async function askPermission() {
    if (os === "web") return false;
    await channel();
    const current = await api.getPermissionsAsync();
    if (current.granted || !current.canAskAgain) return !!current.granted;
    const result = await api.requestPermissionsAsync({
      ios: { allowAlert: true, allowSound: true, allowBadge: false }
    });
    return !!result.granted;
  }

  // A preference change or a reset must run after outstanding native writes.
  let tail = Promise.resolve();
  function reschedule(birth, prefs) {
    if (os === "web") return Promise.resolve(0);
    const task = tail.then(async () => {
      await api.cancelAllScheduledNotificationsAsync();
      if (!birth || (!prefs.morning && !prefs.luckyEve)) return 0;
      await channel();
      if (!(await api.getPermissionsAsync()).granted) return 0;
      const from = now();
      // Keep the next 30 mornings, including tomorrow after today's time.
      const days = from.getHours()*60+from.getMinutes() >= prefs.hour*60+prefs.minute ? 31 : 30;
      const plan = planNotifications(birth, { ...prefs, from, days });
      for (const p of plan) {
        await api.scheduleNotificationAsync({
          identifier: p.kind + "-" + p.at.getTime(),
          content: { title: p.title, body: p.body, data: { kind: p.kind } },
          trigger: { type: api.SchedulableTriggerInputTypes.DATE, date: p.at,
            ...(os === "android" ? { channelId } : {}) },
        });
      }
      return plan.length;
    });
    tail = task.catch(() => {});
    return task;
  }
  return { askPermission, reschedule, cancelAll: () => reschedule(null) };
}

// Absolute DATE triggers must be rebuilt when the local date or clock zone changes.
export function watchClock(appState, rebuild, now = () => new Date()) {
  function stamp() {
    const d = now();
    return [d.getFullYear(), d.getMonth(), d.getDate(), d.getTimezoneOffset(),
      Intl.DateTimeFormat().resolvedOptions().timeZone].join("/");
  }
  let last = stamp();
  function check(status) {
    if (status !== "active") return;
    const next = stamp();
    if (next !== last) {
      last = next;
      return rebuild();
    }
  }
  const sub = appState.addEventListener("change", check);
  const timer = setInterval(() => check(appState.currentState), 60000);
  return () => { clearInterval(timer); sub.remove(); };
}
