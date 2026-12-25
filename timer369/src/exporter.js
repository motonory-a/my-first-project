// 記録の書き出し(CSV)。ファイルにして、共有の画面に渡す。渡す先は本人が選ぶ(会社には送らない)。
// 文章のまま渡すと、長い記録のとき Android でアプリが落ちる(渡せる大きさに限りがある)。
import { Share } from "react-native";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

const NAME = "miroku-study-records.csv";
const MAX_TEXT = 50000; // 文章で渡してよい長さ(文字)
const file = () => new File(Paths.cache, NAME);

// 返事:渡せたか
export async function exportCsv(text, title) {
  try {
    if (await Sharing.isAvailableAsync()) {
      const f = file();
      if (f.exists) f.delete();
      f.create();
      await f.write(text);
      await Sharing.shareAsync(f.uri, { mimeType: "text/csv", UTI: "public.comma-separated-values-text", dialogTitle: title });
      return true;
    }
  } catch {}
  if (text.length > MAX_TEXT) return false;
  try { await Share.share({ message: text, title: NAME }); return true; } catch { return false; }
}

// 書き出したファイルの残りを消す(「記録を全部消す」のとき)。返事:残っていないか
export function removeExport() {
  try { const f = file(); if (f.exists) f.delete(); return true; } catch { return false; }
}
