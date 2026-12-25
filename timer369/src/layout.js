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

// 設定の行を2段にする「文字の大きさ」(これ以上なら、名前の下にボタンを置く)
export const BIG_TEXT = 1.4;

// 文の中のいちばん長い言葉が、途中で折れずに room(幅)へ収まるか。日本語は1文字 1.0、英数字は 0.52 で見積もる
export const wordsFit = (text, size, room) => text.split(" ").every((w) => [...w].reduce((a, c) => a + (c.charCodeAt(0) > 0x2fff ? 1 : 0.52), 0) * size <= room);
// 記録の画面で横に2つ並べたカードの、中の幅(画面の余白 20+20・間 12・カードの余白 16+16・線)
export const halfRoom = (width) => (width - 52) / 2 - 34;
