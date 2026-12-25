// expo-notifications とつなぐだけの薄い部品。中身の決まりは src/notify_core.js(テストあり)。
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { syncNotifications, latestOnly } from "./notify_core.js";
import { t } from "./i18n.js";

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

// Android のお知らせの入れ物(channel)。音と重さはここで決まる。Android 13 以上では、これが無いと許可の画面が出ない。
const CHANNEL = "timer-end";
async function ensureChannel(lang) {
  if (Platform.OS !== "android") return undefined;
  try { await Notifications.setNotificationChannelAsync(CHANNEL, { name: t(lang, "notifTitle"), importance: Notifications.AndroidImportance.HIGH, sound: "default", vibrationPattern: [0, 250, 250, 250] }); } catch {}
  return CHANNEL;
}

// Android 12以降の特別なアクセス。起動・開始時は照会だけにする。
export async function exactAllowed() {
  if (Platform.OS !== "android") return false;
  try { return !!(await Notifications.getExactAlarmPermissionsAsync()).granted; }
  catch { return false; }
}

export async function requestExact() {
  if (Platform.OS !== "android") return;
  await Notifications.requestExactAlarmPermissionsAsync();
}

export async function isGranted() {
  if (Platform.OS === "web") return false;
  try { return !!(await Notifications.getPermissionsAsync()).granted; } catch { return false; }
}

// 許可を聞く(最初に「開始」を押したとき、またはお知らせをオンにしたときだけ。起動直後には聞かない)
export async function askPermission(lang) {
  if (Platform.OS === "web") return false;
  await ensureChannel(lang);
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  if (!cur.canAskAgain) return false;
  const r = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } });
  return !!r.granted;
}

// 予約の入れ直しを頼む({ plan, enabled, lang, ring })。必ず1つずつ順番に行う
export const applyPlan = latestOnly(async ({ plan, enabled, lang, ring }) => {
  if (Platform.OS === "web") return;
  const granted = enabled ? await isGranted() : false;
  const channelId = granted ? await ensureChannel(lang) : undefined;
  const exact = granted && await exactAllowed();
  await syncNotifications(Notifications, plan, { exact, enabled, granted, ring, channelId, wait: (ms) => new Promise((r) => setTimeout(r, ms)) });
});
