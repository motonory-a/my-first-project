# みろく自習室(Miroku Study Room)

リュウライド株式会社の iPhone・Android アプリ。集中と休憩をくり返す勉強用の時計と、記録。記録はこのスマホの中だけに残す。

## 開発

- 画面を作る・直すときは DESIGN.md(このフォルダ)に従う。新しい色・文字の大きさ・角の丸みを使うときは、先に DESIGN.md に足す。
- 本番を組み立てる前の点検は `npm run check-release`。仮の絵(名前に placeholder が付いた物・単色のアイコン)、空の購入の鍵、EAS の番号なしのままだと、本番(production)の組み立てを止める。
- アイコンは代表が選んだA(緑・本と時計)。差し替えるときは `scripts/icons.json` の指紋も直す(`test/check_icons.mjs` が確かめる)。
