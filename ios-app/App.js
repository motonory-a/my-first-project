// 魂の系統鑑定(iPhone・Android)リュウライド株式会社
// サーバーなし。計算も保存も、全部スマホの中だけで行う。
// 鑑定の計算と文章は、サイト(my-first-project/index.html)から写した src/engine.js をそのまま使う(書き換えない)。
import React, { useEffect, useMemo, useState } from "react";
import { AppState, BackHandler, Platform, View, Text, Pressable, ScrollView, TextInput, Linking, StyleSheet, Switch, Alert, Modal } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Image } from "expo-image";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  SOULS, SOUL_GROUPS, EL_COLOR, STANCE_COLOR, STANCE_NOTE, soulIndexOf, soulMatch, matchTrio, matchMessage,
  fortune, YEAR_READ, MONTH_READ, PY_ACTION, STAR_LUCKY, CATS, MALE_TEXT, COLORS, STONES, KAN_STONE,
  sanmei, sunSign, SIGNS, planetAt, JUP, SAT, maya, DEEP_TXT, shukuOf, shukuRel, SHUKU_REL,
} from "./src/engine.js";
import Portrait from "./src/Portrait";
import { exportCard, iosSave } from "./src/exportCard";
import { suggest, swap, saved, stock, addDesign, matchCard } from "./src/bracelet.js";
import { BUST, THUMB } from "./src/images.js";
import { validBirth, todayCard, luckyDaysOf } from "./src/daily.js";
import { askPermission, reschedule, cancelAll } from "./src/notify.js";
import { createJournal } from "./src/journal.js";
import { watchClock } from "./src/scheduler.js";
import legal from "./src/legal.json";
import { previousScreen, storeInfo } from "./src/platform.js";
import { usePurchases, MANAGE_URL } from "./src/purchases.js";
import { canSeeDeep, canAddMatch, calendarLocked } from "./src/access.js";
import {
  APP_NAME, COMPANY, COMPANY_URL, PRIVACY_URL, SHOP_URL, LINE_URL, DISCLAIMER, DISCLAIMER_SHORT,
  NOTIF_PERMISSION_NOTE, PASS_FEATURES, DEEP_FEATURES, FREE_MATCH_LIMIT, PRODUCTS,
} from "./src/texts.js";

const navy = "#1B1F4B", gold = "#C9993F", ink = "#3A2238", muted = "#66505F", paper = "#FBF6F7", line = "#ECDDE6", rose = "#6E2E5E";
const { terms: TERMS_URL, termsLabel, privacy: PRIVACY_SUMMARY, note: SUBSCRIPTION_NOTE } = storeInfo(Platform.OS);
const KEY = "tamashii.v1";
const CONSENT_V = 1;
const DEFAULT_PREFS = { morning: true, luckyEve: false, hour: 7, minute: 30 };
const TIMES = [[6, 30], [7, 30], [8, 30], [12, 0], [21, 0]];
const hm = (h, m) => `${h}:${String(m).padStart(2, "0")}`;
const open = (u) => Linking.openURL(u).catch(() => {});

// サイトの gtext と同じ(性別が「男性」のときだけ言い回しを置き換える)
const gtext = (h, gender) => (gender === "m" ? MALE_TEXT.reduce((a, [f, t]) => a.split(f).join(t), h) : h);
const stars = (n) => "★".repeat(n) + "☆".repeat(5 - n);
const KIND = { best: "相性ぴったり", good: "心地よい仲間", spark: "刺激をくれる相手" };

// ---------- 小さな部品 ----------
const H = ({ children, style }) => <Text accessibilityRole="header" style={[s.h, style]}>{children}</Text>;
const P = ({ children, style }) => <Text style={[s.p, style]}>{children}</Text>;
const Small = ({ children, style }) => <Text style={[s.small, style]}>{children}</Text>;
const Card = ({ children, style }) => <View style={[s.card, style]}>{children}</View>;
function confirmRemoval(title, message, remove) {
  if (Platform.OS === "web") {
    if (globalThis.confirm?.(title + "\n" + message)) remove();
    return;
  }
  Alert.alert(title, message, [
    { text: "やめる", style: "cancel" },
    { text: "消す", style: "destructive", onPress: remove },
  ]);
}

function LegalLink({ section }) {
  const [visible, show] = useState(false);
  const title = section === "terms" ? "アプリ利用規約" : "個人情報の取り扱い";
  return <>
    <Pressable accessibilityRole="button" style={s.hit} onPress={() => show(true)}><Text style={s.link}>{title} / English</Text></Pressable>
    <Modal visible={visible} animationType="slide" onRequestClose={() => show(false)}>
      <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
        <ScrollView contentContainerStyle={s.wrap}>
          {legal[section].map((line,i) => <P key={i}>{line}</P>)}
          <Btn kind="sub" onPress={() => open(COMPANY_URL)}>運営会社 / Contact</Btn>
        </ScrollView>
        <Btn onPress={() => show(false)}>閉じる / Close</Btn>
      </SafeAreaView>
    </Modal>
  </>;
}

function Btn({ children, onPress, kind = "main", disabled }) {
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
      style={({ pressed }) => [s.btn, { minWidth: 48, minHeight: 48 }, kind === "main" ? s.btnMain : kind === "line" ? s.btnLine : s.btnSub, (pressed || disabled) && { opacity: 0.55 }]}>
      <Text style={[s.btnT, kind === "sub" && { color: rose }]}>{children}</Text>
    </Pressable>
  );
}
const Note = () => <Small style={s.center}>{DISCLAIMER_SHORT}{DISCLAIMER}</Small>;

// ---------- 保存(スマホの中だけ) ----------
async function loadState() {
  const raw = await AsyncStorage.getItem(KEY);
  const data = raw == null ? {} : JSON.parse(raw);
  if (!data || typeof data !== "object" || Array.isArray(data)) throw Error("invalid state");
  return { ...data, prefs: { ...DEFAULT_PREFS, ...data.prefs }, friends: data.friends || [] };
}

// ---------- 生年月日の入力 ----------
function BirthInput({ value, onChange }) {
  const [y, setY] = useState(value ? value.slice(0, 4) : "");
  const [m, setM] = useState(value ? String(+value.slice(5, 7)) : "");
  const [d, setD] = useState(value ? String(+value.slice(8, 10)) : "");
  useEffect(() => { onChange(validBirth(y, m, d)); }, [y, m, d]);
  const f = (v, set, ph, unit, max) => (
    <TextInput value={v} onChangeText={(t) => set(t.replace(/[^0-9]/g, "").slice(0, max))} placeholder={ph}
      keyboardType="number-pad" style={[s.input, s.dateField, { flex: max }]} accessibilityLabel={unit} />
  );
  return (
    <View style={s.dateRow}>
      {f(y, setY, "1990", "年", 4)}<Text style={s.p}>年</Text>
      {f(m, setM, "1", "月", 2)}<Text style={s.p}>月</Text>
      {f(d, setD, "1", "日", 2)}<Text style={s.p}>日</Text>
    </View>
  );
}
function GenderSel({ value, onChange }) {
  return (
    <View style={s.row}>
      {[["f", "女性"], ["m", "男性"], ["x", "答えない"]].map(([k, t]) => (
        <Pressable key={k} onPress={() => onChange(k)} accessibilityRole="button" accessibilityState={{ selected: value === k }}
          style={[s.chip, value === k && s.chipOn]}><Text style={[s.chipT, value === k && { color: "#fff" }]}>{t}</Text></Pressable>
      ))}
    </View>
  );
}

// ---------- 1. はじめに(同意) ----------
function Welcome({ st, onDone }) {
  const [birth, setBirth] = useState(st.birth || null);
  const [gender, setGender] = useState(st.gender || "x");
  const [ok, setOk] = useState(false);
  const [t, setT] = useState([st.prefs?.hour ?? 7, st.prefs?.minute ?? 30]);
  return (
    <ScrollView contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
      <Text style={s.latin}>Soul Roots</Text>
      <H style={{ fontSize: 26 }}>{APP_NAME}</H>
      <P style={s.center}>生年月日から、あなたの魂の系統を94種の中から読み解きます。</P>
      <Card>
        <Text style={s.label}>生年月日</Text>
        <BirthInput value={birth} onChange={setBirth} />
        <Text style={[s.label, { marginTop: 14 }]}>性別(文章の言い回しが少し変わります)</Text>
        <GenderSel value={gender} onChange={setGender} />
        <Text style={[s.label, { marginTop: 14 }]}>「今日のひとこと」を届ける時刻</Text>
        <View style={s.row}>
          {TIMES.map(([h, m]) => (
            <Pressable key={hm(h, m)} onPress={() => setT([h, m])} style={[s.chip, t[0] === h && t[1] === m && s.chipOn]}>
              <Text style={[s.chipT, t[0] === h && t[1] === m && { color: "#fff" }]}>{hm(h, m)}</Text>
            </Pressable>
          ))}
        </View>
        <Small>{NOTIF_PERMISSION_NOTE}</Small>
      </Card>
      <Card style={{ backgroundColor: "#FFF8EC" }}>
        <Text style={s.label}>はじめにお読みください</Text>
        <P>{DISCLAIMER}</P>
        {PRIVACY_SUMMARY.map((x) => <Small key={x}>・{x}</Small>)}
        <LegalLink section="terms" />
        <LegalLink section="privacy" />
        <Pressable style={s.hit} onPress={() => open(PRIVACY_URL)}><Text style={s.link}>プライバシーポリシーを読む</Text></Pressable>
        <Pressable onPress={() => setOk(!ok)} accessibilityRole="checkbox" accessibilityState={{ checked: ok }} style={[s.row, { minHeight: 48, marginTop: 10 }]}>
          <View style={[s.box, ok && s.boxOn]}>{ok ? <Text style={{ color: "#fff" }}>✓</Text> : null}</View>
          <Text style={[s.p, { flex: 1 }]}>楽しみとしての内容であること、プライバシーポリシーに同意します</Text>
        </Pressable>
      </Card>
      <Btn disabled={!birth || !ok} onPress={() => onDone({ birth, gender, consent: { v: CONSENT_V, at: Date.now() }, prefs: { ...DEFAULT_PREFS, ...(st.prefs || {}), hour: t[0], minute: t[1] } })}>
        {!birth ? "生年月日を入れてください" : !ok ? "同意にチェックしてください" : "鑑定する"}
      </Btn>
    </ScrollView>
  );
}

// ---------- 2. 今日(ホーム) ----------
function Today({ st, go, onNotif }) {
  const idx = soulIndexOf(st.birth), soul = SOULS[idx];
  const card = todayCard(st.birth, new Date());
  const LD = luckyDaysOf(st.birth, new Date());
  return (
    <ScrollView contentContainerStyle={s.wrap}>
      <Text style={s.latin}>Today</Text>
      <H>今日のひとこと</H>
      <Card style={{ alignItems: "center" }}>
        <Image source={THUMB[idx]} style={s.thumbBig} contentFit="cover" accessibilityLabel={`${soul.name}のイメージ`} />
        <Text style={s.soulName}>{soul.name}</Text>
        <P style={s.center}>{card.lead}</P>
        <P style={[s.center, { fontSize: 17 }]}>{card.hint}</P>
        {card.lucky ? <Text style={s.lucky}>{card.luckyText}</Text> : null}
      </Card>
      <Card>
        <Text style={s.label}>今日の石</Text>
        <P>{card.stone.name}</P>
        <Text style={[s.label, { marginTop: 10 }]}>今月のラッキーデー</Text>
        <P>{LD.days.length ? LD.days.map((d) => `${LD.month}/${d}`).join("・") : "今月はありません"}</P>
      </Card>
      {!st.notifAsked ? (
        <Card style={{ backgroundColor: "#FFF8EC" }}>
          <P>毎朝 {hm(st.prefs.hour, st.prefs.minute)} に「今日のひとこと」をお届けできます。</P>
          <Small>{NOTIF_PERMISSION_NOTE}</Small>
          <Btn onPress={onNotif}>お知らせを受け取る</Btn>
        </Card>
      ) : null}
      <Btn kind="sub" onPress={() => go("result")}>鑑定結果をくわしく見る</Btn>
      <Btn kind="sub" onPress={() => go("calendar")}>開運カレンダー</Btn>
      <Small style={s.center}>{DISCLAIMER_SHORT}</Small>
    </ScrollView>
  );
}

// ---------- 3. 鑑定結果(サイトの結果画面と同じ中身) ----------
function SoulBlock({ idx, gender }) {
  const SO = SOULS[idx], col = EL_COLOR[SO.el];
  const g = (t) => gtext(t, gender);
  return (
    <View>
      <Card style={{ alignItems: "center", borderColor: col }}>
        <Image source={BUST[idx]} style={s.bust} contentFit="cover" accessibilityLabel={`${SO.name}のイメージ`} />
        <View style={s.row}>
          <Text style={[s.badge, { backgroundColor: navy }]}>{SO.g}</Text>
          <Text style={[s.badge, { backgroundColor: STANCE_COLOR[SO.stance] }]}>{SO.stance}</Text>
          <Text style={[s.badge, { backgroundColor: col }]}>{SO.el}の属性</Text>
        </View>
        <Text style={s.soulName}>{SO.name}</Text>
        <Small>{SO.en}</Small>
        <P style={s.center}>{g(SO.trait)}</P>
        {SO.akki ? <Small>アッキーの「ニギハヤヒと俺日記」に登場</Small> : null}
      </Card>
      <Card>
        <Text style={s.label}>分類</Text><P>{SO.sub}</P>
        <Text style={s.label}>出身・伝承</Text><P>{SO.origin}</P>
        <Text style={s.label}>立場</Text><P>{SO.stance}({STANCE_NOTE[SO.stance]})</P>
        <P style={{ marginTop: 8 }}>{g(SO.text)}</P>
        <P><Text style={{ fontWeight: "700" }}>地球での使命：</Text>{g(SO.mission)}</P>
        <P><Text style={{ fontWeight: "700" }}>守護石：</Text>{STONES[SO.stone].name}</P>
      </Card>
    </View>
  );
}
function Result({ st, go }) {
  const idx = soulIndexOf(st.birth), SO = SOULS[idx];
  const now = new Date();
  const F = fortune(st.birth, now); F.birth = st.birth;
  const Y = YEAR_READ[F.yearPal.k], L = STAR_LUCKY[F.hon], LD = luckyDaysOf(st.birth, now), M = matchTrio(SO);
  const g = (t) => gtext(t, st.gender);
  return (
    <ScrollView contentContainerStyle={s.wrap}>
      <Text style={s.latin}>Your Soul</Text>
      <H>あなたの魂の系統は？</H>
      <SoulBlock idx={idx} gender={st.gender} />
      <H style={{ marginTop: 18 }}>あなたと縁のある魂</H>
      <Small style={s.center}>あなたのまわりにも、こんな魂の人がいるかもしれません。思い当たる人はいますか？</Small>
      {M.map((x) => {
        const j = SOULS.indexOf(x.b);
        return (
          <Card key={x.kind}>
            <Text style={s.kind}>{KIND[x.kind]}</Text>
            <View style={s.row}>
              <Image source={THUMB[j]} style={s.thumb} contentFit="cover" />
              <View style={{ flex: 1 }}><Small>{x.b.g}</Small><Text style={s.b}>{x.b.name}</Text></View>
              <Text style={s.b}>相性 {x.s}%</Text>
            </View>
            <P><Text style={{ fontStyle: "italic" }}>こんな人：</Text>{g(x.b.text.split("。").slice(1).join("。"))}</P>
            <Small>{x.b.stance}・守護石は{STONES[x.b.stone].name}</Small>
          </Card>
        );
      })}
      <H style={{ marginTop: 18 }}>{F.kigakuYear}年の流れ</H>
      <Card>
        <Small>{F.kigakuYear} KEYWORD</Small>
        <Text style={s.soulName}>「{Y.kw}」</Text>
        <P style={s.center}>{g(Y.catch)}</P>
        <P>{g(Y.text)}</P>
        <P>数秘術でみると、今年は{F.pyInfo[0]}。{F.pyInfo[1]}です。</P>
        {CATS.map((c, i) => (
          <View key={c} style={{ marginTop: 8 }}>
            <Text style={s.b}>{g(c)}　<Text style={{ color: gold }}>{stars(Y.sc[i])}</Text></Text>
            <P>{g(Y.cat[i])}</P>
          </View>
        ))}
        <Small>LUCKY COLOR：{F.colors.map((c) => COLORS.find((z) => z[0] === c)?.[1]).join("・")}</Small>
      </Card>
      <H style={{ marginTop: 18 }}>これから3か月</H>
      <Card>
        {F.months.map((m, i) => {
          const R = MONTH_READ[m.palace.k];
          return (
            <View key={m.label} style={{ marginBottom: 10 }}>
              <Text style={s.b}>{m.label}　{m.palace.theme}　<Text style={{ color: gold }}>{stars(R[0])}</Text></Text>
              <P>{g(R[1])}</P>
              {i === 0 && LD.days.length ? <Small>ラッキーデー：{LD.days.map((d) => LD.month + "/" + d).join("・")}</Small> : null}
            </View>
          );
        })}
      </Card>
      <H style={{ marginTop: 18 }}>ラッキーアイテム</H>
      <Card>
        <P>LUCKY ITEM：{g(L.item)}</P>
        <P>LUCKY FOOD：{g(L.food)}</P>
        <P>LUCKY SPOT：{g(L.spot)}</P>
        <P>LUCKY NUMBER：{L.num}</P>
        <P>LUCKY ACTION：{g(L.action)}／{g(PY_ACTION[F.py])}</P>
      </Card>
      <Card style={{ backgroundColor: "#FFF8EC" }}>
        <Text style={s.label}>アッキーより</Text>
        <P>{F.honName}のあなたへ。{g(Y.msg)}</P>
      </Card>
      <Small style={s.center}>数秘術と九星気学をもとにした、お楽しみの読み解きです。</Small>
      <Btn onPress={() => go("deep")}>魂の設計図(くわしい読み解き)</Btn>
      <Btn kind="sub" onPress={() => go("stone")}>あなたの石とブレスレット</Btn>
      <Note />
    </ScrollView>
  );
}

// ---------- 魂の設計図(有料:買い切り、または深掘りパス) サイトの deepHTML と同じ中身 ----------
function Deep({ st, own, go }) {
  if (!canSeeDeep(own)) return <Locked kind="deep" go={go} />;
  const [y, m, d] = st.birth.split("-").map(Number), now = new Date();
  const S1 = sanmei(st.birth, now), si = sunSign(m, d), J = planetAt(JUP, now), Sa = planetAt(SAT, now), M = maya(st.birth);
  const jh = (J.sign - si + 12) % 12, sh = (Sa.sign - si + 12) % 12;
  const nx = (p) => (p.next ? `(${p.next[0].slice(0, 4)}年${+p.next[0].slice(5, 7)}月ごろ${SIGNS[p.next[1]][0]}へ移ります)` : "");
  const Read = ({ x }) => (
    <View>
      <P>{x[0]}</P><P style={{ color: rose }}>{x[1]}</P>
      <P><Text style={s.b}>毎日の過ごし方</Text>{"\n"}{x[2]}</P>
      <View style={s.akki}><Text style={s.b}>アッキーより</Text><P>「{x[3]}」</P></View>
    </View>
  );
  const gs = KAN_STONE[S1.kan];
  return (
    <ScrollView contentContainerStyle={s.wrap}>
      <Text style={s.latin}>Soul Blueprint</Text>
      <H>魂の設計図</H>
      <Small style={s.center}>算命学・西洋占星術・マヤ暦で、生まれ持った設計図を読み解きます</Small>
      <Card>
        <Small>算命学</Small><Text style={s.soulName}>本質は「{S1.nikkan[0]}」</Text>
        <Small>日干支：{S1.day}・年干支：{S1.year}</Small>
        <Read x={DEEP_TXT.kan[S1.kan]} />
        <P><Text style={s.b}>生まれ日の守護石：</Text>{STONES[gs[0]].name}{"\n"}日干「{S1.kan}」がもつ「{gs[1]}」のエネルギーと響き合う石です。</P>
        <Text style={s.b}>{S1.tcs.k}天中殺</Text>
        <Read x={DEEP_TXT.tcs[S1.tcs.k]} />
        <P>天中殺は、新しいことを無理に広げるより、今あるものを整えたり学んだりするのに向く時期といわれます。{S1.nowTcs ? `${S1.tcsYears.join("年・")}年が、ちょうど天中殺の時期にあたります。` : `次の天中殺の年は${S1.tcsYears.join("年・")}年です。`}(各年とも節分の翌日から1年間)</P>
        <Small>毎年の天中殺の月：{S1.tcs.m[0]}月上旬〜{S1.tcs.m[1]}月上旬ごろ</Small>
      </Card>
      <Card>
        <Small>西洋占星術</Small><Text style={s.soulName}>太陽星座は「{SIGNS[si][0]}」</Text>
        <Read x={DEEP_TXT.sign[SIGNS[si][0]]} />
        <Text style={s.b}>いまの木星は{SIGNS[J.sign][0]}</Text><Small>伸びやすい分野 {nx(J)}</Small>
        <Read x={DEEP_TXT.jup[jh]} />
        <Text style={s.b}>いまの土星は{SIGNS[Sa.sign][0]}</Text><Small>じっくり向き合うテーマ {nx(Sa)}</Small>
        <Read x={DEEP_TXT.sat[sh]} />
        <Small>星座の境目の日に生まれた方は、生まれ年によって前後の星座になることがあります。</Small>
      </Card>
      <Card>
        <Small>マヤ暦</Small><Text style={s.soulName}>KIN {M.kin}「{M.seal[0]}」</Text>
        <Small>太陽の紋章：{M.seal[0]}({M.seal[1]})・音：{M.tone} {M.toneName}・ウェイブスペル：{M.wave[0]}</Small>
        <Read x={DEEP_TXT.seal[M.seal[0]]} />
        <Text style={s.b}>音 {M.tone}</Text>
        <P>{DEEP_TXT.tone[M.tone - 1][0]}</P><P style={{ color: rose }}>{DEEP_TXT.tone[M.tone - 1][1]}</P>
        <Text style={s.b}>ウェイブスペル「{M.wave[0]}」</Text>
        <Small>人生の大きな流れを表す紋章です</Small>
        <P>{DEEP_TXT.seal[M.wave[0]][0]}</P>
      </Card>
      <Small style={s.center}>算命学・西洋占星術・マヤ暦をもとにした、お楽しみの読み解きです。</Small>
      <Note />
    </ScrollView>
  );
}

// ---------- 4. 相性(無料は1人まで。それ以上は深掘りパス) ----------
// 共有する範囲はこのカード1枚。相手の登録データは受け取らない。
function ShareCard({ first, second }) {
  const card = React.useRef(null);
  const [ready, setReady] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const data = matchCard(first, second);
  const send = async (save) => {
    if (busy) return;
    setBusy(true);
    setError(false);
    try { await exportCard(card, save); }
    catch (e) { if (e?.name !== "AbortError") setError(true); }
    finally { setBusy(false); }
  };
  const disabled = busy || !ready.first || !ready.second;
  return (
    <View>
      <View ref={card} collapsable={false} style={s.card}>
        <Text style={s.latin}>Soul Match</Text>
        <Text style={s.label}>魂の系統鑑定</Text>
        {[["first",first],["second",second]].map(([key,id]) => (
          <View key={key} style={s.row}>
            <Image style={s.thumb} source={THUMB[id]} contentFit="cover"
              onLoad={() => setReady(v => ({ ...v, [key]: true }))}
              onError={() => setError(true)} />
            <Text style={[s.b,{flex:1}]}>{data[key]}</Text>
          </View>
        ))}
        <Text style={s.soulName}>相性 {data.score}%</Text>
        <P>{data.message}</P>
      </View>
      <Small>画像に呼び名や生年月日は入りません。</Small>
      {iosSave && <Small>保存するときは「ファイルに保存」を選んでください。</Small>}
      {error && <Small>画像を用意できませんでした。もう一度お試しください。</Small>}
      <Btn kind="sub" disabled={disabled} onPress={() => send(true)}>画像を保存</Btn>
      <Btn disabled={disabled} onPress={() => send(false)}>画像を共有</Btn>
    </View>
  );
}

function MatchImage({first,second}) {
  const [show,setShow] = useState(false);
  return (
    <View>
      <Btn kind="sub" onPress={() => setShow(!show)}>{show ? "画像を閉じる" : "相性を1枚の画像にする"}</Btn>
      {show && <ShareCard first={first} second={second} />}
    </View>
  );
}

function Match({ st, setSt, own, go }) {
  const me = SOULS[soulIndexOf(st.birth)];
  const [name, setName] = useState("");
  const [birth, setBirth] = useState(null);
  const [key, setKey] = useState(0);
  const friends = st.friends || [];
  const canAdd = canAddMatch(own, friends.length);
  const add = () => {
    if (!birth) return;
    setSt({ ...st, friends: [...friends, { name: name.trim() || `登録${friends.length + 1}`, birth }] }, () => {
      setName(""); setBirth(null); setKey(key + 1);
    });
  };
  const del = (i) => confirmRemoval("消しますか？", `${friends[i].name}さんの登録を消します。`,
    () => setSt({ ...st, friends: friends.filter((_, k) => k !== i) }));
  return (
    <ScrollView contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
      <Text style={s.latin}>Soul Match</Text>
      <H>相性</H>
      <Small style={s.center}>友だちや家族の生年月日は、このスマホの中だけに保存します。</Small>
      {friends.map((f, i) => {
        const j = soulIndexOf(f.birth), b = SOULS[j], sc = soulMatch(me, b);
        const rel = shukuRel(shukuOf(st.birth), shukuOf(f.birth)), R = SHUKU_REL[rel];
        return (
          <Card key={f.name + i}>
            <View style={s.row}>
              <Image source={THUMB[j]} style={s.thumb} contentFit="cover" />
              <View style={{ flex: 1 }}><Text style={s.b}>{f.name}さん</Text><Small>{b.g}・{b.name}</Small></View>
              <Text style={s.soulName}>{sc}%</Text>
            </View>
            <P>{matchMessage(sc)}</P>
            <MatchImage first={soulIndexOf(st.birth)} second={j} />
            {R ? <View><Text style={s.b}>{R[0]}</Text><P>{R[1]}</P></View> : null}
            <Pressable style={s.hit} onPress={() => del(i)}><Text style={s.link}>登録を消す</Text></Pressable>
          </Card>
        );
      })}
      {canAdd ? (
        <Card>
          <Text style={s.label}>相手のよび名(なくても大丈夫です)</Text>
          <TextInput value={name} onChangeText={setName} placeholder="例:ママ" style={s.input} maxLength={12} />
          <Text style={[s.label, { marginTop: 10 }]}>相手の生年月日</Text>
          <BirthInput key={key} value={null} onChange={setBirth} />
          <Btn disabled={!birth} onPress={add}>相性を見る</Btn>
        </Card>
      ) : (
        <Card style={{ backgroundColor: "#FFF8EC" }}>
          <P>無料で見られる相性は{FREE_MATCH_LIMIT}人までです。深掘りパスで、人数の制限がなくなります。</P>
          <Btn onPress={() => go("paywall")}>深掘りパスを見る</Btn>
        </Card>
      )}
      <Small style={s.center}>{DISCLAIMER_SHORT}</Small>
    </ScrollView>
  );
}

// ---------- 5. 94の図鑑 ----------
function Zukan({ st }) {
  const mine = soulIndexOf(st.birth);
  const met = new Set([mine, ...(st.friends || []).map((f) => soulIndexOf(f.birth))]);
  const [sel, setSel] = useState(null);
  return (
    <ScrollView contentContainerStyle={s.wrap}>
      <Text style={s.latin}>Soul Atlas</Text>
      <H>94の図鑑</H>
      <P style={s.center}>出会った系統 {met.size} / {SOULS.length}</P>
      {SOUL_GROUPS.map((g) => (
        <View key={g}>
          <Text style={[s.b, { marginTop: 14 }]}>{g}({SOULS.filter((x) => x.g === g).length}種)</Text>
          <View style={s.grid}>
            {SOULS.map((x, i) => (x.g !== g ? null : (
              <Pressable key={x.name} onPress={() => setSel(i)} style={s.cell} accessibilityRole="button" accessibilityLabel={x.name}>
                <Image source={THUMB[i]} style={[s.thumb, !met.has(i) && { opacity: 0.45 }]} contentFit="cover" />
                <Text style={s.cellT} numberOfLines={2}>{met.has(i) ? "● " : ""}{x.name}</Text>
              </Pressable>
            )))}
          </View>
        </View>
      ))}
      <Modal visible={sel !== null} animationType="slide" onRequestClose={() => setSel(null)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
          <ScrollView contentContainerStyle={s.wrap}>
            {sel !== null ? <SoulBlock idx={sel} gender={st.gender} /> : null}
            <Btn kind="sub" onPress={() => setSel(null)}>閉じる</Btn>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </ScrollView>
  );
}

// ---------- 6. 開運カレンダー(今月は無料、来月以降は深掘りパス) ----------
function Calendar({ st, own, go }) {
  const now = new Date();
  const months = Array.from({ length: 12 }, (_, i) => new Date(now.getFullYear(), now.getMonth() + i, 1));
  return (
    <ScrollView contentContainerStyle={s.wrap}>
      <Text style={s.latin}>Lucky Calendar</Text>
      <H>開運カレンダー</H>
      {months.map((m, i) => {
        const LD = luckyDaysOf(st.birth, m);
        const locked = calendarLocked(own, i);
        return (
          <Card key={i}>
            <Text style={s.b}>{m.getFullYear()}年{m.getMonth() + 1}月</Text>
            {locked ? <Small>深掘りパスで見られます</Small> : <P>ラッキーデー：{LD.days.length ? LD.days.map((d) => `${LD.month}/${d}`).join("・") : "なし"}</P>}
          </Card>
        );
      })}
      {!own.pass ? <Btn onPress={() => go("paywall")}>深掘りパスを見る</Btn> : null}
      <Small style={s.center}>{DISCLAIMER_SHORT}</Small>
    </ScrollView>
  );
}

// ---------- 7. 石とブレスレット ----------
function Stone({ st, setSt }) {
  const SO = SOULS[soulIndexOf(st.birth)];
  const scroll = React.useRef(null);
  const previewY = React.useRef(0);
  const choices = useMemo(() => suggest(st.birth, st.gender), [st.birth,st.gender]);
  const [design, setDesign] = useState(choices[2]);
  const [slot, setSlot] = useState(0);
  const [remove, setRemove] = useState(null);
  const list = saved(st.bracelets);
  const names = d => d.ids.map(id => STONES[id].name).join("・");
  const store = fn => {
    setSt(prev => ({ ...prev, bracelets: fn(saved(prev.bracelets)) }), () => setRemove(null));
  };
  const preview = d => {
    setDesign(d);
    scroll.current?.scrollTo({y:previewY.current,animated:false});
  };
  const select = d => {
    preview(d);
    setSlot(0);
    setRemove(null);
  };
  return (
    <ScrollView ref={scroll} contentContainerStyle={s.wrap}>
      <Text style={s.latin}>Stones</Text>
      <H>あなたの石とブレスレット</H>
      <Card>
        <Text style={s.label}>守護石</Text>
        <P>{STONES[SO.stone].name}</P>
        <Small>天然石の意味は一般に言われているもので、効果を約束するものではありません。</Small>
      </Card>
      <View style={s.card} onLayout={e => { previewY.current = e.nativeEvent.layout.y; }}>
        <Text style={s.b}>似合う石を組み合わせる</Text>
        <Small>デザイン見本はヒマラヤ水晶・オニキス・アマゾナイト・北投石の4種です。お店の在庫や注文とは連動しません。</Small>
        <View accessible accessibilityLabel={names(design)} pointerEvents="none"
          style={{width:"100%", aspectRatio:1}}>
          <Portrait design={design} />
        </View>
        <Small>{names(design)}</Small>
        <Small>配列を選ぶ</Small>
        <View style={s.row}>
          {choices.map((item,i) => (
            <Btn key={i} kind={design.variant===item.variant ? "main" : "sub"}
              onPress={() => preview({...item,ids:design.ids})}>{i+1}</Btn>
          ))}
        </View>
        <Text style={s.label}>入れ替える場所</Text>
        {design.ids.map((id,i) => (
          <Btn key={i} kind={slot===i ? "main" : "sub"} onPress={() => setSlot(i)}>
            {i+1}　{STONES[id].name}
          </Btn>
        ))}
        <Small>{STONES[design.ids[slot]].name} と入れ替える石を選んでください。</Small>
        <View style={s.row}>
          {stock.filter(id => id!==design.ids[slot]).map(id => (
            <Btn key={id} kind="sub" onPress={() => preview(swap(design,slot,id))}>{STONES[id].name}</Btn>
          ))}
        </View>
        <Btn kind="sub" onPress={() => select(choices[2])}>最初の組み合わせに戻す</Btn>
        <Btn disabled={list.length>=3} onPress={() => store(v=>addDesign(v,design))}>
          {list.length>=3 ? "保存は3つまでです" : "この組み合わせを保存"}
        </Btn>
      </View>
      <Card>
        <Text style={s.b}>この端末に保存したもの（{list.length}/3）</Text>
        {list.map((item,i) => (
          <View key={i}>
            <P>{i+1}　{names(item)}（配列{item.variant+1}）</P>
            <Btn kind="sub" onPress={() => select(item)}>保存した姿を見る</Btn>
            {remove===i ? <>
              <Btn kind="sub" onPress={() => setRemove(null)}>やめる</Btn>
              <Btn onPress={() => store(v=>v.filter((_,j)=>j!==i))}>この組み合わせを消す</Btn>
            </> : <Btn kind="sub" onPress={() => setRemove(i)}>削除する</Btn>}
          </View>
        ))}
      </Card>
      <Card>
        <P>見本とは別に、現在の取り扱いは高次元SHOPでご確認ください。</P>
        <Btn onPress={() => open(SHOP_URL)}>高次元SHOPを開く</Btn>
      </Card>
    </ScrollView>
  );
}

// ---------- 有料の入口 ----------
function Locked({ kind, go }) {
  return (
    <ScrollView contentContainerStyle={s.wrap}>
      <H>{kind === "deep" ? "魂の設計図" : "深掘りパス"}</H>
      <Card>{(kind === "deep" ? DEEP_FEATURES : PASS_FEATURES).map((x) => <P key={x}>・{x}</P>)}</Card>
      <Btn onPress={() => go("paywall")}>くわしく見る</Btn>
    </ScrollView>
  );
}
function Paywall({ pur }) {
  return (
    <ScrollView contentContainerStyle={s.wrap}>
      <Text style={s.latin}>Premium</Text>
      <H>有料の機能</H>
      {pur.msg ? <Text accessibilityRole="alert" style={[s.p,s.center]}>{pur.msg}</Text> : null}
      <Small style={s.center}>鑑定結果・今年の流れ・今日のひとこと・図鑑は、ずっと無料です。</Small>
      <Card>
        <Text style={s.b}>深掘りパス</Text>
        {PASS_FEATURES.map((x) => <P key={x}>・{x}</P>)}
        <Btn disabled={!pur.available("monthly") || pur.busy || pur.own.pass} onPress={() => pur.buy("monthly")}>{PRODUCTS.monthly.label} {pur.price("monthly")}</Btn>
        <Btn disabled={!pur.available("yearly") || pur.busy || pur.own.pass} onPress={() => pur.buy("yearly")}>{PRODUCTS.yearly.label} {pur.price("yearly")}</Btn>
        <Small>{SUBSCRIPTION_NOTE}</Small>
      </Card>
      <Card>
        <Text style={s.b}>魂の設計図(買い切り)</Text>
        {DEEP_FEATURES.map((x) => <P key={x}>・{x}</P>)}
        <Btn disabled={!pur.available("deep") || pur.busy || pur.own.deep} onPress={() => pur.buy("deep")}>{PRODUCTS.deep.label} {pur.price("deep")}</Btn>
      </Card>
      {!pur.ready ? <Small style={s.center}>購入の準備中です。</Small> :
        !Object.keys(PRODUCTS).every(k => pur.pkgs[k]) ? <Small style={s.center}>購入できない商品があります。購入済みの内容は復元から確認できます。</Small> : null}
      {pur.ready && <Btn kind="sub" disabled={pur.busy} onPress={pur.retry}>購入内容を再確認</Btn>}
      <Btn kind="sub" disabled={!pur.ready || pur.busy} onPress={pur.restore}>購入を復元する</Btn>
      <View style={[s.row, { justifyContent: "center" }]}>
        <Pressable style={s.hit} onPress={() => open(TERMS_URL)}><Text style={s.link}>{termsLabel}</Text></Pressable>
        <Text style={s.small}>　</Text>
        <LegalLink section="terms" />
        <LegalLink section="privacy" />
        <Pressable style={s.hit} onPress={() => open(PRIVACY_URL)}><Text style={s.link}>プライバシーポリシー</Text></Pressable>
      </View>
    </ScrollView>
  );
}

// ---------- 8. 設定 ----------
function Settings({ st, setSt, pur, onReset, onNotif }) {
  const p = st.prefs;
  const setP = (x, done) => setSt((prev) => ({ ...prev, prefs: { ...prev.prefs, ...x } }), done);
  const [edit, setEdit] = useState(false);
  const [birth, setBirth] = useState(st.birth);
  return (
    <ScrollView contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
      <H>設定</H>
      <Card>
        <Text style={s.label}>お知らせ</Text>
        <Pressable style={[s.rowB, { minHeight: 48 }]} accessibilityRole="switch"
          accessibilityState={{ checked: p.morning }} onPress={() => {
            setP({ morning: !p.morning }, !p.morning ? onNotif : undefined);
          }}>
          <P style={{ flex: 1 }}>毎朝の「今日のひとこと」</P>
          <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Switch value={p.morning} accessible={false} />
          </View>
        </Pressable>
        <View style={s.row}>
          {TIMES.map(([h, m]) => (
            <Pressable key={hm(h, m)} onPress={() => setP({ hour: h, minute: m })} style={[s.chip, p.hour === h && p.minute === m && s.chipOn]}>
              <Text style={[s.chipT, p.hour === h && p.minute === m && { color: "#fff" }]}>{hm(h, m)}</Text>
            </Pressable>
          ))}
        </View>
        <Pressable style={[s.rowB, { minHeight: 48 }]} accessibilityRole="switch"
          accessibilityState={{ checked: p.luckyEve }} onPress={() => {
            setP({ luckyEve: !p.luckyEve }, !p.luckyEve ? onNotif : undefined);
          }}>
          <P style={{ flex: 1 }}>ラッキーデーの前日(夜8時)</P>
          <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Switch value={p.luckyEve} accessible={false} />
          </View>
        </Pressable>
        <Small>{NOTIF_PERMISSION_NOTE}</Small>
      </Card>
      <Card>
        <Text style={s.label}>あなたの情報</Text>
        {edit ? (
          <View>
            <BirthInput value={st.birth} onChange={setBirth} />
            <GenderSel value={st.gender} onChange={(g) => setSt({ ...st, gender: g })} />
            <Btn disabled={!birth} onPress={() => { setSt({ ...st, birth }, () => setEdit(false)); }}>保存する</Btn>
          </View>
        ) : (
          <View><P>生年月日：{st.birth}</P><Btn kind="sub" onPress={() => setEdit(true)}>生年月日・性別を変える</Btn></View>
        )}
        <Btn kind="sub" onPress={() => confirmRemoval("入力を全部消しますか？", "生年月日・登録した人・お知らせの予約を、このスマホから消します。保存した石の組み合わせも消えます。元には戻せません。定期購入は解約されません。", onReset)}>入力を全部消す</Btn>
      </Card>
      <Card>
        <Text style={s.label}>購入</Text>
        {pur.ready && <Btn kind="sub" disabled={pur.busy} onPress={pur.retry}>購入内容を再確認</Btn>}
        <Btn kind="sub" disabled={!pur.ready || pur.busy} onPress={pur.restore}>購入を復元する</Btn>
        <Btn kind="sub" onPress={() => open(MANAGE_URL)}>定期購入の確認・解約</Btn>
        {pur.msg ? <Small>{pur.msg}</Small> : null}
      </Card>
      <Card>
        <Text style={s.label}>このアプリについて</Text>
        <P>{DISCLAIMER}</P>
        {PRIVACY_SUMMARY.map((x) => <Small key={x}>・{x}</Small>)}
        <LegalLink section="terms" />
        <LegalLink section="privacy" />
        <Pressable style={s.hit} onPress={() => open(PRIVACY_URL)}><Text style={s.link}>プライバシーポリシー</Text></Pressable>
        <Pressable style={s.hit} onPress={() => open(TERMS_URL)}><Text style={s.link}>{termsLabel}</Text></Pressable>
        <Pressable style={s.hit} onPress={() => open(LINE_URL)}><Text style={s.link}>お問い合わせ(公式LINE)</Text></Pressable>
        <Pressable style={s.hit} onPress={() => open(COMPANY_URL)}><Text style={s.link}>運営：{COMPANY}</Text></Pressable>
      </Card>
    </ScrollView>
  );
}

// ---------- 全体 ----------
const TABS = [["today", "今日"], ["result", "鑑定"], ["match", "相性"], ["zukan", "図鑑"], ["settings", "設定"]];
export default function App() {
  const [st, setStRaw] = useState(null);
  const [screen, setScreen] = useState("today");
  const [back, setBack] = useState([]);
  const pur = usePurchases();
  const journal = React.useRef(null);
  const resetting = React.useRef(false);
  const [saving, setSaving] = useState(false);
  const [issue, setIssue] = useState(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [noticeFailed, setNoticeFailed] = useState(false);
  const [retryNotice, retry] = useState(0);
  const openState = async () => {
    setLoadFailed(false);
    try {
      const data = await loadState();
      journal.current = createJournal(AsyncStorage, KEY, data, setStRaw, setIssue, setSaving);
      setStRaw(data);
    } catch { setLoadFailed(true); }
  };
  useEffect(() => { void openState(); }, []);
  const setSt = (change, done) => journal.current.save(change, done);

  useEffect(() => {
    if (!st?.birth || !st.consent) return;
    let active = true;
    const rebuild = async () => {
      if (resetting.current) return;
      try {
        await reschedule(st.birth, st.prefs);
        if (active) setNoticeFailed(false);
      } catch { if (active && !resetting.current) setNoticeFailed(true); }
    };
    void rebuild();
    const stop = watchClock(AppState, rebuild);
    return () => { active = false; stop(); };
  }, [st?.birth, st?.prefs?.morning, st?.prefs?.luckyEve, st?.prefs?.hour,
    st?.prefs?.minute, !!st?.consent, st?.notifAt, retryNotice]);
  const go = (k) => { setBack([...back, screen]); setScreen(k); };
  const tab = (k) => {
    if (k === screen) return;
    if (Platform.OS === "android" && k !== "today") go(k);
    else { setBack([]); setScreen(k); }
  };
  const pop = () => {
    const prev = previousScreen(screen, back);
    if (!prev) return false;
    setBack(prev.back); setScreen(prev.screen);
    return true;
  };
  // React Native Modal handles back via onRequestClose before BackHandler.
  useEffect(() => {
    if (Platform.OS !== "android") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", pop);
    return () => sub.remove();
  }, [screen, back]);
  const onNotif = async () => {
    const owner = journal.current;
    await askPermission().catch(() => false);
    if (owner === journal.current && !resetting.current) {
      setSt(p => ({ ...p, notifAsked: true, notifAt: Date.now() }));
    }
  };
  const onReset = () => {
    const empty = { prefs: DEFAULT_PREFS, friends: [] };
    return journal.current.reset(async () => {
      resetting.current = true;
      await cancelAll();
    }, empty, () => {
      journal.current = createJournal(AsyncStorage, KEY, empty, setStRaw, setIssue, setSaving);
      resetting.current = false;
      setNoticeFailed(false);
      setBack([]); setScreen("today");
    });
  };
  if (!st) return loadFailed ? <View style={s.wrap}>
    <P>記録を読み込めませんでした。上書きせずにもう一度確認します。</P>
    <Btn onPress={openState}>読み込みを再試行</Btn>
  </View> : null;
  const agreed = st.birth && st.consent?.v === CONSENT_V;
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: paper }} edges={["top", "left", "right"]}>
        <StatusBar style="dark" />
        {issue ? <View style={s.card} accessibilityRole="alert">
          <P>{issue}</P>
          <Btn disabled={saving} onPress={() => journal.current.retry()}>再試行</Btn>
          <Btn kind="sub" disabled={saving} onPress={() => {
            journal.current.dismiss();
            if (resetting.current && !saving) { resetting.current = false; retry(n => n + 1); }
          }}>やめる</Btn>
        </View> : noticeFailed ? <View style={s.card} accessibilityRole="alert">
          <P>お知らせの予約が完了していません。</P>
          <Btn onPress={() => retry(n => n + 1)}>予約を再試行</Btn>
        </View> : null}
        <View style={{flex:1}} pointerEvents={saving || issue ? "none" : "auto"}
          accessibilityElementsHidden={!!issue} importantForAccessibility={issue ? "no-hide-descendants" : "auto"}>
        {!agreed ? (
          <Welcome st={st} onDone={(v) => { setSt({ ...st, ...v }, () => setScreen("today")); }} />
        ) : (
          <View style={{ flex: 1 }}>
            {back.length ? <Pressable onPress={pop} style={s.back}><Text style={s.link}>‹ もどる</Text></Pressable> : null}
            <View style={{ flex: 1 }}>
              {screen === "today" && <Today st={st} go={go} onNotif={onNotif} />}
              {screen === "result" && <Result st={st} go={go} />}
              {screen === "deep" && <Deep st={st} own={pur.own} go={go} />}
              {screen === "match" && <Match st={st} setSt={setSt} own={pur.own} go={go} />}
              {screen === "zukan" && <Zukan st={st} />}
              {screen === "calendar" && <Calendar st={st} own={pur.own} go={go} />}
              {screen === "stone" && <Stone st={st} setSt={setSt} />}
              {screen === "paywall" && <Paywall pur={pur} />}
              {screen === "settings" && <Settings st={st} setSt={setSt} pur={pur} onReset={onReset} onNotif={onNotif} />}
            </View>
            <SafeAreaView edges={["bottom"]} style={s.tabs}>
              {TABS.map(([k, t]) => (
                <Pressable key={k} onPress={() => tab(k)} style={s.tab} accessibilityRole="tab" accessibilityState={{ selected: screen === k }}>
                  <Text style={[s.tabT, screen === k && { color: gold, fontWeight: "700" }]}>{t}</Text>
                </Pressable>
              ))}
            </SafeAreaView>
          </View>
        )}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 18, paddingBottom: 60, gap: 10 },
  latin: { color: gold, fontSize: 22, textAlign: "center", fontStyle: "italic" },
  h: { fontSize: 22, fontWeight: "700", color: rose, textAlign: "center" },
  p: { fontSize: 15, lineHeight: 26, color: ink },
  small: { fontSize: 12.5, lineHeight: 20, color: muted },
  b: { fontSize: 15, fontWeight: "700", color: ink },
  center: { textAlign: "center" },
  label: { fontSize: 13, fontWeight: "700", color: muted, marginBottom: 4 },
  hit: { minWidth: 48, minHeight: 48, justifyContent: "center" },
  link: { color: rose, textDecorationLine: "underline", fontSize: 14, paddingVertical: 6 },
  card: { backgroundColor: "#fff", borderRadius: 16, borderWidth: 1, borderColor: line, padding: 16, gap: 6 },
  row: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6 },
  rowB: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  dateRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  dateField: { paddingHorizontal: 4, textAlign: "center", minWidth: 48 },
  input: { minHeight: 48, borderWidth: 1, borderColor: line, borderRadius: 10, padding: 10, fontSize: 17, backgroundColor: "#fff", color: ink },
  chip: { minWidth: 48, minHeight: 48, justifyContent: "center", borderWidth: 1, borderColor: line, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14, backgroundColor: "#fff" },
  chipOn: { backgroundColor: navy, borderColor: navy },
  chipT: { color: ink, fontSize: 14 },
  box: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: navy, alignItems: "center", justifyContent: "center" },
  boxOn: { backgroundColor: navy },
  btn: { minHeight: 48, justifyContent: "center", borderRadius: 999, paddingVertical: 15, paddingHorizontal: 18, alignItems: "center", marginTop: 6 },
  btnMain: { backgroundColor: navy },
  btnLine: { backgroundColor: "#06C755" },
  btnSub: { backgroundColor: "#fff", borderWidth: 1, borderColor: rose },
  btnT: { color: "#fff", fontSize: 16, fontWeight: "700" },
  soulName: { fontSize: 22, fontWeight: "700", color: ink, textAlign: "center" },
  bust: { width: 240, height: 320, borderRadius: 14 },
  thumbBig: { width: 150, height: 150, borderRadius: 75 },
  thumb: { width: 56, height: 56, borderRadius: 28 },
  badge: { color: "#fff", fontSize: 12, paddingVertical: 3, paddingHorizontal: 10, borderRadius: 999, overflow: "hidden" },
  lucky: { color: gold, fontWeight: "700", textAlign: "center", marginTop: 6 },
  kind: { color: gold, fontWeight: "700" },
  akki: { backgroundColor: "#FFF8EC", borderRadius: 12, padding: 10, marginBottom: 8 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 6 },
  cell: { width: "30%", alignItems: "center" },
  cellT: { fontSize: 11.5, color: ink, textAlign: "center" },
  back: { minHeight: 48, justifyContent: "center", paddingHorizontal: 16, paddingTop: 4 },
  tabs: { flexDirection: "row", borderTopWidth: 1, borderColor: line, backgroundColor: "#fff" },
  tab: { minHeight: 48, justifyContent: "center", flex: 1, alignItems: "center", paddingVertical: 12 },
  tabT: { color: muted, fontSize: 14 },
});
