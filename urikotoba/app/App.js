// ウレコトバ
// 商品名・特徴・値段・お店の雰囲気を入れる → AIが販促の文を4種類つくる(Instagram・POP・LINE・ネットショップ)。
// AIは本当でないことを書くことがある。だから、機械が何か見つけたかどうかに関係なく、文を写す前にいつも確認を見せる(src/gate.js)。
// 入力をAIに送るのは、同意の画面で「同意してはじめる」を押した後だけ(Apple の決まり 5.1.2)。
import React, { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { ScrollView, View, Text, TextInput, Pressable, StyleSheet, ActivityIndicator, Linking, Alert, Share, BackHandler, Platform } from "react-native";
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import * as Clipboard from "expo-clipboard";
import { T, ERROR_TEXT, FORM, TONES, CATEGORIES, REPORT_REASONS, REPORT_MAX, REPORT_ERROR, KIND_LABEL, FIELD_LABEL, INPUT_LIMITS, fmt } from "./src/texts.js";
import { FIELDS, KINDS, checkResult, findIssues, replaceWord, fieldValue } from "./src/checker.js";
import { PRIVACY_URL, TERMS_URL, TOKUSHOHO_URL, CONTACT_MAIL, FREE_PER_DAY, PAID_PER_DAY, ASK_EACH, TAP_LOCK_MS } from "./src/config.js";
import { findPersonal } from "./src/personal.js";
import { getDeviceId, newRequestId, loadConsent, saveConsent } from "./src/device.js";
import { generate, fetchStatus, sendReport } from "./src/api.js";
import { loadSaved, saveItem, updateItem, deleteItem } from "./src/storage.js";
import { bodyText, setField } from "./src/compose.js";
import { lookOver, passText, dropSentence } from "./src/gate.js";
import { manageUrl } from "./src/billing.js";
import { backTo } from "./src/nav.js";
import { usePurchases } from "./src/purchases.js";

const C = { main: "#E8762B", ink: "#2B2622", sub: "#6E6259", bg: "#FFF8F1", line: "#F0DCCB", ng: "#C0392B", caution: "#B7791F" };
// 返事が届かなかった失敗。同じ内容で送り直すときは同じ番号を使い、回数を二重に数えない
const RETRY_SAME = ["offline", "timeout", "in_progress", "server_error"];
const EMPTY_FORM = { name: "", features: "", price: "", mood: "", season: "", category: "other", note: "" };

// 1画面ぶんの入れ物。下に、スマホの下の帯(戻る・ホームの印)の分の余白を足す
function Page({ children }) {
  const insets = useSafeAreaInsets();
  return <ScrollView contentContainerStyle={[s.page, { paddingBottom: 48 + insets.bottom }]} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>{children}</ScrollView>;
}

function Btn({ label, onPress, kind = "main", disabled, dim }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} onPress={onPress} disabled={disabled}
      style={[s.btn, kind === "main" ? s.btnMain : s.btnSub, (disabled || dim) && { opacity: 0.4 }]}>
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

// 見つかった危ない言葉と、言い換え候補(押すとその場で置き換わる)。赤い言葉は、言葉だけ替えると文がこわれるので、候補を出さない
function Issues({ issues, onReplace }) {
  return issues.map((x, i) => (
    <View key={`${x.field}-${x.index}-${i}`} style={[s.issue, { borderColor: x.level === "ng" ? C.ng : C.caution }]}>
      <Text style={[s.issueHead, { color: x.level === "ng" ? C.ng : C.caution }]}>
        「{x.word}」{x.level === "ng" ? T.issueNg : T.issueCaution}({x.law})
      </Text>
      <Text style={s.note}>{x.reason}</Text>
      <View style={s.grid}>
        {x.level === "ng" && <Text style={s.note}>{T.rewriteNg}</Text>}
        {x.level !== "ng" && x.alts.length > 0 && <Text style={s.note}>{T.replaceLabel}</Text>}
        {x.level !== "ng" && x.alts.map((a) => (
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

// 写す前の確認。いつも出る(何も見つからなくても出る)
function Gate({ how, seen, note, resting, onDrop, onKeep, onTrue, onGo, onBack }) {
  const others = seen.list.filter((x) => x.label === "other");
  return (
    <View accessibilityLiveRegion="polite" style={[s.notice, { gap: 8 }]}>
      <Text style={s.h3}>{T.gateTitle}</Text>
      {[T.gate1, T.gate2, T.gate3].map((x) => <Text key={x} style={s.body}>{x}</Text>)}
      {seen.many && <Text style={[s.h3, { color: C.caution }]}>{T.gatePairs}</Text>}
      {seen.red.length > 0 && <Text style={[s.h3, { color: C.ng }]}>{T.gateRed}</Text>}
      {seen.red.map((x) => (
        <View key={`${x.field}-${x.start}`} style={[s.issue, { borderColor: C.ng }]}>
          <Text style={s.body}>{x.text}</Text>
          <Text style={s.note}>{x.reason}</Text>
          <Btn kind="sub" label={T.redDrop} dim={resting} onPress={() => onDrop(x)} />
          <Btn kind="sub" label={T.redKeep} dim={resting} onPress={() => onKeep(x)} />
        </View>
      ))}
      <Text style={s.h3}>{seen.list.length ? T.gateList : T.gateListNone}</Text>
      {seen.each.length > 0 && <Text style={[s.h3, { color: C.caution }]}>{T.gateEach}</Text>}
      {seen.list.filter((x) => x.label !== "other").map((x, i) => (
        <View key={i} style={[s.issue, { borderColor: C.caution }]}>
          <Text style={s.note}>{T[`fact_${x.label}`]}</Text>
          <Text style={s.body}>{x.text}</Text>
          {ASK_EACH.includes(x.label) && (seen.each.includes(x) ? <Btn kind="sub" label={T.sayTrue} dim={resting} onPress={() => onTrue(x)} /> : <Text style={s.note}>{T.saidTrue}</Text>)}
        </View>
      ))}
      {others.length > 0 && <Text style={s.note}>{T.fact_other}</Text>}
      {others.map((x, i) => <Text key={i} style={s.note}>{x.text}</Text>)}
      <Text style={s.h3}>{note.trim() ? T.gateNote : T.gateNoNote}</Text>
      {!!note.trim() && <Text style={s.body}>{note}</Text>}
      <Btn label={how === "share" ? T.gateShare : T.gateCopy} onPress={onGo} dim={resting} disabled={seen.red.length > 0 || seen.each.length > 0 || !seen.text} />
      <Btn kind="sub" label={T.gateBack} onPress={onBack} />
    </View>
  );
}

// 文は、ふだんは選べない文字で見せる。欄にするのは「文を書きかえる」を押した間だけ(欄のままだと、キーボードのコピーなどで、確認を通らずに写せるため)。
// 欄にしている間も、長押しのメニューは出さない(contextMenuHidden)
// できあがった文(作った直後も、保存した文を開いたときも同じ画面)
function Result({ saveError, result, setResult, inputText, name, formNote, onSave, saved, onReport, onBack }) {
  const issues = useMemo(() => checkResult(result, inputText), [result, inputText]);
  const [msg, setMsg] = useState("");
  const [ask, setAsk] = useState(null); // 確認を出しているところ { kind, how }
  const [keep, setKeep] = useState({}); // 赤い文のうち「残す」と決めた物(種類ごと)
  const [yes, setYes] = useState([]); // 「本当」を押した文(同じ文は、ほかの種類では聞かない)
  const [editing, setEditing] = useState(null); // 書きかえている種類
  const edit = (r) => { setAsk(null); setResult(r); }; // 書きかえたら、確認はやり直し
  const start = (kind) => { setAsk(null); setEditing(kind); };
  // 二度押し止め:確認の中のボタンを1つ押したら、TAP_LOCK_MS のあいだ手が止まるまで、次を受け付けない(押すとボタンの場所がずれ、続けて押すと別のボタンに当たるため)
  const until = useRef(0), timer = useRef(null);
  const [resting, setResting] = useState(false);
  const rest = () => { until.current = Date.now() + TAP_LOCK_MS; clearTimeout(timer.current); setResting(TAP_LOCK_MS > 0); timer.current = setTimeout(() => setResting(false), TAP_LOCK_MS); };
  const once = (fn) => (...a) => { const early = Date.now() < until.current; rest(); if (!early) fn(...a); };
  useEffect(() => () => clearTimeout(timer.current), []);
  const openGate = (kind, how) => { rest(); setMsg(""); setEditing(null); setAsk({ kind, how }); };
  const seen = ask && lookOver(result, ask.kind, { input: inputText, name, keep: keep[ask.kind], yes });
  // 文がアプリの外へ出るのは、ここだけ
  const send = async () => {
    const text = passText(result, seen);
    if (!text) return;
    if (ask.how === "share") await Share.share({ message: text }).catch(() => {});
    else { await Clipboard.setStringAsync(text); setMsg(`${KIND_LABEL[ask.kind]}:${T.copied}`); }
    setAsk(null);
  };
  const replace = (kind) => (x, alt) => edit(setField(result, kind, x.field, replaceWord(fieldValue(result, kind, x.field), x, alt)));
  return (
    <Page>
      <Text style={s.h1}>{T.resultTitle}</Text>
      <Text style={s.note}>{T.editHint}</Text>
      {!!msg && <View accessibilityLiveRegion="polite" style={s.notice}><Text style={s.body}>{msg}</Text></View>}
      <View style={s.card}>
        <Text style={s.label}>{T.noteLabel}</Text>
        <TextInput style={s.input} multiline accessibilityLabel={T.noteLabel} value={result.note || ""} placeholder={T.notePh} onChangeText={(v) => edit({ ...result, note: v })} />
        <Text style={s.note}>{T.noteHint}</Text>
        {formNote !== null && (
          <View style={s.notice}>
            <Text style={s.body}>{T.noteDiffers}</Text>
            <Text style={s.body}>{formNote.trim() ? formNote : T.noteEmpty}</Text>
            <Btn kind="sub" label={T.noteUse} onPress={() => edit({ ...result, note: formNote })} />
          </View>
        )}
      </View>
      {KINDS.map((kind) => (
        <View key={kind} style={s.card}>
          <Text style={s.h2}>{KIND_LABEL[kind]}</Text>
          {FIELDS[kind].map((field) => (
            <View key={field}>
              {FIELDS[kind].length > 1 && <Text style={s.label}>{FIELD_LABEL[field]}</Text>}
              {editing === kind ? (
                <TextInput style={s.input} multiline contextMenuHidden accessibilityLabel={`${KIND_LABEL[kind]} ${FIELD_LABEL[field]}`} value={fieldValue(result, kind, field)}
                  onChangeText={(v) => edit(setField(result, kind, field, v))} />
              ) : <Text selectable={false} style={s.body}>{fieldValue(result, kind, field)}</Text>}
            </View>
          ))}
          <Btn kind="sub" label={editing === kind ? T.editDone : T.edit} onPress={() => (editing === kind ? setEditing(null) : start(kind))} />
          <Issues issues={issues[kind]} onReplace={replace(kind)} />
          <Text style={[s.note, { color: C.caution }]}>{T.always}</Text>
          {ask?.kind === kind ? (
            <Gate how={ask.how} seen={seen} note={result.note || ""} resting={resting} onGo={once(send)} onTrue={once((x) => setYes([...yes, x.text]))} onBack={() => setAsk(null)}
              onDrop={once((x) => setResult(dropSentence(result, kind, x)))} onKeep={once((x) => setKeep({ ...keep, [kind]: [...(keep[kind] || []), x.text] }))} />
          ) : (
            <View style={s.row}>
              <View style={{ flex: 1 }}><Btn kind="sub" label={T.copy} onPress={() => openGate(kind, "copy")} /></View>
              <View style={{ flex: 1 }}><Btn kind="sub" label={T.share} onPress={() => openGate(kind, "share")} /></View>
            </View>
          )}
          <Btn kind="sub" label={T.report} onPress={() => onReport(kind, bodyText(result, kind))} />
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

function Settings({ pur, paused, onCheck, consent, onWithdraw, onConsent, onBought, onBack }) {
  const [checking, setChecking] = useState(false);
  const [unknown, setUnknown] = useState(false);
  // 月の上限で止まっている間は売らない(買っても使えないため)。買う直前に、もう一度サーバーに確かめる。確かめられないときも売らない
  const buy = async (kind) => {
    setChecking(true); setUnknown(false);
    const st = await onCheck();
    setChecking(false);
    if (!st) { setUnknown(true); return; }
    if (st.paused) return;
    if (await pur.buy(kind)) onBought();
  };
  const locked = pur.busy || checking || paused;
  return (
    <Page>
      <Text style={s.h1}>{T.settings}</Text>
      <View style={s.card}>
        <Text style={s.h2}>{T.planTitle}</Text>
        <Text style={s.body}>{fmt(T.planBody, { paid: PAID_PER_DAY, free: FREE_PER_DAY })}</Text>
        <Text style={s.note}>{T.planLimit}</Text>
        {paused && <Text accessibilityLiveRegion="polite" style={[s.body, { color: C.caution }]}>{T.planPaused}</Text>}
        {unknown && <Text accessibilityLiveRegion="polite" style={[s.body, { color: C.caution }]}>{T.buyCheckFailed}</Text>}
        {pur.pro ? <Text style={s.body}>{T.isMember}</Text>
          : pur.ready ? (
            <>
              {pur.has("monthly") && <Btn label={fmt(T.buyMonthly, { price: pur.price("monthly") })} onPress={() => buy("monthly")} disabled={locked} />}
              {pur.has("yearly") && <Btn label={fmt(T.buyYearly, { price: pur.price("yearly") })} onPress={() => buy("yearly")} disabled={locked} />}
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
  // さっきつくった文 { result(note=注意書きも入る), input, title, tone, savedId }。入力の画面にもどっても残す(input は「入力にあれば許す」の判定にだけ使い、保存しない)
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

  const refresh = useCallback(async () => { const st = deviceId ? await fetchStatus(deviceId) : null; if (st) setStatus(st); return st; }, [deviceId]);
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
    setLast({ result: { ...out.result, note: form.note }, input: Object.keys(INPUT_LIMITS).map((k) => form[k]).join("\n"), title: form.name.trim(), tone, savedId: null });
    setOpened(null); setScreen("result");
  };

  // 保存した文を書きかえたら、そのまま保存し直す(このスマホの中だけ)
  const keep = (id, r) => updateItem(id, r).then((x) => { setItems(x); setSaveError(false); }).catch(() => setSaveError(true));
  const setResultAndKeep = (r) => {
    // 注意書きは、入力の画面と同じ物を持つ(作り直しても消えないように)。前に保存した別の商品の注意書きは、混ぜない
    const mine = !!last && (!opened || opened.id === last.savedId);
    if (mine && r.note !== cur.result.note && form.name.trim() === last.title) setForm((f) => ({ ...f, note: r.note }));
    if (opened) setOpened({ ...opened, result: r });
    if (mine) setLast({ ...last, result: r });
    const id = opened ? opened.id : last.savedId;
    if (id) keep(id, r);
  };
  const saveLast = async () => {
    try { const x = await saveItem({ title: last.title, tone: last.tone, result: last.result }); setItems(x); setLast((v) => ({ ...v, savedId: x[0].id })); setSaveError(false); }
    catch { setSaveError(true); }
  };
  const cur = opened || last;
  // 「さっきつくった文にもどる」:同じ商品なら、入力の画面で直した注意書きを付ける。空にしたときと、商品名が変わっているときは付けず(前の注意書きを消さないため)、違うことを画面で知らせる
  const backToLast = () => {
    setOpened(null); setScreen("result");
    if (!form.note.trim() || form.name.trim() !== last.title || form.note === (last.result.note || "")) return;
    const r = { ...last.result, note: form.note };
    setLast({ ...last, result: r });
    if (last.savedId) keep(last.savedId, r);
  };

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

  const left = status?.paused ? T.leftPaused : status ? fmt(status.paid ? T.leftPaid : T.leftFree, { n: status.left, max: status.paid ? PAID_PER_DAY : FREE_PER_DAY }) : "";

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
          <View>
            <Text style={s.label}>{T.noteLabel}</Text>
            <TextInput style={s.input} accessibilityLabel={T.noteLabel} value={form.note} placeholder={T.notePh} multiline onChangeText={(v) => setForm({ ...form, note: v })} />
            <Text style={s.note}>{T.noteHint}</Text>
          </View>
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
          {!!last && <Btn kind="sub" label={T.backToResult} onPress={backToLast} />}
          <View style={s.row}>
            <View style={{ flex: 1 }}><Btn kind="sub" label={T.toSaved} onPress={() => setScreen("saved")} /></View>
            <View style={{ flex: 1 }}><Btn kind="sub" label={T.settings} onPress={() => { refresh(); setScreen("settings"); }} /></View>
          </View>
          <Links />
        </Page>
      )}
      {screen === "making" && (
        <View style={[s.page, { alignItems: "center" }]}><ActivityIndicator size="large" color={C.main} /><Text style={s.body}>{T.making}</Text></View>
      )}
      {screen === "result" && cur && (
        <Result result={cur.result} name={cur.title} setResult={setResultAndKeep} inputText={cur.input || ""} saved={!!opened || !!last?.savedId}
          formNote={(opened ? opened.id === last?.savedId && form.name.trim() === last.title : true) && form.note !== (cur.result.note || "") ? form.note : null}
          saveError={saveError} onReport={(kind, text) => { if (!text.trim()) return; setReport({ kind, text: text.slice(0, REPORT_MAX) }); setScreen("report"); }} onSave={opened ? null : saveLast} onBack={() => setScreen(opened ? "saved" : "home")} />
      )}
      {screen === "report" && report && <Report report={report} deviceId={deviceId} onBack={() => setScreen("result")} />}
      {screen === "saved" && (
        <SavedList items={items} onBack={() => setScreen("home")} onRemove={async (id) => {
            try { setItems(await deleteItem(id)); } catch { return; }
            if (last?.savedId === id) setLast({ ...last, savedId: null }); // 消した文は「保存した」扱いをやめる
          }}
          onOpen={(x) => { setOpened({ id: x.id, result: x.result, title: x.title }); setScreen("result"); }} />
      )}
      {screen === "settings" && (
        <Settings pur={pur} paused={!!status?.paused} onCheck={refresh} consent={consent} onBought={refresh}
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
