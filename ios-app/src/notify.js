// お知らせ(スマホの中で予約する方式。サーバーからは送らない)
// 今日のひとことは日ごとに文が違うので、毎日くり返す予約ではなく、先30日ぶんを1件ずつ予約し、アプリを開くたびに入れ直す。
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { planNotifications } from "./daily.js";

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export async function askPermission() {
  if (Platform.OS === "web") return false;
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  if (!cur.canAskAgain) return false;
  const r = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } });
  return !!r.granted;
}

// 設定にしたがって、予約を全部入れ直す(前の予約は消す)
export async function reschedule(birth, prefs) {
  if (Platform.OS === "web") return 0;
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!birth || (!prefs.morning && !prefs.luckyEve)) return 0;
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) return 0;
  const plan = planNotifications(birth, { from: new Date(), days: 30, hour: prefs.hour, minute: prefs.minute, morning: prefs.morning, luckyEve: prefs.luckyEve });
  for (const p of plan) {
    await Notifications.scheduleNotificationAsync({
      content: { title: p.title, body: p.body, data: { kind: p.kind } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: p.at },
    });
  }
  return plan.length;
}

export async function cancelAll() {
  if (Platform.OS === "web") return;
  await Notifications.cancelAllScheduledNotificationsAsync();
}
