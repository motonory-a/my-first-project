// できた文が、アプリの外(コピー・共有)へ出る前の、ただ1つの通り道。
// ・危ない言葉が見つかったかどうかに関係なく、いつも確認を見せる。確認で見せた文と同じ文しか出せない(passText)
// ・赤い文(使わないほうがよい言い切り)は、機械が勝手に消さない。1つずつ「外す」か「残す」を人が決めるまで、出せない
//   (勝手に消すと注意書きまで消え、確認だけで通すと押し慣れて素通りするため)
import { FIELDS, findIssues, fieldValue, pieces } from "./checker.js";
import { bodyText, kindText, setField } from "./compose.js";
import { unproven, manyItems } from "./facts.js";
import { ASK_EACH } from "./config.js";

// 確認で見せる中身。keep:「残す」と決めた赤い文 / yes:「本当」を押した文 / each:まだ「本当」を押していない、体に関わる文
export function lookOver(result, kind, { input = "", name = "", keep = [], yes = [], askEach = ASK_EACH } = {}) {
  const facts = { input: `${input}\n${result?.note ?? ""}`, name };
  const fields = FIELDS[kind].map((field) => ({ field, value: fieldValue(result, kind, field), tags: field === "hashtags" }));
  const red = fields.flatMap(({ field, value, tags }) => {
    const bad = findIssues(value).filter((x) => x.level === "ng");
    return pieces(value, tags).filter((p) => bad.some((x) => x.index < p.end && x.index + x.word.length > p.start))
      .map((p) => ({ field, start: p.start, end: p.end, text: p.text.trim(), reason: bad.find((x) => x.index < p.end && x.index + x.word.length > p.start).reason }));
  }).filter((x) => !keep.includes(x.text));
  const other = (xs) => xs.filter((x) => !red.some((r) => r.text === x.text));
  // ハッシュタグは1行にまとめる(名前は、いちばん大事な物を付ける)
  const line = (xs) => (xs.length ? [{ text: xs.map((x) => x.text).join(" "), label: (xs.find((x) => x.label !== "other") || xs[0]).label }] : []);
  const list = fields.flatMap(({ value, tags }) => (tags ? line(other(pieces(value, true).flatMap((p) => unproven(p.text, facts)))) : other(unproven(value, facts))));
  const each = list.filter((x) => askEach.includes(x.label) && !yes.includes(x.text) && !keep.includes(x.text));
  return { kind, text: kindText(result, kind), red, list, each, many: manyItems(input.trim() ? input : bodyText(result, kind)) };
}

// 外へ出してよい文。確認(seen)を見せていない・そのあと文が変わった・赤い文が決まっていない・体に関わる文の「本当」が残っている、のどれかなら空
export const passText = (result, seen) => (seen && !seen.red.length && !seen.each.length && seen.text === kindText(result, seen.kind) ? seen.text : "");

// 赤い文を1つだけ外す(本人が押したときだけ使う)
export function dropSentence(result, kind, { field, start, end }) {
  const v = fieldValue(result, kind, field);
  return setField(result, kind, field, (v.slice(0, start) + v.slice(end)).replace(/\n{3,}/g, "\n\n").trim());
}
