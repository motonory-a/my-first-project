// わざと壊して、テストが本当に「不合格」を出すかを確かめる。 node test/check_mutations.mjs
// アプリ一式を一時フォルダに写し、1か所だけ壊して、その場所を見張るテストを走らせる。不合格になれば合格。
// (テストが何も見ていない「空振り」になっていないことの確認)
import fs from "fs";
import os from "os";
import path from "path";
import { spawnSync } from "child_process";

const ROOT = new URL("../", import.meta.url).pathname;
let ok = true;
const check = (n, c, extra = "") => { console.log((c ? "OK  " : "NG  ") + n + extra); ok &&= !!c; };

function copyApp() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "timer369-mut-"));
  for (const f of fs.readdirSync(ROOT)) {
    if (f === "node_modules") fs.symlinkSync(path.join(ROOT, f), path.join(dir, f));
    else fs.cpSync(path.join(ROOT, f), path.join(dir, f), { recursive: true });
  }
  return dir;
}
const run = (dir, test, tz = "Asia/Tokyo") => spawnSync(process.execPath, ["--no-warnings", path.join(dir, "test", test)], { env: { ...process.env, TZ: tz }, encoding: "utf8" }).status;

// [説明, ファイル, 元の文字列, 壊した文字列, 見張るテスト, 時間帯]
const MUTANTS = [
  ["一時停止の5秒ちょうどを記録に直送", "src/timer.js", "wall - st.segStart <= MIN_RECORD_MS", "wall - st.segStart < MIN_RECORD_MS", "check_pause.mjs"],
  ["完走時に仮置きの時間を落とす", "src/timer.js", "for (const part of s.pending ?? [])", "for (const part of [])", "check_timer.mjs"],
  ["集中の長さを25分に変える", "src/timer.js", "focusMin: 30,", "focusMin: 25,", "check_timer.mjs"],
  ["時計が戻ったときの直しを消す", "src/timer.js", "if (!shift && dw < -JUMP_TOL) shift = dw;", "", "check_timer.mjs"],
  ["経過時間(mono)を、スリープ明けでも信じてしまう", "src/timer.js", "dm >= 0 && dm <= MONO_MAX_GAP &&", "dm >= 0 &&", "check_timer.mjs"],
  ["裏に回っている間に終わった集中を、戻った時刻で記録してしまう", "src/timer.js", "ev.push({ type: \"focus\", s: s.segStart, e: end, done: true });", "ev.push({ type: \"focus\", s: s.segStart, e: wall, done: true });", "check_timer.mjs"],
  ["休憩のあと勝手に次の集中を始めてしまう", "src/timer.js", "s = { ...s, phase: \"ready\", status: \"idle\", endsAt: null, remaining: null, phaseLen: null, segStart: null };", "s = { ...s, phase: \"focus\", status: \"running\", endsAt: end + focusLenMs(r), phaseLen: focusLenMs(r), segStart: end };", "check_timer.mjs"],
  ["一時停止しても止まらない", "src/timer.js", "if (st.status === \"paused\") return Math.max(0, st.remaining);", "if (st.status === \"paused\") return 0;", "check_timer.mjs"],
  ["お知らせの前の予約を取り消さない", "src/notify_core.js", "try { await api.cancelScheduledNotificationAsync(id); } catch {}", "", "check_notify.mjs"],
  ["長い休憩の予約時刻をまちがえる", "src/notify_core.js", "out.push({ id: IDS.breakEnd, at: st.endsAt + breakLenMs(r, round)", "out.push({ id: IDS.breakEnd, at: st.endsAt + breakLenMs(r, st.round)", "check_notify.mjs"],
  ["お知らせがオフでも予約してしまう", "src/notify_core.js", "if (!enabled || !granted) return [];", "", "check_notify.mjs"],
  ["状態が変わってもお知らせを入れ直さない", "App.js", "if (notify) resync(d, events);", "", "check_notify.mjs"],
  ["完走しても、最後の区切りが5秒未満なら捨てる", "src/stats.js", "(!ev.done && !ev.completedPart && ev.e - ev.s < MIN_RECORD_MS)", "ev.e - ev.s < MIN_RECORD_MS", "check_app_time.mjs"],
  ["短い記録の決まりを5秒から60秒に変える", "src/stats.js", "MIN_RECORD_MS = 5000", "MIN_RECORD_MS = 60000", "check_stats.mjs"],
  ["お知らせの回数を、前の日の続きから数える", "App.js", "const count = (d) => ({ ...d, timer: withRounds(d.timer, d.sessions, Date.now()) });", "const count = (d) => d;", "check_app_time.mjs"],
  ["「やり直す」のあとも、長い休憩までの回数を続きから数える", "src/timer.js", "cycleFrom: wall }", "cycleFrom: null }", "check_app_time.mjs"],
  ["裏に回ったあとも経過時間を信じる(画面を消していた分だけ時間がのびる)", "App.js", "(activeRef.current ? monoClock() : null)", "monoClock()", "check_app_time.mjs"],
  ["起動直後、プロの人の休憩を無料の長さで計算する", "App.js", "purRef.current.own.pro : d.settings.proCache }", "purRef.current.own.pro : false }", "check_app_time.mjs"],
  ["終わった直後に押すと、やり切った1回が消える", "src/timer.js", "if (a.state.phase !== st.phase && fn !== start) return a;\n  const b = fn(a.state,", "const b = fn(st,", "check_app_time.mjs"],
  ["お知らせの入れ直しを同時に走らせる(一時停止中に鳴る)", "src/notify_core.js", "return (busy ||= loop());", "return loop();", "check_app_time.mjs"],
  ["開いているときの終わりを、その場で鳴らさない", "src/notify_core.js", "if (!rung) try", "if (false) try", "check_app_time.mjs"],
  ["鳴ったかを確かめずに、いつも二重に鳴らす", "src/notify_core.js", "let rung = true;", "let rung = false; ring = ring && { ...ring, at: Infinity };", "check_app_time.mjs"],
  ["許可を聞く前に Android の入れ物を作らない", "src/notify.js", "  await ensureChannel(lang);\n  const cur", "  const cur", "check_app_time.mjs"],
  ["設定で許可して戻っても、予約を入れ直さない", "App.js", "if (loaded) { resync(ref.current, sleepingEvents.current); refreshDenied(); }", "", "check_app_time.mjs"],
  ["読み終わる前でも保存してしまう(空の記録で上書き)", "src/store.js", "if (!ready) return Promise.resolve(true);", "", "check_app_records.mjs"],
  ["読めなかったのに、まっさらで始めてしまう", "src/store.js", "try { main = await storage.getItem(STORAGE_KEY); } catch { return { ok: false }; }", "try { main = await storage.getItem(STORAGE_KEY); } catch {}", "check_app_records.mjs"],
  ["控えを作らない", "src/store.js", "await storage.setItem(BAK_KEY, text);", "", "check_app_records.mjs"],
  ["保存の失敗をだまっている", "src/store.js", "} catch { return false; }\n  }\n  const loop", "} catch { return true; }\n  }\n  const loop", "check_app_records.mjs"],
  ["全部消しても、書き出したファイルが残る", "App.js", "const files = removeExport();", "const files = true;", "check_app_records.mjs"],
  ["保存を同時に走らせる(古い記録が後から勝つ)", "src/store.js", "return (busy ||= loop());", "return loop();", "check_store.mjs"],
  ["裏に回るときに保存しない", "App.js", "T.suspend(ref.current.timer) }; persist(ref.current, { light: true }); }", "T.suspend(ref.current.timer) }; }", "check_app_records.mjs"],
  ["動いている間の定期の保存をやめる", "App.js", "state.status === \"running\") persist(ref.current, { light: true });", "state.status === \"running\") {}", "check_app_records.mjs"],
  ["定期の保存で、記録を全部書き直す", "App.js", "state.status === \"running\") persist(ref.current, { light: true });", "state.status === \"running\") persist(ref.current);", "check_app_records.mjs"],
  ["印の合わない古い時計を使う(止めたのに動き出す)", "src/store.js", "m.rev && clock?.rev === m.rev && clock.timer", "clock?.timer", "check_store.mjs"],
  ["中の記録が無い形にこわれても、正しいとみなす(控えまで空になる)", "src/store.js", "Array.isArray(o?.sessions) && (", "!!o && (!Array.isArray(o.sessions) || ", "check_app_records.mjs"],
  ["こわれて控えも無いことを知らせない", "App.js", "if (r.from === \"lost\")", "if (false)", "check_app_records.mjs"],
  ["消せていないのに「記録を消しました」と出す", "App.js", "(await eraseAll()) ? \"erased\" : \"eraseFailed\"", "(await eraseAll(), \"erased\")", "check_app_records.mjs"],
  ["今日の回数を1秒ごとに全部数え直す", "App.js", "[data.sessions, today]", "[data.sessions, now]", "check_app_records.mjs"],
  ["記録の画面の集計を1秒ごとにやり直す", "App.js", "[sessions, today, lang]", "[sessions, now, lang]", "check_app_records.mjs"],
  ["長い記録を文章のまま渡す", "src/exporter.js", "if (text.length > MAX_TEXT) return false;", "", "check_app_records.mjs"],
  ["押す所の大きさを 40 にする", "src/layout.js", "TARGET = 48;", "TARGET = 40;", "check_app_touch.mjs"],
  ["文字を大きくすると時計がはみ出す", "src/layout.js", "return Math.min(CLOCK * fontScale, (width - SIDE) / em);", "return CLOCK * fontScale;", "check_app_touch.mjs"],
  ["札の幅の上限を外す(文字2倍で画面の右に切れる)", "App.js", "flexWrap: \"wrap\", maxWidth: \"100%\" }", "flexWrap: \"wrap\" }", "check_app_touch.mjs"],
  ["文字を大きくしても、設定の行を1段のままにする", "src/layout.js", "BIG_TEXT = 1.4", "BIG_TEXT = 9", "check_app_touch.mjs"],
  ["明るい画面の赤を、うすい色に戻す", "src/access.js", "light: \"#A84343\"", "light: \"#D98080\"", "check_design.mjs"],
  ["Android で戻るとアプリが閉じる", "App.js", "setTab(\"timer\"); return true;", "return false;", "check_app_touch.mjs"],
  ["途中の開始時刻を消し忘れる", "App.js", "timer: T.initialState(), sessions: []", "timer: before.timer, sessions: []", "check_app_records.mjs"],
  ["購入が未確認でも成功表示", "src/purchases.js", "if (next.pro)", "if (true)", "check_purchase_state.mjs"],
  ["商品の失敗で権利の確認を止める", "src/purchases.js", "catalog().catch(() => {});", "await catalog();", "check_purchase_state.mjs"],
  ["記録を全部消しても消えない(前の記録で上書きされる)", "App.js", "const base = next.sessions ?? prev.sessions;", "const base = prev.sessions;", "check_access.mjs"],
  ["日付の境目を24時間で計算する(夏時間の国でずれる)", "src/stats.js", "const next = addDays(startOfDay(a), 1);", "const next = startOfDay(a) + 864e5;", "check_stats.mjs", "America/Los_Angeles"],
  ["今日まだやっていないと連続日数が0になる", "src/stats.js", "if (!has(d)) d = addDays(d, -1);", "", "check_stats.mjs"],
  ["やり切った回数を始めた日に数える", "src/stats.js", "if (x.done) (m[dayKey(x.e)]", "if (x.done) (m[dayKey(x.s)]", "check_stats.mjs"],
  ["今週を日曜はじまりにしてしまう", "src/stats.js", "const back = (new Date(today).getDay() - weekStart + 7) % 7;", "const back = new Date(today).getDay();", "check_stats.mjs"],
  ["英語の文言を1つ消す", "src/i18n.js", "    skip: \"Skip\",\n", "", "check_texts.mjs"],
  ["英語の差し込み {goal} を消す", "src/i18n.js", "roundOf: \"Today {n} / {goal}\",", "roundOf: \"Today {n}\",", "check_texts.mjs"],
  ["合格を約束する言い方を入れる", "src/i18n.js", "cheerGoal: \"今日のゴール達成。ゆっくり休んでください。\",", "cheerGoal: \"必ず合格できます。\",", "check_texts.mjs"],
  ["画面に日本語を直接書く", "App.js", "<Text style={s.sub}>{L(\"paused\")}</Text>", "<Text style={s.sub}>一時停止中</Text>", "check_texts.mjs"],
  ["無料の人に自由なリズムを使わせてしまう", "src/access.js", "(isPro(own) ? clampRhythm(saved || DEFAULT_RHYTHM) : { ...DEFAULT_RHYTHM })", "clampRhythm(saved || DEFAULT_RHYTHM)", "check_access.mjs"],
  ["RevenueCat の鍵を入れてしまう", "src/purchases.js", "RC_KEYS = { ios: \"\", android: \"\" }", "RC_KEYS = { ios: \"appl_ABCDEFGHIJKLMNOP\", android: \"\" }", "check_access.mjs"],
  ["AI の部品を足してしまう", "package.json", "\"acorn\": \"^8.14.0\",", "\"acorn\": \"^8.14.0\",\n    \"openai\": \"^5.0.0\",", "check_access.mjs"],
  ["外へ送る通信を入れてしまう", "src/stats.js", "export function totals(sessions) {", "export function totals(sessions) {\n  fetch(\"https://example.com\");", "check_access.mjs"],
  ["問い合わせ先を個人のアドレスにする", "src/links.js", "\"info@ryuride.co.jp\"", "\"someone@gmail.com\"", "check_legal.mjs"],
  ["利用規約の名前を前の仮の名前に戻す", "legal/terms.html", "<h1>利用規約(みろく自習室)</h1>", "<h1>利用規約(369集中" + "タイマー)</h1>", "check_names.mjs"],
  ["英語のアプリ名を前の仮の名前に戻す", "src/i18n.js", "appName: \"Miroku Study Room\",", "appName: \"369 Focus" + " Timer\",", "check_names.mjs"],
  ["プロ版の説明に「広告なし」を戻す", "src/i18n.js", "proFeature3: \"記録を書き出せる(CSV)\",", "proFeature3: \"記録を書き出せる(CSV)・広告なし\",", "check_texts.mjs"],
  ["Android の対応を外す", "app.json", "\"ios\",\n      \"android\"", "\"ios\"", "check_app_json.mjs"],
  ["Android の使わない許可を1つ戻す", "app.json", "\"android.permission.SYSTEM_ALERT_WINDOW\",", "", "check_app_json.mjs"],
  ["Android で記録をクラウドの控えに入れる", "app.json", "\"allowBackup\": false", "\"allowBackup\": true", "check_app_json.mjs"],
  ["お知らせのアイコンをアプリのアイコンに戻す(白い四角になる)", "app.json", "./assets/notification.png", "./assets/icon.png", "check_app_json.mjs"],
  ["Android のホーム画面の英語名を消す", "locales/en.json", "\"app_name\"", "\"name\"", "check_app_json.mjs"],
  ["Android の本番を apk にする", "eas.json", "\"app-bundle\"", "\"apk\"", "check_app_json.mjs"],
  ["Android の画面に「iPhone」と出す", "src/i18n.js", "notifDenied_android: \"お知らせが許可されていません。スマホの", "notifDenied_android: \"お知らせが許可されていません。iPhone の", "check_texts.mjs"],
  ["OS ごとの文を使わない", "src/i18n.js", "if (os && STRINGS.ja[`${key}_${os}`]) key = `${key}_${os}`;", "", "check_texts.mjs"],
  ["規約を iPhone だけの書き方に戻す", "legal/terms.html", "iPhone・Android 向けのアプリ", "iPhone アプリ", "check_legal.mjs"],
  ["本番前の点検が、Android の鍵を見ない", "scripts/check_release.mjs", "[\"android\", \"goog\", \"Android\"]", "", "check_release.mjs"],
  ["本番前の点検が、仮の絵を見のがす", "scripts/check_release.mjs", "/placeholder/", "/never/", "check_release.mjs"],
  ["本番前の点検が、止めずに注意だけで終わる", "scripts/check_release.mjs", "process.exit(1);", "", "check_release.mjs"],
  ["問い合わせの件名を前の仮の名前に戻す", "src/links.js", "Miroku%20Study%20Room", "369%20Focus" + "%20Timer", "check_names.mjs"],
  ["bundleId を変える", "app.json", "\"bundleIdentifier\": \"jp.co.ryuride.timer369\"", "\"bundleIdentifier\": \"jp.co.ryuride.timer\"", "check_app_json.mjs"],
  ["DESIGN.md に無い色を画面に足す", "App.js", "danger: { color: th.danger,", "danger: { color: \"#D98081\",", "check_design.mjs"],
  ["書き方の誤り(閉じかっこを消す)", "App.js", "const open = (u) => Linking.openURL(u).catch(() => {});", "const open = (u) => Linking.openURL(u).catch(() => {};", "check_syntax.mjs"],
];

// 壊す前のコピーでは、見張るテストが全部合格すること(壊したから落ちた、と言えるように)
const base = copyApp();
const tests = [...new Set(MUTANTS.map((m) => m[4] + "|" + (m[5] || "Asia/Tokyo")))];
check(`壊す前のコピーでは、見張るテスト ${tests.length} 種類が全部合格`, tests.every((x) => { const [t, tz] = x.split("|"); return run(base, t, tz) === 0; }));
fs.rmSync(base, { recursive: true, force: true });

for (const [name, file, from, to, test, tz] of MUTANTS) {
  const dir = copyApp();
  const p = path.join(dir, file);
  const src = fs.readFileSync(p, "utf8");
  if (!src.includes(from)) { check(`壊す場所が見つかる:${name}`, false, `(${file} に「${from.slice(0, 40)}…」がない)`); fs.rmSync(dir, { recursive: true, force: true }); continue; }
  fs.writeFileSync(p, src.replace(from, to));
  const status = run(dir, test, tz);
  check(`わざと壊すと不合格になる:${name}(${test})`, status !== 0);
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(ok ? "\nすべて合格" : "\n不合格あり");
process.exit(ok ? 0 : 1);
