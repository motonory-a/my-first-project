// ウレコトバ
// 商品名・特徴・値段・お店の雰囲気を入れる → AIが販促の文を4種類つくる(Instagram・POP・LINE・ネットショップ)。
// 危ない言い切り(景品表示法・薬機法)は、AIへの指示とあとの機械チェックの二重で防ぐ。見つかったら言い換え候補を出す。
// 入力をAIに送るのは、同意の画面で「同意してはじめる」を押した後だけ(Apple の決まり 5.1.2)。
import React, { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { ScrollView, View, Text, TextInput, Pressable, StyleSheet, ActivityIndicator, Linking, Alert, Share, BackHandler, Platform } from "react-native";
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import * as Clipboard from "expo-clipboard";
import { T, ERROR_TEXT, FORM, TONES, CATEGORIES, REPORT_REASONS, REPORT_MAX, REPORT_ERROR, KIND_LABEL, FIELD_LABEL, INPUT_LIMITS, fmt } from "./src/texts.js";
import { FIELDS, KINDS, checkResult, findIssues, replaceWord, fieldValue, hasNg } from "./src/checker.js";
import { PRIVACY_URL, TERMS_URL, TOKUSHOHO_URL, CONTACT_MAIL, FREE_PER_DAY, PAID_PER_DAY } from "./src/config.js";
import { findPersonal } from "./src/personal.js";
import { getDeviceId, newRequestId, loadConsent, saveConsent } from "./src/device.js";
import { generate, fetchStatus, sendReport } from "./src/api.js";
import { loadSaved, saveItem, updateItem, deleteItem } from "./src/storage.js";
import { kindText, setField } from "./src/compose.js";
import { manageUrl } from "./src/billing.js";
import { backTo } from "./src/nav.js";
import { usePurchases } from "./src/purchases.js";

const C = { main: "#E8762B", ink: "#2B2622", sub: "#6E6259", bg: "#FFF8F1", line: "#F0DCCB", ng: "#C0392B", caution: "#B7791F", ok: "#2E7D4F" };
// 返事が届かなかった失敗。同じ内容で送り直すときは同じ番号を使い、回数を二重に数えない
const RETRY_SAME = ["offline", "timeout", "in_progress", "server_error"];
const EMPTY_FORM = { name: "", features: "", price: "", mood: "", season: "", category: "other" };

// 1画面ぶんの入れ物。下に、スマホの下の帯(戻る・ホームの印)の分の余白を足す
function Page({ children }) {
  const insets = useSafeAreaInsets();
  return <ScrollView contentContainerStyle={[s.page, { paddingBottom: 48 + insets.bottom }]} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>{children}</ScrollView>;
}

function Btn({ label, onPress, kind = "main", disabled }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} onPress={onPress} disabled={disabled}
      style={[s.btn, kind === "main" ? s.btnMain : s.btnSub, disabled && { opacity: 0.4 }]}>
      <Text style={kind === "main" ? s.btnMainText : s.btnSubText}>{label}</Text>
    </Pressable>
  );
}

function Chips({ items, value, onChange }) {
  return (
    <View style={s.grid}>
      {Object.entries(items).map(([k, label]) => (
        <Pressable key={k} accessibilityRole="button" accessibilityState={{ selected: value === k }} onPress={() => onChange(k)} style={[s.chip, value === k && s.chipOn]}>
          <Text style={[s.chipText, value === k && { color: "#fff" }]}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function Links() {
  return (
    <View style={s.links}>
      <Pressable accessibilityRole="link" onPress={() => Linking.openURL(PRIVACY_URL)} style={s.linkBox}><Text style={s.link}>{T.privacy}</Text></Pressable>
      <Pressable accessibilityRole="link" onPress={() => Linking.openURL(TERMS_URL)} style={s.linkBox}><Text style={s.link}>{T.terms}</Text></Pressable>
      <Pressable accessibilityRole="link" onPress={() => Linking.openURL(TOKUSHOHO_URL)} style={s.linkBox}><Text style={s.link}>{T.tokushoho}</Text></Pressable>
    </View>
  );
}

// 見つかった危ない言葉と、言い換え候補(押すとその場で置き換わる)
function Issues({ issues, onReplace }) {
  if (!issues.length) return <Text style={[s.note, { color: C.ok }]}>{T.noIssue}</Text>;
  return issues.map((x, i) => (
    <View key={`${x.field}-${x.index}-${i}`} style={[s.issue, { borderColor: x.level === "ng" ? C.ng : C.caution }]}>
      <Text style={[s.issueHead, { color: x.level === "ng" ? C.ng : C.caution }]}>
        「{x.word}」{x.level === "ng" ? T.issueNg : T.issueCaution}({x.law})
      </Text>
      <Text style={s.note}>{x.reason}</Text>
      <View style={s.grid}>
        {x.alts.length > 0 && <Text style={s.note}>{T.replaceLabel}</Text>}
        {x.alts.map((a) => (
          <Pressable key={a} accessibilityRole="button" onPress={() => onReplace(x, a)} style={s.alt}><Text style={s.altText}>{a}</Text></Pressable>
        ))}
      </View>
    </View>
  ));
}

// 同意の画面(入力を外のAIに送る前)
function Consent({ onAgree, onLater }) {
  return (
    <Page>
      <Text style={s.h1}>{T.consentTitle}</Text>
      <View style={s.card}>
        <Text style={s.body}>{T.consentBody}</Text>
        <Text style={s.body}>{T.consentSend}</Text>
        <Text style={s.body}>{T.consentNotSend}</Text>
      </View>
      <View style={s.card}><Text style={s.body}>{T.personalNote}</Text></View>
      <Btn label={T.consentAgree} onPress={onAgree} />
      <Btn kind="sub" label={T.consentLater} onPress={onLater} />
      <Links />
    </Page>
  );
}

// AIの文から外した文の知らせ。押すと、何を外したかと元の文が見える
function Removed({ n, list }) {
  const [open, setOpen] = useState(false);
  if (!n) return null;
  return (
    <View accessibilityLiveRegion="polite" style={s.notice}>
      <Text style={s.body}>{fmt(T.removedNote, { n })}</Text>
      {open && list.map((x) => (
        <View key={`${x.kind}-${x.field}`} style={{ gap: 4, marginTop: 10 }}>
          <Text style={s.h3}>{KIND_LABEL[x.kind]} {FIELD_LABEL[x.field]}</Text>
          <Text style={s.label}>{T.removedGone}</Text>
          {x.gone.map((g, i) => <Text key={i} style={s.body}>{g}</Text>)}
          <Text style={s.label}>{T.removedBefore}</Text>
          <Text style={s.note}>{x.before}</Text>
        </View>
      ))}
      {list.length > 0 && <View style={{ marginTop: 10 }}><Btn kind="sub" label={open ? T.removedClose : T.removedOpen} onPress={() => setOpen(!open)} /></View>}
    </View>
  );
}

// できあがった文(作った直後も、保存した文を開いたときも同じ画面)
function Result({ removed, removedList, saveError, result, setResult, inputText, onSave, saved, onReport, onBack }) {
  const issues = useMemo(() => checkResult(result, inputText), [result, inputText]);
  const [msg, setMsg] = useState("");
  const guard = (kind, then) => {
    if (!hasNg(issues[kind])) return then();
    Alert.alert(T.warnTitle, T.warnBody, [{ text: T.cancel, style: "cancel" }, { text: T.useAnyway, onPress: then }]);
  };
  const copy = (kind) => guard(kind, async () => { await Clipboard.setStringAsync(kindText(result, kind)); setMsg(`${KIND_LABEL[kind]}:${T.copied}`); });
  const share = (kind) => guard(kind, () => Share.share({ message: kindText(result, kind) }).catch(() => {}));
  const replace = (kind) => (x, alt) => setResult(setField(result, kind, x.field, replaceWord(fieldValue(result, kind, x.field), x, alt)));
  return (
    <Page>
      <Text style={s.h1}>{T.resultTitle}</Text>
      <Text style={s.note}>{T.editHint}</Text>
      <Removed n={removed} list={removedList} />
      {!!msg && <View accessibilityLiveRegion="polite" style={s.notice}><Text style={s.body}>{msg}</Text></View>}
      {KINDS.map((kind) => (
        <View key={kind} style={s.card}>
          <Text style={s.h2}>{KIND_LABEL[kind]}</Text>
          {FIELDS[kind].map((field) => (
            <View key={field}>
              {FIELDS[kind].length > 1 && <Text style={s.label}>{FIELD_LABEL[field]}</Text>}
              <TextInput style={s.input} multiline accessibilityLabel={`${KIND_LABEL[kind]} ${FIELD_LABEL[field]}`} value={fieldValue(result, kind, field)}
                onChangeText={(v) => setResult(setField(result, kind, field, v))} />
            </View>
          ))}
          <Issues issues={issues[kind]} onReplace={replace(kind)} />
          <View style={s.row}>
            <View style={{ flex: 1 }}><Btn kind="sub" label={T.copy} onPress={() => copy(kind)} /></View>
            <View style={{ flex: 1 }}><Btn kind="sub" label={T.share} onPress={() => share(kind)} /></View>
          </View>
          <Btn kind="sub" label={T.report} onPress={() => onReport(kind, kindText(result, kind))} />
        </View>
      ))}
      <Text style={s.note}>{T.checkNote}</Text>
      <Text style={s.note}>{T.photoNote}</Text>
      {saveError && <View accessibilityLiveRegion="polite" style={s.notice}><Text style={s.body}>{T.saveFailed}</Text></View>}
      {onSave && <Btn label={saved ? T.savedDone : T.saveAll} onPress={onSave} disabled={saved} />}
      <Btn kind="sub" label={T.back} onPress={onBack} />
    </Page>
  );
}

// AIの文の報告:理由を選ぶ → 送る中身を見る → 本人が押す
function Report({ report, deviceId, onBack }) {
  const [reason, setReason] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const send = async () => {
    setSending(true); setError("");
    const r = await sendReport({ deviceId, kind: report.kind, reason, text: report.text });
    setSending(false);
    if (r.ok) setDone(true); else setError(fmt(REPORT_ERROR[r.error] || REPORT_ERROR.other, { mail: CONTACT_MAIL }));
  };
  return (
    <Page>
      <Text style={s.h1}>{T.reportTitle}</Text>
      {done ? <View accessibilityLiveRegion="polite" style={s.notice}><Text style={s.body}>{T.reportDone}</Text></View> : (
        <>
          <Text style={s.h3}>{T.reportWhy}</Text>
          <Chips items={REPORT_REASONS} value={reason} onChange={setReason} />
          <Text style={s.note}>{T.reportSends}</Text>
          <View style={s.card}>
            <Text style={s.label}>{T.reportPreview}({KIND_LABEL[report.kind]})</Text>
            <Text style={s.body}>{report.text}</Text>
          </View>
          {!!error && <View accessibilityLiveRegion="polite" style={s.notice}><Text style={s.body}>{error}</Text></View>}
          <Btn label={T.reportSend} onPress={send} disabled={!reason || sending} />
        </>
      )}
      <Btn kind="sub" label={T.back} onPress={onBack} />
    </Page>
  );
}

function SavedList({ items, onOpen, onRemove, onBack }) {
  return (
    <Page>
      <Text style={s.h1}>{T.savedTitle}</Text>
      <Text style={s.note}>{T.savedNote}</Text>
      {!items.length && <Text style={s.body}>{T.savedEmpty}</Text>}
      {items.map((x) => (
        <View key={x.id} style={s.card}>
          <Pressable accessibilityRole="button" onPress={() => onOpen(x)} style={s.savedOpen}>
            <Text style={s.h2}>{x.title}</Text>
            <Text style={s.note}>{new Date(x.at).toLocaleString("ja-JP")} ・ {TONES[x.tone] || ""}</Text>
          </Pressable>
          <Btn kind="sub" label={T.remove} onPress={() => Alert.alert(T.removeTitle, T.removeBody, [{ text: T.cancel, style: "cancel" }, { text: T.remove, style: "destructive", onPress: () => onRemove(x.id) }])} />
        </View>
      ))}
      <Btn kind="sub" label={T.back} onPress={onBack} />
    </Page>
  );
}

function Settings({ pur, consent, onWithdraw, onConsent, onBought, onBack }) {
  return (
    <Page>
      <Text style={s.h1}>{T.settings}</Text>
      <View style={s.card}>
        <Text style={s.h2}>{T.planTitle}</Text>
        <Text style={s.body}>{fmt(T.planBody, { paid: PAID_PER_DAY, free: FREE_PER_DAY })}</Text>
        {pur.pro ? <Text style={s.body}>{T.isMember}</Text>
          : pur.ready ? (
            <>
              {pur.has("monthly") && <Btn label={fmt(T.buyMonthly, { price: pur.price("monthly") })} onPress={async () => { if (await pur.buy("monthly")) onBought(); }} disabled={pur.busy} />}
              {pur.has("yearly") && <Btn label={fmt(T.buyYearly, { price: pur.price("yearly") })} onPress={async () => { if (await pur.buy("yearly")) onBought(); }} disabled={pur.busy} />}
            </>
          ) : pur.loadFailed ? (
            <>
              <Text style={s.body}>{T.planLoadFailed}</Text>
              <Btn kind="sub" label={T.reload} onPress={pur.reload} />
            </>
          ) : <Text style={s.note}>{T.comingSoon}</Text>}
        <Text style={s.note}>{Platform.OS === "android" ? T.autoRenewAndroid : T.autoRenewIos}</Text>
        {pur.can && <Btn kind="sub" label={T.restore} onPress={async () => { if (await pur.restore()) onBought(); }} disabled={pur.busy} />}
        <Btn kind="sub" label={T.manage} onPress={() => Linking.openURL(manageUrl(Platform.OS))} />
        {!!pur.msg && <Text style={s.note}>{T[pur.msg]}</Text>}
        <Links />
      </View>
      {consent ? <Btn kind="sub" label={T.consentWithdraw} onPress={onWithdraw} /> : <Btn kind="sub" label={T.consentAgain} onPress={onConsent} />}
      <Text style={s.note}>{fmt(T.contact, { mail: CONTACT_MAIL })}</Text>
      <Text style={s.note}>{T.company}</Text>
      <Btn kind="sub" label={T.back} onPress={onBack} />
    </Page>
  );
}

export default function App() {
  return <SafeAreaProvider><StatusBar style="dark" /><Main /></SafeAreaProvider>;
}

function Main() {
  const [screen, setScreen] = useState("loading");
  const [consent, setConsent] = useState(false);
  const [deviceId, setDeviceId] = useState(null);
  const [status, setStatus] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [tone, setTone] = useState("gentle");
  const [message, setMessage] = useState("");
  // さっきつくった文 { result, input, title, tone, removed, removedList, savedId }。入力の画面にもどっても残す(input は「入力にあれば許す」の判定にだけ使い、保存しない)
  const [last, setLast] = useState(null);
  const [opened, setOpened] = useState(null); // 「保存した文」から開いた文
  const busy = useRef(false); // つくっている途中(二度押しで2回送らない)
  const req = useRef({ id: "", key: "" }); // いまの依頼の番号と中身
  const [report, setReport] = useState(null); // 報告しようとしている文 { kind, text }
  const [saveError, setSaveError] = useState(false);
  const [items, setItems] = useState([]);
  const [asking, setAsking] = useState(false); // 個人の情報らしいものがあり、送ってよいか聞いているところ
  const pur = usePurchases(deviceId);

  useEffect(() => { (async () => {
    const id = await getDeviceId(); setDeviceId(id);
    const agreed = await loadConsent(); setConsent(agreed);
    setItems(await loadSaved());
    setScreen(agreed ? "home" : "consent");
    setStatus(await fetchStatus(id)); // 電波が悪くても画面は先に出す
  })(); }, []);

  const refresh = useCallback(async () => { if (deviceId) setStatus(await fetchStatus(deviceId)); }, [deviceId]);
  const inputIssues = useMemo(() => findIssues(Object.keys(INPUT_LIMITS).map((k) => form[k]).join("\n")), [form]);

  const personal = useMemo(() => findPersonal(Object.keys(INPUT_LIMITS).map((k) => form[k]).join("\n")), [form]);
  useEffect(() => { setAsking(false); }, [form]);

  const make = async (sure) => {
    if (!consent) { setScreen("consent"); return; }
    if (personal.length && sure !== true) { setAsking(true); return; }
    if (busy.current) return;
    busy.current = true;
    setAsking(false);
    setMessage(""); setScreen("making");
    const key = JSON.stringify([tone, form]);
    if (req.current.key !== key) req.current = { id: newRequestId(), key };
    const out = await generate({ consent, deviceId, requestId: req.current.id, tone, form });
    busy.current = false;
    if (!RETRY_SAME.includes(out.error)) req.current = { id: "", key: "" };
    else refresh();
    if (out.status) setStatus(out.status);
    if (!out.ok) { setMessage(ERROR_TEXT[out.error] || ERROR_TEXT.server_error); setScreen("home"); return; }
    setLast({ result: out.result, input: Object.keys(INPUT_LIMITS).map((k) => form[k]).join("\n"), title: form.name.trim(), tone, removed: out.removed || 0, removedList: out.removedList || [], savedId: null });
    setOpened(null); setScreen("result");
  };

  // 保存した文を書きかえたら、そのまま保存し直す(このスマホの中だけ)
  const keep = (id, r) => updateItem(id, r).then((x) => { setItems(x); setSaveError(false); }).catch(() => setSaveError(true));
  const setResultAndKeep = (r) => {
    if (opened) { setOpened({ ...opened, result: r }); keep(opened.id, r); return; }
    setLast({ ...last, result: r });
    if (last.savedId) keep(last.savedId, r);
  };
  const saveLast = async () => {
    try { const x = await saveItem({ title: last.title, tone: last.tone, result: last.result }); setItems(x); setLast((v) => ({ ...v, savedId: x[0].id })); setSaveError(false); }
    catch { setSaveError(true); }
  };
  const cur = opened || last;

  // Android の「戻る」ボタン
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      const to = backTo(screen, { opened: !!opened, asking });
      if (to === null) return false; // 最初の画面だけ、アプリを閉じる
      if (to === "closeAsk") setAsking(false); else if (to !== "stay") setScreen(to);
      return true;
    });
    return () => sub.remove();
  }, [screen, opened, asking]);

  if (screen === "loading") return <SafeAreaView style={s.root}><ActivityIndicator style={{ marginTop: 80 }} color={C.main} /></SafeAreaView>;

  const left = status ? fmt(status.paid ? T.leftPaid : T.leftFree, { n: status.left, max: status.paid ? PAID_PER_DAY : FREE_PER_DAY }) : "";

  return (
    <SafeAreaView style={s.root}>
      {screen === "consent" && (
        <Consent onAgree={async () => { await saveConsent(true); setConsent(true); setScreen("home"); }} onLater={() => setScreen("home")} />
      )}
      {screen === "home" && (
        <Page>
          <Text style={s.title}>{T.appName}</Text>
          <Text style={s.body}>{T.tagline}</Text>
          <Text style={s.note}>{T.homeLead}</Text>
          {!!message && <View accessibilityLiveRegion="polite" style={s.notice}><Text style={s.body}>{message}</Text></View>}
          {FORM.map((f) => (
            <View key={f.key}>
              <Text style={s.label}>{f.label}({(form[f.key] || "").length}/{INPUT_LIMITS[f.key]})</Text>
              <TextInput style={s.input} accessibilityLabel={f.label} value={form[f.key]} placeholder={f.ph} multiline={f.lines > 1} maxLength={INPUT_LIMITS[f.key]}
                onChangeText={(v) => setForm({ ...form, [f.key]: v })} />
              {f.key === "season" && <Text style={s.note}>{T.seasonNote}</Text>}
            </View>
          ))}
          <Text style={s.note}>{T.personalNote}</Text>
          {inputIssues.length > 0 && (
            <View style={s.card}>
              <Text style={[s.h3, { color: C.caution }]}>{T.inputWarnTitle}</Text>
              <Text style={s.note}>{T.inputWarnBody}</Text>
              <Issues issues={inputIssues.map((x) => ({ ...x, field: "input" }))} onReplace={(x, alt) => {
                const k = Object.keys(INPUT_LIMITS).find((key) => String(form[key]).includes(x.word));
                if (k) setForm({ ...form, [k]: replaceWord(form[k], { word: x.word }, alt).slice(0, INPUT_LIMITS[k]) });
              }} />
            </View>
          )}
          <Text style={s.h3}>{T.categoryLabel}</Text>
          <Chips items={CATEGORIES} value={form.category} onChange={(k) => setForm({ ...form, category: k })} />
          <Text style={s.h3}>{T.toneLabel}</Text>
          <Chips items={TONES} value={tone} onChange={setTone} />
          {!!left && <Text style={s.note}>{left}</Text>}
          {!!left && <Text style={s.note}>{T.resetNote}</Text>}
          <Text style={s.note}>{T.sendNote}</Text>
          {asking ? (
            <View accessibilityLiveRegion="polite" style={s.notice}>
              <Text style={s.body}>{fmt(T.personalStop, { words: [...new Set(personal.map((x) => `${x.label}「${x.word}」`))].join("、") })}</Text>
              <View style={{ gap: 10, marginTop: 10 }}>
                <Btn kind="sub" label={T.personalFix} onPress={() => setAsking(false)} />
                <Btn label={T.personalGo} onPress={() => make(true)} />
              </View>
            </View>
          ) : <Btn label={T.make} onPress={make} disabled={!form.name.trim()} />}
          {!!last && <Btn kind="sub" label={T.backToResult} onPress={() => { setOpened(null); setScreen("result"); }} />}
          <View style={s.row}>
            <View style={{ flex: 1 }}><Btn kind="sub" label={T.toSaved} onPress={() => setScreen("saved")} /></View>
            <View style={{ flex: 1 }}><Btn kind="sub" label={T.settings} onPress={() => setScreen("settings")} /></View>
          </View>
          <Links />
        </Page>
      )}
      {screen === "making" && (
        <View style={[s.page, { alignItems: "center" }]}><ActivityIndicator size="large" color={C.main} /><Text style={s.body}>{T.making}</Text></View>
      )}
      {screen === "result" && cur && (
        <Result removed={cur.removed || 0} removedList={cur.removedList || []} result={cur.result} setResult={setResultAndKeep} inputText={cur.input || ""} saved={!!opened || !!last?.savedId}
          saveError={saveError} onReport={(kind, text) => { if (!text.trim()) return; setReport({ kind, text: text.slice(0, REPORT_MAX) }); setScreen("report"); }} onSave={opened ? null : saveLast} onBack={() => setScreen(opened ? "saved" : "home")} />
      )}
      {screen === "report" && report && <Report report={report} deviceId={deviceId} onBack={() => setScreen("result")} />}
      {screen === "saved" && (
        <SavedList items={items} onBack={() => setScreen("home")} onRemove={async (id) => {
            try { setItems(await deleteItem(id)); } catch { return; }
            if (last?.savedId === id) setLast({ ...last, savedId: null }); // 消した文は「保存した」扱いをやめる
          }}
          onOpen={(x) => { setOpened({ id: x.id, result: x.result }); setScreen("result"); }} />
      )}
      {screen === "settings" && (
        <Settings pur={pur} consent={consent} onBought={refresh}
          onWithdraw={async () => { await saveConsent(false); setConsent(false); }}
          onConsent={() => setScreen("consent")} onBack={() => setScreen("home")} />
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  page: { padding: 20, paddingBottom: 48, gap: 12 },
  title: { fontSize: 30, fontWeight: "800", color: C.main, marginTop: 8 },
  h1: { fontSize: 24, fontWeight: "800", color: C.ink },
  h2: { fontSize: 18, fontWeight: "700", color: C.ink },
  h3: { fontSize: 16, fontWeight: "700", color: C.ink, marginTop: 4 },
  label: { fontSize: 13, color: C.sub, marginBottom: 4 },
  body: { fontSize: 16, lineHeight: 24, color: C.ink },
  note: { fontSize: 13, lineHeight: 19, color: C.sub },
  card: { backgroundColor: "#fff", borderRadius: 12, padding: 16, gap: 8, borderWidth: 1, borderColor: C.line },
  notice: { backgroundColor: "#FFF1D6", borderRadius: 12, padding: 14, borderWidth: 1, borderColor: C.caution },
  input: { backgroundColor: "#fff", borderWidth: 1, borderColor: C.line, borderRadius: 10, padding: 12, fontSize: 16, color: C.ink, minHeight: 48, textAlignVertical: "top" },
  issue: { borderLeftWidth: 4, paddingLeft: 10, gap: 4 },
  issueHead: { fontSize: 14, fontWeight: "700" },
  alt: { minHeight: 48, maxWidth: "100%", justifyContent: "center", borderWidth: 1, borderColor: C.main, borderRadius: 16, paddingVertical: 6, paddingHorizontal: 12, backgroundColor: "#fff" },
  altText: { color: C.main, fontSize: 14 },
  btn: { minHeight: 48, justifyContent: "center", borderRadius: 12, paddingVertical: 14, paddingHorizontal: 16, alignItems: "center" },
  btnMain: { backgroundColor: C.main },
  btnSub: { backgroundColor: "#fff", borderWidth: 1, borderColor: C.main },
  btnMainText: { textAlign: "center", color: "#fff", fontSize: 17, fontWeight: "700" },
  btnSubText: { textAlign: "center", color: C.main, fontSize: 16, fontWeight: "600" },
  row: { flexDirection: "row", gap: 10 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" },
  chip: { minHeight: 48, maxWidth: "100%", justifyContent: "center", borderWidth: 1, borderColor: C.main, borderRadius: 20, paddingVertical: 8, paddingHorizontal: 14, backgroundColor: "#fff" },
  chipOn: { backgroundColor: C.main },
  chipText: { fontSize: 15, color: C.main },
  links: { flexDirection: "row", flexWrap: "wrap", gap: 16, justifyContent: "center", marginTop: 8 },
  linkBox: { minHeight: 48, justifyContent: "center" },
  savedOpen: { minHeight: 48, justifyContent: "center" },
  link: { color: C.sub, textDecorationLine: "underline", fontSize: 13 },
});
