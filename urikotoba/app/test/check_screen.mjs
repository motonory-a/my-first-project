// 画面(App.js)を本当に動かして確かめる。 node test/check_screen.mjs
import { checker } from "./_root.mjs";
import { open } from "./_screen.mjs";
const { check, done } = checker();

try {
  const a = await open();
  await a.type(0, "いちごタルト"); await a.type(1, "予約は 090-1234-5678 まで");
  await a.tap("文をつくる");
  check("電話番号が入っていると、「文をつくる」を押しても送らない", a.sent.length === 0, `(${a.sent.length}回送った)`);
  check("何が見つかったかを画面で見せる", /090-1234-5678/.test(a.text()) && !!a.find("もどって直す") && !!a.find("このままつくる"));
  if (a.find("もどって直す")) await a.tap("もどって直す");
  check("「もどって直す」では送らない", a.sent.length === 0);
  if (a.sent.length === 0) { await a.tap("文をつくる"); await a.tap("このままつくる"); }
  check("「このままつくる」を押すと、1回だけ送る", a.sent.length === 1, `(${a.sent.length}回)`);
  check("つくった文が画面に出る", !!(await a.until(() => /できあがった文/.test(a.text()))));
  a.close();
  const b = await open();
  await b.type(0, "いちごタルト"); await b.type(1, "朝摘みのいちごです"); await b.tap("文をつくる");
  check("個人の情報が無ければ、確認なしで1回送る", b.sent.length === 1, `(${b.sent.length}回)`);
  b.close();
} catch (e) { check("画面が最後まで動く", false, `\n    ${e.message}`); }
done();
