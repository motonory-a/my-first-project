// テストを全部まとめて実行する。 node test/run_all.mjs (または npm test)
// タイマーと記録の集計は、端末の時間帯を変えて何度も確かめる(日本・世界標準時・アメリカ西海岸(夏時間)・
// ロンドン(夏時間)・チリ(夜0時に夏時間が切り替わる)・ロード・ハウ島(30分の夏時間)・インド・+14時間・-11時間)。
// 同じ計算の「指紋」が、どの時間帯でも同じになることも確かめる。
import { spawnSync } from "child_process";
const dir = new URL("./", import.meta.url).pathname;
const TZS = ["Asia/Tokyo", "UTC", "America/Los_Angeles", "Europe/London", "America/Santiago", "Australia/Lord_Howe", "Asia/Kolkata", "Pacific/Kiritimati", "Pacific/Pago_Pago"];
const runs = [
  ...TZS.map((tz) => ["check_timer.mjs", tz]),
  ...TZS.map((tz) => ["check_stats.mjs", tz]),
  ["check_notify.mjs", "Asia/Tokyo"], ["check_notify.mjs", "America/Los_Angeles"],
  ["check_texts.mjs", "Asia/Tokyo"],
  ["check_names.mjs", "Asia/Tokyo"],
  ["check_purchase_state.mjs", "Asia/Tokyo"],
  ["check_access.mjs", "Asia/Tokyo"],
  ["check_legal.mjs", "Asia/Tokyo"],
  ["check_app_json.mjs", "Asia/Tokyo"],
  ["check_icons.mjs", "Asia/Tokyo"],
  ["check_jishu_fix.mjs", "Asia/Tokyo"],
  ["check_pause.mjs", "Asia/Tokyo"],
  ["check_app_time.mjs", "Asia/Tokyo"],
  ["check_store.mjs", "Asia/Tokyo"],
  ["check_app_records.mjs", "Asia/Tokyo"],
  ["check_app_touch.mjs", "Asia/Tokyo"],
  ["check_release.mjs", "Asia/Tokyo"],
  ["check_syntax.mjs", "Asia/Tokyo"],
  ["check_design.mjs", "Asia/Tokyo"],
  ["check_mutations.mjs", "Asia/Tokyo"],
];
let ok = true; const fp = {}; const lines = [];
for (const [f, tz] of runs) {
  const r = spawnSync(process.execPath, ["--no-warnings", dir + f], { env: { ...process.env, TZ: tz }, encoding: "utf8" });
  const out = (r.stdout || "") + (r.stderr || "");
  const m = out.match(/FINGERPRINT (\w+)/); if (m) (fp[f] ||= new Map()).set(tz, m[1]);
  const pass = r.status === 0;
  ok &&= pass;
  const n = (out.match(/^OK  /gm) || []).length;
  lines.push(`${pass ? "合格  " : "不合格"} ${f}(時間帯 ${tz}・確認 ${n}件)`);
  for (const w of out.match(/^注意 .*$/gm) || []) if (!lines.includes("  " + w)) lines.push("  " + w);
  if (!pass || process.env.VERBOSE) console.log(`\n===== ${f}(${tz}) =====\n` + out);
}
for (const f of ["check_timer.mjs", "check_stats.mjs"]) {
  const same = fp[f] && fp[f].size === TZS.length && new Set(fp[f].values()).size === 1;
  lines.push(`${same ? "合格  " : "不合格"} ${f}:時間帯を変えても計算結果が全部同じ(${fp[f]?.size || 0}つの時間帯で比較)`);
  ok &&= same;
}
console.log("\n" + lines.join("\n"));
console.log(ok ? "\n全部合格" : "\n不合格あり(マージしないこと)");
process.exit(ok ? 0 : 1);
