// 有料の機能を「見られるかどうか」の決まり(2026-12-20 代表の決定)。画面(App.js)とテストの両方がここを使う。
// own は { pass: 深掘りパス(月額・年額)を持っているか, deep: 魂の設計図(買い切り)を持っているか }
import { FREE_MATCH_LIMIT } from "./texts.js";

// 魂の設計図:買い切り(deep)を持つ人、または深掘りパス(月額・年額)を持つ人が見られる
export const canSeeDeep = (own) => !!(own && (own.deep || own.pass));
// 相性:無料は FREE_MATCH_LIMIT 人まで。深掘りパスで無制限(買い切りだけでは増えない)
export const canAddMatch = (own, count) => !!(own && own.pass) || count < FREE_MATCH_LIMIT;
// 開運カレンダー:今月(i = 0)は無料。来月以降は深掘りパス(買い切りだけでは見られない)
export const calendarLocked = (own, i) => i > 0 && !(own && own.pass);
