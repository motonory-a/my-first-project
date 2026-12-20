// expo-notifications とつなぐだけの薄い部品。中身の決まりは src/notify_core.js(テストあり)。
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { syncNotifications } from "./notify_core.js";

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

export async function isGranted() {
  if (Platform.OS === "web") return false;
  try { return !!(await Notifications.getPermissionsAsync()).granted; } catch { return false; }
}

// 許可を聞く(最初に「開始」を押したとき、またはお知らせをオンにしたときだけ。起動直後には聞かない)
export async function askPermission() {
  if (Platform.OS === "web") return false;
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  if (!cur.canAskAgain) return false;
  const r = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } });
  return !!r.granted;
}

export async function applyPlan(plan, enabled) {
  if (Platform.OS === "web") return [];
  const granted = enabled ? await isGranted() : false;
  return syncNotifications(Notifications, plan, { enabled, granted });
}
