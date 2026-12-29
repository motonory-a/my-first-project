// お知らせ(スマホの中で予約する方式。サーバーからは送らない)
// 今日のひとことは日ごとに文が違うので、毎日くり返す予約ではなく、先30日ぶんを1件ずつ予約し、アプリを開くたびに入れ直す。
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { scheduler } from "./scheduler.js";

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export const { askPermission, reschedule, cancelAll } = scheduler(Notifications, Platform.OS);
