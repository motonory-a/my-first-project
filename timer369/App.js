// みろく自習室(英語名 Miroku Study Room)— リュウライド株式会社
// AI・音声合成・サーバーは使わない。記録はこのスマホの中だけ。お知らせもスマホの中で予約する。
// 計算の決まりは src/ にあり、test/ で確かめている。この画面のファイルには文言を直接書かない(src/i18n.js の鍵を使う)。
import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { View, Text, Pressable, ScrollView, StyleSheet, AppState, BackHandler, Alert, Linking, Platform, useColorScheme, useWindowDimensions } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import AsyncStorage from "@react-native-async-storage/async-storage";

import * as T from "./src/timer.js";
import { applyEvents, dayKey, todayDone, streak, weekBars, totals, toCsv, withRounds } from "./src/stats.js";
import { unlocked, newlyUnlocked, todayCheer, allRewards } from "./src/rewards.js";
import { t, pickLang, deviceLocale, fmtClock, fmtDuration } from "./src/i18n.js";
import { THEMES, isPro, effectiveRhythm, canCustomizeRhythm, canExport, canUseTheme, effectiveTheme, resolveMode } from "./src/access.js";
import { DEFAULT_SETTINGS } from "./src/persist.js";
import { TARGET, CLOCK, BIG_TEXT, clockSize, wordsFit, halfRoom } from "./src/layout.js";
import { createStore } from "./src/store.js";
import { exportCsv, removeExport } from "./src/exporter.js";
import { planNotifications, ringFor } from "./src/notify_core.js";
import { applyPlan, askPermission, isGranted, exactAllowed, requestExact } from "./src/notify.js";
import { OFFER_MODE, usePurchases } from "./src/purchases.js";
import { PRIVACY_URL, TERMS_URL, CONTACT_URL, CONTACT_EMAIL, COMPANY_URL } from "./src/links.js";

const VERSION = "1.0.0";
const monoClock = () => (globalThis.performance && typeof performance.now === "function" ? performance.now() : null);
// お知らせの「◯回目」と長い休憩は、その日の記録から数え直した回数を使う(前の日の続きにしない)
const count = (d) => ({ ...d, timer: withRounds(d.timer, d.sessions, Date.now()) });
const open = (u) => Linking.openURL(u).catch(() => {});

export default function App() {
  return (
    <SafeAreaProvider>
      <Main />
    </SafeAreaProvider>
  );
}

function Main() {
  const system = useColorScheme();
  const pur = usePurchases();
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false); // 保存を読めなかった
  const [store] = useState(() => createStore(AsyncStorage));
  const [data, setData] = useState({ timer: T.initialState(), sessions: [], settings: { ...DEFAULT_SETTINGS } });
  // 購入の状態:RevenueCat の返事が来るまでは、前回の状態(proCache)を使う
  const proNow = pur.known ? pur.own.pro : data.settings.proCache;
  const own = useMemo(() => ({ pro: !!proNow }), [proNow]);
  const ref = useRef(data);
  // 画面を開いている間だけ、経過時間(mono)を使う。裏に回ってからは null(src/timer.js の決まり)
  const activeRef = useRef(!["background", "inactive"].includes(AppState.currentState));
  const mono = () => (activeRef.current ? monoClock() : null);
  const [now, setNow] = useState(Date.now());
  const [tab, setTab] = useState("timer");
  const [toast, setToast] = useState(null);
  const [denied, setDenied] = useState(false);
  const lastSave = useRef(0);
  const saveNg = useRef(false);
  const asking = useRef(false);
  const protectUntil = useRef(0);
  const sleepingEvents = useRef([]);
  const [needsExact, setNeedsExact] = useState(false);

  const lang = pickLang(data.settings.lang, deviceLocale());
  const L = useCallback((k, v) => t(lang, k, v, Platform.OS), [lang]);
  const mode = resolveMode(data.settings.mode, system);
  const th = effectiveTheme(own, data.settings.themeId, mode);
  const rhythm = effectiveRhythm(own, data.settings.rhythm);
  const s = useMemo(() => makeStyles(th), [th.id, th.mode]);

  // 保存とお知らせの入れ直し
  const persist = useCallback(async (d, opt) => {
    lastSave.current = Date.now();
    const ok = await store.save(d, opt);
    if (!ok && !saveNg.current) setToast({ text: t(pickLang(d.settings.lang, deviceLocale()), "saveFailed") }); // 失敗が続く間は1回だけ
    saveNg.current = !ok;
  }, [store]);
  // いまのリズム。起動直後は画面の data がまだ空なので、購入の状態は必ず渡された保存(d)から見る
  const purRef = useRef(pur);
  purRef.current = pur;
  const rhythmOf = useCallback((d) => effectiveRhythm({ pro: purRef.current.known ? purRef.current.own.pro : d.settings.proCache }, d.settings.rhythm), []);
  const resync = useCallback((d, events = []) => {
    const r = rhythmOf(d), at = Date.now();
    const lg = pickLang(d.settings.lang, deviceLocale());
    applyPlan({ plan: planNotifications(d.timer, r, at, lg), enabled: d.settings.notif, lang: lg, ring: activeRef.current ? ringFor(events, r, at, lg) : null });
  }, [rhythmOf]);

  // 状態を変える共通の入口:計算 → 記録に足す → 札の確認 → 保存 → お知らせ入れ直し
  const commit = useCallback((next, events, { save = true, notify = true } = {}) => {
    const prev = ref.current;
    const base = next.sessions ?? prev.sessions; // 記録を全部消すときは next.sessions に [] が来る
    const sessions = events?.length ? applyEvents(base, events) : base;
    const d = count({ ...prev, ...next, sessions });
    ref.current = d;
    setData(d);
    setNow(Date.now());
    if (sessions !== prev.sessions) {
      const got = newlyUnlocked(prev.sessions, sessions);
      if (got.length) setToast({ text: t(pickLang(d.settings.lang, deviceLocale()), "newReward", { name: t(pickLang(d.settings.lang, deviceLocale()), "reward_" + got[got.length - 1]) }) });
    }
    if (save) persist(d);
    if (notify) resync(d, events);
    return d;
  }, [persist, resync]);

  const runTimer = useCallback((fn) => {
    const cur = count(ref.current);
    const { state, events } = T.press(cur.timer, rhythmOf(cur), Date.now(), mono(), fn);
    commit({ timer: state }, events);
  }, [rhythmOf, commit]);

  // 1秒ごと・画面に戻ったときの確認
  const doTick = useCallback(() => {
    if (!store.isReady()) return;
    const cur = count(ref.current);
    const { state, events } = T.tick(cur.timer, rhythmOf(cur), Date.now(), mono());
    // 消灯後にもJSが動く端末では、OSが配信待ちの終了通知を消さない。
    if (events.length) {
      if (!activeRef.current) sleepingEvents.current = events;
      commit({ timer: state }, events, { notify: activeRef.current });
    }
    else {
      ref.current = { ...cur, timer: state };
      setNow(Date.now());
      if (Date.now() - lastSave.current > 10000 && state.status === "running") persist(ref.current, { light: true });
    }
  }, [store, rhythmOf, commit, persist]);

  // お知らせの許可を確かめ直す(スマホの設定で変えて戻ってきたとき)
  const refreshDenied = useCallback(async () => {
    const st = ref.current.settings;
    if (!st.notif || !st.askedNotif) return;
    const allowed = await isGranted();
    setDenied(!allowed);
    setNeedsExact(allowed && Platform.OS === "android" && !(await exactAllowed()));
  }, []);

  // 起動:保存を読み、止まっていた間の分を片づける
  const loadAll = useCallback(async () => {
    setFailed(false);
    let r = await store.load();
    for (let i = 0; i < 3 && !r.ok; i++) { await new Promise((f) => setTimeout(f, 300)); r = await store.load(); }
    if (!r.ok) return setFailed(true);
    const d = r.data;
    if (r.from === "bak") setToast({ text: t(pickLang(d.settings.lang, deviceLocale()), "restoredFromBackup") });
    if (r.from === "lost") { const lg = pickLang(d.settings.lang, deviceLocale()); Alert.alert(t(lg, "loadFailedTitle"), t(lg, "recordsLost")); }
    ref.current = d;
    setData(d);
    setLoaded(true);
    const { state, events } = T.tick(count(d).timer, rhythmOf(d), Date.now(), mono());
    commit({ timer: state }, events);
    refreshDenied();
  }, [store, rhythmOf, commit, refreshDenied]);
  useEffect(() => { loadAll(); }, [loadAll]);

  useEffect(() => {
    if (!loaded) return;
    // 動いている間は1秒ごと。止まっている間も1分ごと(開きっぱなしで日付が変わったとき、「今日」を直すため)
    const id = setInterval(doTick, data.timer.status === "running" ? 1000 : 60000);
    return () => clearInterval(id);
  }, [loaded, data.timer.status, doTick]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (st) => {
      activeRef.current = st === "active";
      if (st === "active") {
        doTick();
        // 消灯中に終了処理済みでも、終了直後の復帰なら配信済みか確認してから予約を更新する。
        if (loaded) { resync(ref.current, sleepingEvents.current); refreshDenied(); }
        sleepingEvents.current = [];
      }
      else { protectUntil.current = 0; ref.current = { ...ref.current, timer: T.suspend(ref.current.timer) }; persist(ref.current, { light: true }); }
    });
    return () => sub.remove();
  }, [loaded, doTick, persist, resync, refreshDenied]);

  // Android の戻るボタン:記録・設定からはタイマーへ。タイマーではいつもどおり(ホームへ出る。時間は進み続ける)
  useEffect(() => {
    if (Platform.OS !== "android" || tab === "timer") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => { setTab("timer"); return true; });
    return () => sub.remove();
  }, [tab]);

  // 購入の状態が変わったら(リズムが変わることがある)お知らせを入れ直す。RevenueCat の返事は次の起動のために覚えておく
  useEffect(() => { if (loaded) resync(ref.current); }, [own.pro]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (loaded && pur.known && ref.current.settings.proCache !== pur.own.pro) commit({ settings: { ...ref.current.settings, proCache: pur.own.pro } }, [], { notify: false });
  }, [loaded, pur.known, pur.own.pro]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(id);
  }, [toast]);

  const setSettings = (patch) => commit({ settings: { ...ref.current.settings, ...patch } }, [], { notify: true });

  // 「記録を全部消す」:保存した分まで全部消せたときだけ true。保存に失敗したら、画面の記録もそのまま残す
  const eraseAll = async () => {
    const before = ref.current;
    const files = removeExport();
    // 保存待ちの間に裏へ移っても、古い開始時刻を再保存しない。
    const empty = count({ ...before, timer: T.initialState(), sessions: [] });
    ref.current = empty;
    const r = await store.erase(empty);
    if (!r.ok) {
      // 保存失敗は巻き戻し。既存の札を新規獲得扱いにしない。
      ref.current = { ...ref.current, timer: before.timer, sessions: before.sessions };
      commit({}, []);
      return false;
    }
    sleepingEvents.current = [];
    commit({ timer: empty.timer, sessions: [] }, [], { save: false });
    return r.rest && files;
  };

  const startBlocked = () => asking.current || ref.current.timer.phase === "focus";
  const onStart = async () => {
    if (startBlocked()) return;
    const st = ref.current.settings;
    if (st.notif && !st.askedNotif) {
      asking.current = true;
      const ok = await askPermission(lang).catch(() => false);
      asking.current = false;
      setDenied(!ok);
      commit({ settings: { ...ref.current.settings, askedNotif: true } }, [], { notify: false });
    }
    protectUntil.current = (monoClock() ?? Date.now()) + 400;
    runTimer(T.start);
    refreshDenied();
  };
  // 開始と同じ場所に現れるボタンへの2タップ目を除外する。
  const afterStart = (fn) => {
    if ((monoClock() ?? Date.now()) >= protectUntil.current) runTimer(fn);
  };
  const openExact = async () => {
    try { await requestExact(); }
    catch { setToast({ text: L("exactUnavailable") }); }
    await refreshDenied();
    resync(ref.current);
  };

  const toggleNotif = async (on) => {
    setSettings({ notif: on, askedNotif: ref.current.settings.askedNotif || on });
    if (!on) return;
    await askPermission(lang).catch(() => false);
    await refreshDenied();
    resync(ref.current); // 許可が出たら、いまの回から予約を入れる
  };

  if (failed) return (
    <SafeAreaView style={s.root}>
      <StatusBar style={th.mode === "dark" ? "light" : "dark"} />
      <View style={s.center}>
        <Text style={s.h1} accessibilityRole="header">{L("loadFailedTitle")}</Text>
        <Text style={s.body}>{L("loadFailedBody")}</Text>
        <View style={{ marginTop: 24 }}><Btn s={s} primary label={L("loadRetry")} onPress={loadAll} /></View>
      </View>
    </SafeAreaView>
  );
  if (!loaded) return <View style={[s.root, { backgroundColor: th.bg }]} />;

  return (
    <SafeAreaView style={s.root} edges={["top", "left", "right"]}>
      <StatusBar style={th.mode === "dark" ? "light" : "dark"} />
      <View style={{ flex: 1 }}>
        {tab === "timer" && <TimerScreen {...{ s, th, L, data, now, rhythm, onStart, runTimer, afterStart, denied, needsExact, openExact }} />}
        {tab === "records" && <RecordsScreen {...{ s, th, L, lang, sessions: data.sessions, now, own }} />}
        {tab === "settings" && <SettingsScreen {...{ s, th, L, lang, data, own, pur, setSettings, denied, needsExact, openExact, toggleNotif, eraseAll }} />}
        {toast && <View style={s.toast} accessibilityLiveRegion="polite"><Text style={s.toastText}>{toast.text}</Text></View>}
      </View>
      <SafeAreaView edges={["bottom"]} style={s.tabs}>
        {[["timer", "tabTimer"], ["records", "tabRecords"], ["settings", "tabSettings"]].map(([k, label]) => (
          <Pressable key={k} onPress={() => setTab(k)} style={s.tab} accessibilityRole="tab" accessibilityState={{ selected: tab === k }}>
            <Text style={[s.tabText, tab === k && s.tabOn]}>{L(label)}</Text>
          </Pressable>
        ))}
      </SafeAreaView>
    </SafeAreaView>
  );
}

// ---------- タイマー ----------
function TimerScreen({ s, th, L, data, now, rhythm, onStart, runTimer, afterStart, denied, needsExact, openExact }) {
  const tm = data.timer;
  const rem = T.remainingMs(tm, now);
  const shown = rem == null ? T.focusLenMs(rhythm) : rem;
  const long = tm.phase === "break" && tm.phaseLen === rhythm.longBreakMin * T.MIN && rhythm.longBreakMin !== rhythm.breakMin;
  const label = tm.phase === "focus" ? L("phaseFocus") : tm.phase === "break" ? L(long ? "phaseLongBreak" : "phaseBreak") : L("phaseReady");
  // 今日の回数は、記録か日付が変わったときだけ数え直す(1秒ごとに全部の記録を数えると、電池を使う)
  const today = dayKey(now);
  const done = useMemo(() => todayDone(data.sessions, now), [data.sessions, today]);
  const cheer = todayCheer(done, rhythm.dailyGoal);
  const p = T.progress(tm, now);
  const { width, fontScale } = useWindowDimensions();
  const clock = fmtClock(shown);
  const color = tm.phase === "break" ? th.sub : th.accent;

  const confirmReset = () => Alert.alert(L("resetTitle"), L("resetBody"), [
    { text: L("cancel"), style: "cancel" },
    { text: L("ok"), style: "destructive", onPress: () => runTimer((st, r, w, m) => T.reset(st, w, m)) },
  ]);

  return (
    <ScrollView contentContainerStyle={s.center}>
      <Text style={s.phase} accessibilityRole="header">{label}</Text>
      {tm.status === "paused" && <Text style={s.sub}>{L("paused")}</Text>}
      <Text allowFontScaling={false} numberOfLines={1} style={[s.clock, { color: tm.phase === "ready" ? th.sub : th.text, fontSize: clockSize(width, clock, fontScale) }]} accessibilityLabel={clock}>{clock}</Text>
      <View style={s.bar}><View style={[s.barFill, { width: `${Math.round(p * 100)}%`, backgroundColor: color }]} /></View>

      <View style={s.row}>
        {tm.phase === "ready" && <Btn s={s} primary label={L("start")} onPress={onStart} />}
        {tm.phase !== "ready" && tm.status === "running" && <Btn s={s} primary label={L("pause")} onPress={() => afterStart((st, r, w, m) => T.pause(st, w, m))} />}
        {tm.status === "paused" && <Btn s={s} primary label={L("resume")} onPress={() => runTimer((st, r, w, m) => T.resume(st, w, m))} />}
        {tm.phase !== "ready" && <Btn s={s} label={L("skip")} onPress={() => afterStart(T.skip)} />}
      </View>
      {tm.phase === "break" && <LinkBtn s={s} label={L("startBreakEarly")} onPress={onStart} button />}

      <View style={s.dots} accessibilityLabel={L("roundOf", { n: done, goal: rhythm.dailyGoal })}>
        {Array.from({ length: rhythm.dailyGoal }, (_, i) => (
          <View key={i} style={[s.dot, i < done && { backgroundColor: th.accent, borderColor: th.accent }]} />
        ))}
      </View>
      <Text style={s.sub}>{L("roundOf", { n: done, goal: rhythm.dailyGoal })}</Text>
      {cheer && <Text style={[s.cheer, { color: cheer.color }]}>{L(cheer.key)}</Text>}
      <Text style={[s.small, { marginTop: 24 }]}>{L("rhythmLine", { focus: rhythm.focusMin, brk: rhythm.breakMin, long: rhythm.longBreakMin, every: rhythm.longEvery })}</Text>
      {tm.phase === "ready" && tm.status === "idle" && data.settings.notif && !denied &&
        <Text style={s.small}>{L(data.settings.askedNotif ? "notifHint" : "askFirst")}</Text>}
      <Text style={s.small}>{L("clockWarning")}</Text>
      {denied && data.settings.notif && <Denied s={s} L={L} />}
      {!denied && needsExact && data.settings.notif && <ExactOption {...{ s, L, openExact }} />}
      {tm.phase !== "ready" && <View style={{ marginTop: 12 }}><LinkBtn s={s} label={L("reset")} onPress={confirmReset} button /></View>}
    </ScrollView>
  );
}

// ---------- 記録 ----------
function RecordsScreen({ s, th, L, lang, sessions, now, own }) {
  // 集計は、記録・日付・ことばが変わったときだけ(タイマーが動いている間も、1秒ごとには数えない)
  const today = dayKey(now);
  const { bars, tot, have, run, done } = useMemo(() => ({
    bars: weekBars(sessions, now, lang === "ja" ? 1 : 0), tot: totals(sessions), have: new Set(unlocked(sessions)), run: streak(sessions, now), done: todayDone(sessions, now),
  }), [sessions, today, lang]);
  const max = Math.max(30, ...bars.map((b) => b.minutes));
  const wd = L("weekdays").split(",");
  // 文字が大きくて言葉の途中で折れるときは、上の2つのカードを縦に並べる
  const { width, fontScale } = useWindowDimensions();
  const top = [["streak", L("days", { n: run })], ["today", L("times", { n: done })]];
  const stack = !top.every(([, v]) => wordsFit(v, s.big.fontSize * fontScale, halfRoom(width)));
  const onExport = async () => {
    if (!sessions.length) return Alert.alert(L("exportEmpty"));
    if (!(await exportCsv(toCsv(sessions), L("exportBtn")))) Alert.alert(L("exportFailed"));
  };
  return (
    <ScrollView contentContainerStyle={s.page}>
      <Text style={s.h1} accessibilityRole="header">{L("recordsTitle")}</Text>
      <View style={[s.row, stack && { flexDirection: "column" }]}>
        {top.map(([k, v]) => <View key={k} style={[s.card, stack ? { marginBottom: 2 } : s.half]}><Text style={s.sub}>{L(k)}</Text><Text style={s.big}>{v}</Text></View>)}
      </View>

      <View style={s.card}>
        <Text style={s.h2}>{L("weekTitle")}</Text>
        <View style={s.chart}>
          {bars.map((b) => (
            <View key={b.day} style={s.col} accessibilityLabel={`${wd[b.weekday]} ${fmtDuration(lang, b.minutes)}`}>
              <Text maxFontSizeMultiplier={1.5} style={s.tiny}>{b.minutes > 0 ? b.minutes : ""}</Text>
              <View style={[s.colBar, { height: Math.max(2, Math.round((b.minutes / max) * 120)), backgroundColor: b.isToday ? th.accent : b.future ? th.line : th.sub }]} />
              <Text maxFontSizeMultiplier={1.5} style={[s.tiny, b.isToday && { color: th.text }]}>{wd[b.weekday]}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={s.card}>
        <Text style={s.h2}>{L("totalTitle")}</Text>
        <Text style={s.small}>{L("totalLimit")}</Text>
        <Text style={s.body}>{L("totalLine", { done: tot.done, time: fmtDuration(lang, tot.minutes) })}</Text>
      </View>

      <View style={s.card}>
        <Text style={s.h2}>{L("rewardsTitle")}</Text>
        <Text style={s.small}>{L("rewardsNote")}</Text>
        <View style={s.wrap}>
          {allRewards().map((r) => {
            const on = have.has(r.id);
            return (
              <View key={r.id} style={[s.chip, on && { borderColor: r.color }]}>
                <Text style={[s.chipText, on ? { color: r.color } : { color: th.sub }]}>{on ? L("reward_" + r.id) : L("lockedReward")}</Text>
                <Text style={[s.tiny, s.fit]}>{L("rewardHow_" + r.kind, { n: r.n })}</Text>
              </View>
            );
          })}
        </View>
      </View>

      {canExport(own) ? <Btn s={s} label={L("exportBtn")} onPress={onExport} /> : OFFER_MODE !== "free" && <Text style={s.small}>{L("exportBtn")} — {L("proLocked")}</Text>}
    </ScrollView>
  );
}

// ---------- 設定 ----------
function SettingsScreen({ s, th, L, lang, data, own, pur, setSettings, denied, needsExact, openExact, toggleNotif, eraseAll }) {
  const st = data.settings;
  const pro = isPro(own);
  const r = effectiveRhythm(own, st.rhythm);
  const RH = [["focusMin", "rhythmFocus", "unitMin", 5], ["breakMin", "rhythmBreak", "unitMin", 1], ["longBreakMin", "rhythmLong", "unitMin", 1], ["longEvery", "rhythmEvery", "unitTimes", 1], ["dailyGoal", "rhythmGoal", "unitTimes", 1]];
  const big = useWindowDimensions().fontScale >= BIG_TEXT; // 文字が大きいときは、名前の下にボタンを置く
  const step = (k, d) => setSettings({ rhythm: T.clampRhythm({ ...r, [k]: r[k] + d }) });
  const erase = () => Alert.alert(L("eraseTitle"), L("eraseConfirm"), [
    { text: L("cancel"), style: "cancel" },
    { text: L("eraseOk"), style: "destructive", onPress: async () => { Alert.alert(L((await eraseAll()) ? "erased" : "eraseFailed")); } },
  ]);
  return (
    <ScrollView contentContainerStyle={s.page}>
      <Text style={s.h1} accessibilityRole="header">{L("settingsTitle")}</Text>

      <View style={s.card}>
        <Text style={s.h2}>{L("rhythmTitle")}</Text>
        {RH.map(([k, label, unit, d]) => (
          <View key={k} style={[s.line, big && { flexWrap: "wrap" }]}>
            <Text style={[s.body, big ? { flexBasis: "100%" } : { flex: 1 }]}>{L(label)}</Text>
            {pro && <Btn s={s} small label="−" say={L("less", { name: L(label) })} onPress={() => step(k, -d)} />}
            <Text style={[s.body, s.num]}>{r[k]} {L(unit)}</Text>
            {pro && <Btn s={s} small label="+" say={L("more", { name: L(label) })} onPress={() => step(k, d)} />}
          </View>
        ))}
        {canCustomizeRhythm(own) ? <LinkBtn s={s} label={L("rhythmDefault")} onPress={() => setSettings({ rhythm: T.DEFAULT_RHYTHM })} button /> : OFFER_MODE !== "free" && <Text style={s.small}>{L("rhythmLockedNote")}</Text>}
      </View>

      <View style={s.card}>
        <Text style={s.h2}>{L("themeTitle")}</Text>
        <View style={s.wrap}>
          {THEMES.filter(x => OFFER_MODE !== "free" || canUseTheme(own, x.id)).map((x) => {
            const can = canUseTheme(own, x.id);
            return (
              <Pressable key={x.id} disabled={!can} onPress={() => setSettings({ themeId: x.id })} accessibilityRole="radio" style={[s.chip, s.target, { borderColor: st.themeId === x.id && can ? x.accent : th.line, opacity: can ? 1 : 0.5 }]} accessibilityState={{ disabled: !can, selected: st.themeId === x.id }}>
                <View style={[s.swatch, { backgroundColor: x.accent }]} />
                <Text style={s.chipText}>{L("theme_" + x.id)}{can ? "" : ` (${L("proLocked")})`}</Text>
              </Pressable>
            );
          })}
        </View>
        {!pro && OFFER_MODE !== "free" && <Text style={s.small}>{L("themeLockedNote")}</Text>}
      </View>

      <Choice s={s} title={L("appearanceTitle")} value={st.mode} onChange={(v) => setSettings({ mode: v })} options={[["auto", L("appearanceAuto")], ["dark", L("appearanceDark")], ["light", L("appearanceLight")]]} />
      <Choice s={s} title={L("languageTitle")} value={st.lang} onChange={(v) => setSettings({ lang: v })} options={[["auto", L("languageAuto")], ["ja", "日本語"], ["en", "English"]]} />
      <Choice s={s} title={L("notifTitle")} value={st.notif ? "on" : "off"} onChange={(v) => toggleNotif(v === "on")} options={[["on", L("notifOn")], ["off", L("notifOff")]]} />
      {denied && st.notif && <Denied s={s} L={L} />}
      {!denied && needsExact && st.notif && <ExactOption {...{ s, L, openExact }} />}

      {OFFER_MODE === "pending" && !pro && <Text style={s.small}>{L("proNotReady")}</Text>}
      {OFFER_MODE === "oneTime" && <View style={s.card}>
        <Text style={s.h2}>{L("proTitle")}</Text>
        {!!pur.price() && <Text style={s.body}>{L("proPrice", { price: pur.price() })}</Text>}
        {["proFeature1", "proFeature2", "proFeature3"].map((k) => <Text key={k} style={s.body}>・{L(k)}</Text>)}
        {pro ? <Text style={s.body}>{L("proOwned")}</Text> : pur.ready ? <Btn s={s} primary label={L("proBuy")} onPress={pur.buy} disabled={pur.busy} /> : <Text style={s.small}>{L("proNotReady")}</Text>}
        {pur.can && <LinkBtn s={s} label={L("proRestore")} onPress={pur.restore} button />}
        {!!pur.msg && <Text style={s.small}>{L(pur.msg)}</Text>}
      </View>}

      <View style={s.card}>
        <Text style={s.h2}>{L("aboutTitle")}</Text>
        <Text style={s.small}>{L("privacySummary")}</Text>
        <LinkBtn s={s} label={L("privacy")} onPress={() => open(PRIVACY_URL)} />
        <LinkBtn s={s} label={L("terms")} onPress={() => open(TERMS_URL)} />
        <LinkBtn s={s} label={L("contact")} onPress={() => Linking.openURL(CONTACT_URL).catch(() => Alert.alert(L("contactTitle"), CONTACT_EMAIL))} />
        <Pressable accessibilityRole="link" style={s.target} onPress={() => open(COMPANY_URL)}><Text style={[s.small, { marginTop: 0 }]}>{L("company")} ・ {L("version", { v: VERSION })}</Text></Pressable>
      </View>

      <Pressable accessibilityRole="button" onPress={erase} style={[s.target, { marginVertical: 10 }]}><Text style={s.danger}>{L("eraseTitle")}</Text></Pressable>
    </ScrollView>
  );
}

function Choice({ s, title, value, options, onChange }) {
  return (
    <View style={s.card}>
      <Text style={s.h2}>{title}</Text>
      <View style={s.wrap}>
        {options.map(([v, label]) => (
          <Pressable key={v} onPress={() => onChange(v)} style={[s.chip, s.target, value === v && s.chipOn]} accessibilityRole="radio" accessibilityState={{ checked: value === v }}>
            <Text style={s.chipText}>{label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

// お知らせが許可されていないときの案内と、スマホの設定を開くリンク
function ExactOption({ s, L, openExact }) {
  return <View>
    <Text style={s.small}>{L("exactHint")}</Text>
    <LinkBtn s={s} label={L("openExact")} onPress={openExact} button />
  </View>;
}

function Denied({ s, L }) {
  return (
    <View>
      <Text style={s.small}>{L("notifDenied")}</Text>
      <LinkBtn s={s} label={L("openSettings")} onPress={() => Linking.openSettings().catch(() => {})} />
    </View>
  );
}

// 下線の文字だけのボタン。文字は小さくても、押せる所は 48 以上にする
function LinkBtn({ s, label, onPress, button }) {
  return <Pressable onPress={onPress} accessibilityRole={button ? "button" : "link"} style={s.target}><Text style={s.link}>{label}</Text></Pressable>;
}

function Btn({ s, label, say, onPress, primary, small, disabled }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={say} style={({ pressed }) => [s.btn, s.target, primary && s.btnPrimary, small && s.btnSmall, (pressed || disabled) && { opacity: 0.6 }]}>
      <Text style={[s.btnText, primary && s.btnTextPrimary]}>{label}</Text>
    </Pressable>
  );
}

// 色はテーマから。アクセントの上の文字は、どのテーマでも読みやすい濃い色にする
function makeStyles(th) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: th.bg },
    center: { alignItems: "center", paddingHorizontal: 24, paddingTop: 48, paddingBottom: 40 },
    page: { padding: 20, paddingBottom: 40 },
    phase: { color: th.sub, fontSize: 18, letterSpacing: 2 },
    target: { minHeight: TARGET, minWidth: TARGET, justifyContent: "center" },
    clock: { fontSize: CLOCK, fontWeight: "200", fontVariant: ["tabular-nums"], marginVertical: 12 },
    bar: { width: "100%", height: 4, borderRadius: 2, backgroundColor: th.line, overflow: "hidden", marginBottom: 28 },
    barFill: { height: 4 },
    row: { flexDirection: "row", gap: 12, justifyContent: "center", marginBottom: 12 },
    dots: { flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center", marginTop: 24, marginBottom: 8 },
    dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 1, borderColor: th.sub },
    cheer: { fontSize: 15, marginTop: 8 },
    h1: { color: th.text, fontSize: 24, fontWeight: "600", marginBottom: 16 },
    h2: { color: th.text, fontSize: 16, fontWeight: "600", marginBottom: 8 },
    body: { color: th.text, fontSize: 15, lineHeight: 24 },
    sub: { color: th.sub, fontSize: 14 },
    small: { color: th.sub, fontSize: 13, lineHeight: 20, marginTop: 6, textAlign: "left" },
    tiny: { color: th.sub, fontSize: 11 },
    big: { color: th.text, fontSize: 28, fontWeight: "300", marginTop: 4 },
    card: { backgroundColor: th.card, borderRadius: 14, padding: 16, marginBottom: 14, borderWidth: StyleSheet.hairlineWidth, borderColor: th.line },
    half: { flex: 1, marginBottom: 2 },
    chart: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", minHeight: 160, marginTop: 8 },
    col: { flex: 1, alignItems: "center", justifyContent: "flex-end", gap: 4 },
    colBar: { width: 18, borderRadius: 4 },
    wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 6 },
    chip: { borderWidth: 1, borderColor: th.line, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap", maxWidth: "100%" },
    fit: { flexShrink: 1 },
    chipOn: { borderColor: th.accent },
    chipText: { color: th.text, fontSize: 14, flexShrink: 1 },
    swatch: { width: 14, height: 14, borderRadius: 7 },
    line: { flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 6 },
    num: { minWidth: 64, textAlign: "center" },
    btn: { borderWidth: 1, borderColor: th.line, borderRadius: 24, paddingVertical: 12, paddingHorizontal: 26, alignItems: "center", marginTop: 6 },
    btnPrimary: { backgroundColor: th.accent, borderColor: th.accent },
    btnSmall: { paddingVertical: 4, paddingHorizontal: 14, marginTop: 0 },
    btnText: { color: th.text, fontSize: 16 },
    btnTextPrimary: { color: "#101318", fontWeight: "600" },
    link: { color: th.text, textDecorationLine: "underline", fontSize: 14 },
    danger: { color: th.danger, fontSize: 14, textAlign: "center" },
    toast: { position: "absolute", left: 20, right: 20, bottom: 12, backgroundColor: th.card, borderColor: th.accent, borderWidth: 1, borderRadius: 12, padding: 14 },
    toastText: { color: th.text, fontSize: 15, textAlign: "center" },
    tabs: { flexDirection: "row", borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: th.line, backgroundColor: th.bg },
    tab: { flex: 1, minHeight: TARGET, alignItems: "center", justifyContent: "center", paddingVertical: 12 },
    tabText: { color: th.sub, fontSize: 14 },
    tabOn: { color: th.text, fontWeight: "600" },
  });
}
