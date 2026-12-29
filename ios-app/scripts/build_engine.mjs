// サイト(../index.html)の計算とデータを、アプリ用の部品 src/engine.js に写す。
// 手で書き写さず、サイトのコードをそのまま取り出すので、サイトと同じ答えになる。
// サイトの計算を直したら、このあと `node scripts/build_engine.mjs` を実行して engine.js を作り直す。
// (作り直し忘れは test/check_site_match.mjs が見つける)
import fs from "fs";
import {extract} from "./site_parts.mjs";
const ROOT = new URL("../", import.meta.url);
// アプリで使うもの(ここから芋づる式に、使っている部品も全部取り出す)
const WANT = [
  "SOULS", "SOUL_GROUPS", "SOUL_IMG", "SOUL_BUST", "EL_COLOR", "STANCE_COLOR", "STANCE_NOTE",
  "soulIndexOf", "soulMatch", "matchTrio", "bestMatches", "matchMessage",
  "fortune", "nextYearFortune", "luckyDays", "dayIndex",
  "YEAR_READ", "MONTH_READ", "PY_ACTION", "STAR_LUCKY", "CATS", "MALE_TEXT", "COLORS", "STAR_NAMES",
  "STONES", "KAN_STONE",
  "sanmei", "sunSign", "SIGNS", "planetAt", "JUP", "SAT", "maya", "DEEP_TXT",
  "shukuOf", "shukuRel", "SHUKU", "SHUKU_REL",
];
const {body, nodes} = extract(WANT);
const exported = [...new Set(WANT)];
const out = `// このファイルは scripts/build_engine.mjs が サイトの index.html から自動で作ったものです。手で直さないでください。
// 元: my-first-project/index.html(${nodes.length}個の部品)
/* eslint-disable */
${body}
export { ${exported.join(", ")} };
`;
// ENGINE_OUT を指定すると、そこに書き出す(作り直し忘れの点検用)
fs.writeFileSync(process.env.ENGINE_OUT || new URL("src/engine.js", ROOT), out);
console.log(`src/engine.js を作りました(部品 ${nodes.length} 個、${Math.round(out.length / 1024)}KB)`);
