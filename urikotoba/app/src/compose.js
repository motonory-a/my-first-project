// できあがった文の組み立て(コピー・共有する文、欄の書きかえ)。画面(App.js)とテストの両方がここを使う。
import { T } from "./texts.js";

// 1種類ぶんの、AIがつくった文(お店の注意書きは入らない)
export const bodyText = (result, kind) => {
  const r = result?.[kind] || {};
  if (kind === "instagram") return [r.text, (r.hashtags || []).filter(Boolean).join(" ")].filter(Boolean).join("\n\n");
  if (kind === "pop") return [r.headline, r.body].filter(Boolean).join("\n");
  if (kind === "line") return r.text || "";
  return [r.title, r.body].filter(Boolean).join("\n\n");
};

// 1種類ぶんの、コピー・共有する文。お店が書いた注意書き(result.note)を、1字も変えずに下へ付ける
export const kindText = (result, kind) => {
  const body = bodyText(result, kind), note = String(result?.note ?? "");
  return body && note.trim() ? `${body}\n\n${T.noteHead}\n${note}` : body;
};

// 欄の文を書きかえた結果を返す(元の結果は変えない。ハッシュタグは空白で区切って並びに戻す)
// ハッシュタグは打っている途中の空白(次のタグを打つための空白)を消さないよう、空の要素も残す。コピーするときに空は除く。
export const setField = (result, kind, field, value) => ({
  ...result, [kind]: { ...result?.[kind], [field]: field === "hashtags" ? String(value).split(/\s+/) : value },
});
