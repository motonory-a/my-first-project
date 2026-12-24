// 画面の大きさの計算(部品を使わない、ただの計算)。test/check_app_touch.mjs が確かめる。
export const TARGET = 48;   // 指で押す所の、縦と横のいちばん小さい大きさ
export const CLOCK = 76;    // 時計の数字のふつうの大きさ(DESIGN.md)
const SIDE = 48;            // 時計の画面の左右の余白の合計(24 + 24)

// 時計の数字の大きさ:スマホの「文字の大きさ」に合わせて大きくするが、1行に収まる所で止める。
// 数字1つの幅は、大きさの約 0.6 倍(少し余裕を見て 0.64)、「:」はその半分で見積もる。
export function clockSize(width, text, fontScale = 1) {
  const em = [...text].reduce((a, c) => a + (c === ":" ? 0.32 : 0.64), 0);
  return Math.min(CLOCK * fontScale, (width - SIDE) / em);
}
