import {Platform} from "react-native";
import {captureRef, releaseCapture} from "react-native-view-shot";
import * as Sharing from "expo-sharing";
import * as FS from "expo-file-system/legacy";

// 保存先をユーザーが選ぶ。写真一覧・端末全体へのアクセス権は不要。
export async function exportCard(ref,save) {
  const uri=await captureRef(ref,{format:"png",result:"tmpfile"});
  try {
    if(save && Platform.OS==="android"){
      const saf=FS.StorageAccessFramework;
      const access=await saf.requestDirectoryPermissionsAsync();
      if(!access.granted) return;
      const encoding=FS.EncodingType.Base64;
      const image=await FS.readAsStringAsync(uri,{encoding});
      const file=await saf.createFileAsync(access.directoryUri,"soul-match","image/png");
      await saf.writeAsStringAsync(file,image,{encoding});
      return;
    }
    if(!await Sharing.isAvailableAsync()) throw Error("Sharing unavailable");
    // iOS の「ファイルに保存」も同じシートで選択できる。
    await Sharing.shareAsync(uri,{mimeType:"image/png",UTI:"public.png"});
  } finally {
    // Androidの共有先はシートが閉じてからも一時ファイルを読む。
    if(save || Platform.OS==="ios") releaseCapture(uri);
  }
}
export const iosSave=Platform.OS==="ios";
