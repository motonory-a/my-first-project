// Android の「戻る」ボタンの行き先。画面の「もどる」と同じ所へ行く。入力や作った文は消えない(App.js が持ち続ける)。
// 返すもの:画面の名前 / "stay"=何もしない / "closeAsk"=確認だけ閉じる / null=アプリを閉じる(最初の画面だけ)
export function backTo(screen, { opened, asking }) {
  if (screen === "making") return "stay";
  if (screen === "home") return asking ? "closeAsk" : null;
  if (screen === "report") return "result";
  if (screen === "result") return opened ? "saved" : "home";
  if (["settings", "saved", "consent"].includes(screen)) return "home";
  return null;
}
