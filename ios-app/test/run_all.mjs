// テストを全部まとめて実行する。 node test/run_all.mjs (または npm test)
// サイトとの一致は、端末の時間帯(日本・世界標準時・アメリカ西海岸・インド・+14時間・-11時間)を変えて何度も確かめる。
import { spawnSync } from "child_process";
const dir = new URL("./", import.meta.url).pathname;
const TZS = ["Asia/Tokyo", "UTC", "America/Los_Angeles", "Asia/Kolkata", "Pacific/Kiritimati", "Pacific/Pago_Pago"];
const runs = [
  ["check269.mjs", "Asia/Tokyo"],
  ["check_icons.mjs", "Asia/Tokyo"],
  ["check_recovery.mjs", "Asia/Tokyo"],
  ["check_mobile.mjs", "Asia/Tokyo"],
  ...TZS.map((tz) => ["check_site_match.mjs", tz]),
  ["check_wording.mjs", "Asia/Tokyo"],
  ["check_app_json.mjs", "Asia/Tokyo"],
  ["check_syntax.mjs", "Asia/Tokyo"],
  ["check_bracelet.mjs", "Asia/Tokyo"],
  ["check_design.mjs", "Asia/Tokyo"],
  ...TZS.map((tz) => ["check_features.mjs", tz]),
];
let ok = true; const fp = new Map(); const lines = [];
for (const [f, tz] of runs) {
  const r = spawnSync(process.execPath, ["--no-warnings", dir + f], { env: { ...process.env, TZ: tz }, encoding: "utf8" });
  const out = (r.stdout || "") + (r.stderr || "");
  const m = out.match(/FINGERPRINT (\w+)/); if (m) fp.set(tz, m[1]);
  const pass = r.status === 0;
  ok &&= pass;
  lines.push(`${pass ? "合格  " : "不合格"} ${f}(時間帯 ${tz})`);
  if (!pass || process.env.VERBOSE) console.log(`\n===== ${f}(${tz}) =====\n` + out);
}
const same = new Set(fp.values()).size === 1 && fp.size === TZS.length;
lines.push(`${same ? "合格  " : "不合格"} 時間帯を変えても、誕生日からの計算結果が全部同じ(${fp.size}つの時間帯で比較)`);
ok &&= same;
console.log("\n" + lines.join("\n"));
console.log(ok ? "\n全部合格" : "\n不合格あり(マージしないこと)");
process.exit(ok ? 0 : 1);
