// 画面の部品と色・形(おみくじとお守りの画面で共通に使う)
import React from "react";
import { Pressable, Text, StyleSheet } from "react-native";

export const C = { red: "#B7282E", paper: "#F7F1E3", ink: "#222222", sub: "#6B5E4B", gold: "#C9A227", line: "#E2D6BF" };

export function Btn({ label, onPress, kind = "main", disabled }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled}
      style={[s.btn, kind === "main" ? s.btnMain : s.btnSub, disabled && { opacity: 0.4 }]}>
      <Text style={kind === "main" ? s.btnMainText : s.btnSubText}>{label}</Text>
    </Pressable>
  );
}

export const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.paper },
  page: { padding: 20, paddingBottom: 48, gap: 12 },
  title: { fontSize: 30, fontWeight: "800", color: C.red, marginTop: 8 },
  h1: { fontSize: 24, fontWeight: "800", color: C.ink },
  h2: { fontSize: 18, fontWeight: "700", color: C.ink, marginTop: 4 },
  h3: { fontSize: 16, fontWeight: "700", color: C.red },
  label: { fontSize: 13, color: C.sub },
  big: { fontSize: 56, fontWeight: "800", color: C.red },
  body: { fontSize: 16, lineHeight: 24, color: C.ink },
  note: { fontSize: 13, lineHeight: 19, color: C.sub },
  card: { backgroundColor: "#fff", borderRadius: 12, padding: 16, gap: 6, borderWidth: 1, borderColor: C.line },
  notice: { backgroundColor: "#FFF4D6", borderRadius: 12, padding: 14, borderWidth: 1, borderColor: C.gold },
  btn: { minHeight: 48, justifyContent: "center", borderRadius: 12, paddingVertical: 15, paddingHorizontal: 16, alignItems: "center" },
  btnMain: { backgroundColor: C.red },
  btnSub: { backgroundColor: "#fff", borderWidth: 1, borderColor: C.red },
  btnMainText: { color: "#fff", fontSize: 17, fontWeight: "700" },
  btnSubText: { color: C.red, fontSize: 16, fontWeight: "600" },
  rung: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 8 },
  rungOn: { backgroundColor: C.red },
  rungKanji: { fontSize: 18, fontWeight: "700", width: 64, color: C.ink },
  rungName: { fontSize: 14, color: C.sub, flex: 1 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { borderWidth: 1, borderColor: C.red, borderRadius: 20, paddingVertical: 8, paddingHorizontal: 14, backgroundColor: "#fff" },
  chipOn: { backgroundColor: C.red },
  chipText: { fontSize: 16, color: C.red },
  links: { flexDirection: "row", gap: 20, justifyContent: "center", marginTop: 8 },
  link: { color: C.sub, textDecorationLine: "underline", fontSize: 14 },
});
