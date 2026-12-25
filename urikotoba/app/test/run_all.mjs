// テストを全部まとめて実行する。 node test/run_all.mjs (または npm test)
// サーバーのテスト(本物のAIは呼ばない)も、ここから一緒に走らせる。
import { spawnSync } from "child_process";
import path from "path";
const dir = path.dirname(new URL(import.meta.url).pathname);
const runs = [
  ["アイコン・app.json", path.join(dir, "check_app_json.mjs")],
  ["危ない言葉のチェック(景品表示法・薬機法)", path.join(dir, "check_checker.mjs")],
  ["確認なしに写せる文が0・注意書きが消えない・事実と照らす", path.join(dir, "check_gate.mjs")],
  ["すり抜けやすい言い方・個人の情報の確認・AIへ送る物の同意", path.join(dir, "check_safety.mjs")],
  ["言い切りの例・ふつうの文・安全の注意書き", path.join(dir, "check_words.mjs")],
  ["画面を動かして確かめる(個人の情報の確認)", path.join(dir, "check_screen.mjs")],
  ["各画面の文言", path.join(dir, "check_texts.mjs")],
  ["アプリの名前(前の仮の名前が残っていない)", path.join(dir, "check_names.mjs")],
  ["プライバシーポリシー・利用規約・特定商取引法の表記", path.join(dir, "check_legal.mjs")],
  ["構文チェック", path.join(dir, "check_syntax.mjs")],
  ["見た目の決まり(DESIGN.md)と使っている色", path.join(dir, "check_design.mjs")],
  ["同意・入力を保存しない・送る中身・保存・課金の形", path.join(dir, "check_features.mjs")],
  ["Android対応・課金の商品さがし・戻る・押す所の大きさ", path.join(dir, "check_android.mjs")],
  ["本番の住所の差し替え・本番ビルド前の点検", path.join(dir, "check_release.mjs")],
  ["サーバー(回数制限・1日の費用の上限・入力を保存しない・二重の守り)", path.join(dir, "../../server/test/run.mjs")],
  ["サーバー(AIの文の報告)", path.join(dir, "../../server/test/report.mjs")],
  ["わざと壊して不合格になるか", path.join(dir, "check_breakage.mjs")],
];
let ok = true; const lines = [];
for (const [name, f] of runs) {
  const r = spawnSync(process.execPath, ["--no-warnings", f], { encoding: "utf8" });
  const out = (r.stdout || "") + (r.stderr || "");
  const n = (out.match(/^OK  /gm) || []).length, ng = (out.match(/^NG  /gm) || []).length;
  const pass = r.status === 0; ok &&= pass;
  lines.push(`${pass ? "合格  " : "不合格"} ${name}(OK ${n} / NG ${ng})`);
  if (!pass || process.env.VERBOSE) console.log(`\n===== ${name} =====\n` + out);
}
console.log("\n" + lines.join("\n"));
console.log(ok ? "\n全部合格" : "\n不合格あり(マージしないこと)");
process.exit(ok ? 0 : 1);
