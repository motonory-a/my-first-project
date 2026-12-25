---
version: alpha
name: ウレコトバ(iPhone・Androidアプリ)
description: 小さなお店のための販促文づくりアプリ。あたたかいクリーム色の地({colors.canvas})に白いカード、元気なオレンジ({colors.primary})のボタンと選択肢。危ない言葉は赤({colors.ng})、気をつけたい言葉は黄土色({colors.caution})で知らせる。影は使わず、うすいオレンジの線({colors.hairline})で区切る、明るく親しみやすい画面。値はすべて App.js・src/・app.json から読み取ったもの(2026-12-21 時点)。

colors:
  primary: "#e8762b"
  on-primary: "#ffffff"
  ink: "#2b2622"
  muted: "#6e6259"
  canvas: "#fff8f1"
  surface: "#ffffff"
  hairline: "#f0dccb"
  notice: "#fff1d6"
  ng: "#c0392b"
  caution: "#b7791f"
  ok: "#2e7d4f"
  splash-background: "#e8762b"

typography:
  app-title:
    fontFamily: System
    fontSize: 30px
    fontWeight: 800
    lineHeight: normal
  heading-1:
    fontFamily: System
    fontSize: 24px
    fontWeight: 800
    lineHeight: normal
  heading-2:
    fontFamily: System
    fontSize: 18px
    fontWeight: 700
    lineHeight: normal
  button-primary:
    fontFamily: System
    fontSize: 17px
    fontWeight: 700
    lineHeight: normal
  heading-3:
    fontFamily: System
    fontSize: 16px
    fontWeight: 700
    lineHeight: normal
  button-secondary:
    fontFamily: System
    fontSize: 16px
    fontWeight: 600
    lineHeight: normal
  body:
    fontFamily: System
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
  chip:
    fontFamily: System
    fontSize: 15px
    fontWeight: 400
    lineHeight: normal
  issue-head:
    fontFamily: System
    fontSize: 14px
    fontWeight: 700
    lineHeight: normal
  alt:
    fontFamily: System
    fontSize: 14px
    fontWeight: 400
    lineHeight: normal
  label:
    fontFamily: System
    fontSize: 13px
    fontWeight: 400
    lineHeight: normal
  note:
    fontFamily: System
    fontSize: 13px
    fontWeight: 400
    lineHeight: 19px

rounded:
  input: 10px
  md: 12px
  alt: 16px
  chip: 20px

spacing:
  xxs: 4px
  xs: 6px
  sm: 8px
  md: 10px
  lg: 12px
  xl: 14px
  card: 16px
  page: 20px
  page-bottom: 48px

components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button-primary}"
    rounded: "{rounded.md}"
    padding: "14px 16px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.button-secondary}"
    rounded: "{rounded.md}"
    padding: "14px 16px"
    border: "1px solid {colors.primary}"
  button-disabled:
    opacity: 0.4
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.md}"
    padding: "{spacing.card}"
    border: "1px solid {colors.hairline}"
  notice:
    backgroundColor: "{colors.notice}"
    rounded: "{rounded.md}"
    padding: "{spacing.xl}"
    border: "1px solid {colors.caution}"
  chip:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.chip}"
    rounded: "{rounded.chip}"
    padding: "8px 14px"
    border: "1px solid {colors.primary}"
  chip-selected:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
  alt-chip:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.alt}"
    rounded: "{rounded.alt}"
    padding: "6px 12px"
    border: "1px solid {colors.primary}"
  issue:
    border: "左に 4px の線({colors.ng} または {colors.caution})"
    padding: "0 0 0 10px"
  text-input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.input}"
    padding: "12px"
    border: "1px solid {colors.hairline}"
    minHeight: 48px
  link:
    textColor: "{colors.muted}"
    typography: "{typography.label}"
    textDecoration: underline
---

# ウレコトバ デザインの決まり(DESIGN.md)

この文書は、AI がこのアプリの画面を作る・直すときに守る「見た目の決まり」です。値はすべて、いまのアプリのコード(`App.js` の色の定数 `C` と `StyleSheet`、`app.json`)から読み取りました。推測で作った値はありません。

## 1. 雰囲気(Visual Theme)

- 小さなお店・マルシェの出店者のための、明るく親しみやすい画面。あたたかいクリーム色の地(`canvas` #FFF8F1)に、白いカードを縦に並べる 1 列の画面。
- 主役の色は元気なオレンジ(`primary` #E8762B)。主ボタン・選択肢・アプリ名・読み込み中の印に使う。
- 危ない言葉のお知らせだけは、信号のように色で分ける:赤(`ng`)=使わない方がよい、黄土色(`caution`)=気をつけたい・どの文にも付く注意。「問題なし」の緑は使わない(機械の見のがしがあるため、2026-12-25 にやめた)。
- 影は使わない。カードと入力欄は 1px のうすいオレンジの線(`hairline` #F0DCCB)で区切る。
- 明るい画面だけ(`userInterfaceStyle: light`)。起動画面の背景はオレンジ。

## 2. 色(Color Palette & Roles)

| 役割 | 色番号 | 使う場所 |
|---|---|---|
| primary(オレンジ) | #E8762B | 主ボタンの背景、サブボタン・チップ・言い換え候補の文字と枠、選んだチップの背景、アプリ名、読み込み中の印、起動画面の背景 |
| on-primary(白) | #FFFFFF | 主ボタン・選んだチップの文字 |
| ink(文字) | #2B2622 | 見出し、本文、入力した文字 |
| muted(うすい文字) | #6E6259 | ラベル、補足、下のリンク(プライバシー等) |
| canvas(地) | #FFF8F1 | 画面全体の背景 |
| surface(白) | #FFFFFF | カード、入力欄、サブボタン、チップ、言い換え候補 |
| hairline(線) | #F0DCCB | カードと入力欄の枠線 |
| notice(お知らせの地) | #FFF1D6 | お知らせの箱(エラーや案内) |
| ng(赤) | #C0392B | 「使わない方がよい言葉」の見出しと左の線 |
| caution(黄土色) | #B7791F | 「気をつけたい言葉」の見出しと左の線、お知らせの箱の枠、入力の注意の見出し |
| ok(緑) | #2E7D4F | いまは使っていない |
| splash-background | #E8762B | app.json の起動画面(primary と同じ) |

その他の色(個別用途):無し(上の 12 色でアプリの色は全部)。

## 3. 文字(Typography)

- 書体:**システム標準**(iOS: 日本語はヒラギノ角ゴシック、英数字は SF Pro)。`fontFamily` の指定は無い。
- 太さは 400(普通)・600(サブボタン)・700(見出し・主ボタン)・800(アプリ名・大見出し)。

| 段階 | 大きさ | 太さ | 行の高さ | 使う場所 |
|---|---|---|---|---|
| app-title | 30 | 800 | 標準 | アプリ名(オレンジ) |
| heading-1 | 24 | 800 | 標準 | 画面の見出し |
| heading-2 | 18 | 700 | 標準 | カードの見出し |
| button-primary | 17 | 700 | 標準 | 主ボタン |
| heading-3 | 16 | 700 | 標準 | 小見出し(上に 4) |
| button-secondary | 16 | 600 | 標準 | サブボタン |
| body | 16 | 400 | 24 | 本文、入力欄 |
| chip | 15 | 400 | 標準 | チップ(トーン・種類の選択) |
| issue-head | 14 | 700 | 標準 | 危ない言葉の見出し |
| alt | 14 | 400 | 標準 | 言い換え候補 |
| label | 13 | 400 | 標準 | 入力欄のラベル、下のリンク |
| note | 13 | 400 | 19 | 補足・理由の説明 |

## 4. 余白の段階(Spacing)

4・6・8・10・12・14・16・20・48 を使う(読み込み中の印だけ上に 80)。

- 画面の外側は 20、画面の一番下は 48。画面の部品同士のすき間は 12。
- カードの中は 16、カードの中のすき間は 8。お知らせの箱の中は 14。
- 押せる部品(ボタン・チップ・言い換え候補・入力欄・下のリンク・保存した文)の高さは最低 48。画面の一番下は 48 に、スマホの下の帯の分を足す。
- 横並びのすき間は 10(ボタン2つ)・8(チップ)・16(下のリンク)。
- ボタンは上下 14・左右 16。チップは上下 8・左右 14。言い換え候補は上下 6・左右 12。入力欄は 12(高さは最低 48)。

## 5. 角の丸み(Rounded)

| 名前 | 値 | 使う場所 |
|---|---|---|
| input | 10 | 入力欄 |
| md | 12 | ボタン・カード・お知らせの箱 |
| alt | 16 | 言い換え候補 |
| chip | 20 | チップ |

## 6. 影(Elevation)

- **影は使わない**(`shadow*`・`elevation` はコードに無い)。重なりは白いカード+うすいオレンジの 1px の線で表す。
- 使えないボタンは半透明(`opacity: 0.4`)。

## 7. 部品(Components)

- **ボタン**:主ボタン=オレンジの背景+白い太字 17。サブボタン=白の背景+オレンジの 1px 枠+オレンジの文字 16(太さ 600)。角 12、上下 14・左右 16。2つ並べるときは同じ幅で、すき間 10。
- **カード**:白、角 12、余白 16、1px の線、中のすき間 8。
- **お知らせの箱**:#FFF1D6 の地、黄土色の 1px 枠、角 12、余白 14。
- **チップ(選択肢)**:白、オレンジの 1px 枠、オレンジの文字 15、角 20。選ぶとオレンジの地+白い文字。
- **写す前の確認**:コピー・共有を押すと、同じカードの中にお知らせの箱(`notice`)で開く。3つの確認 → 赤い文(外す/残す)→ 入力に無い文 → 付く注意書き → 主ボタン「確かめたので…」→ サブボタン「もどって直す」の順。どの文でも必ず出し、省かない。
- **言い換え候補**:チップより小さい形(角 16、上下 6・左右 12、文字 14)。押すとその場で言い換わる。
- **危ない言葉の知らせ**:左に 4 の太い線(赤または黄土色)、左の余白 10。見出しは同じ色の 14・太字。
- **入力欄**:白、1px の線、角 10、余白 12、文字 16、高さは最低 48。
- **リンク**:うすい文字の色+下線、13。画面の下に横並びで中央ぞろえ。
- **タブ**:無し(保存した文・設定などの画面へは、ボタンで移る)。
- **画面の上のヘッダー・ナビゲーションバー**:無し。
- **読み込み中**:iOS 標準の回る印(`ActivityIndicator`)をオレンジで。

## 8. 写真とアイコンの使い方

- 画面に写真・イラスト・アイコンの絵は使っていない(文字と色だけ)。
- アプリのアイコン・起動画面の絵は `assets/icon.png`・`assets/splash-icon.png`(いまは仮の単色。会社の決まりで画像素材は dot=ChatGPT が作る)。起動画面の背景はオレンジ #E8762B。

## 9. やってはいけないこと(Don'ts)

- この文書に無い色を足さない(ありきたりな紫と青のグラデーション、ネオン色、オレンジ以外の主ボタンの色など)。新しい色が要るときは、先にこの文書の `colors` に足す(テストが見張っている)。
- 赤(ng)・黄土色(caution)・緑(ok)を、危ない言葉の知らせ以外に使わない(色の意味がぼやける)。オレンジを「注意」の意味に使わない。
- グラデーション・影を足さない。
- 余白をスカスカにしない(カードの中は 16、部品のすき間は 12 まで)。高さ 48 より小さい押せる部品を作らない。
- 角の丸みを混ぜない:ボタン・カードは 12、チップは 20。完全に丸いボタン(999)や四角いボタン(0)を作らない。
- 文字を 13 より小さくしない。
- 画面の文言を App.js に直接書かない(`src/texts.js` に書く。`test/check_texts.mjs` が見張っている)。

## 10. 食い違いと採用した値(Known Gaps)

アプリの中の食い違い:
- **白の書き方**:`"#fff"` と直接書いた所が 7 か所(色の定数 `C` に白が無い)。色としては同じ #FFFFFF なので、そのまま `surface` / `on-primary` として採用。
- **お知らせの地 #FFF1D6**:定数 `C` に入れず、直接書いてある(1 か所)。`notice` として採用。
- **角の丸み**:12 が 3 か所(ボタン・カード・お知らせ)で多数派、10・16・20 が 1 か所ずつ(入力欄・言い換え候補・チップ)。部品ごとの使い分けなので全部記載し、基本は 12。
- **チップと言い換え候補**:似た形だが、角(20 と 16)・余白(8/14 と 6/12)・文字(15 と 14)が少しずつ違う。いまの値をそのまま採用。

元のサイトとの違い:
- **元サイト無し**。同じリポジトリと motonory-a.github.io を探したが、このアプリの元になったウェブサイトは無い。
- 参考:法務のページ(`urikotoba/legal/` の3つ)は、アプリと同じ色(#E8762B・#2B2622・#FFF8F1・#F0DCCB・#FFF1D6・#B7791F・#FFFFFF)を使っていて、食い違いは無い。ページ側はうすい文字の色 #6E6259 を使っていない。書体はページ側が -apple-system・Hiragino Sans の指定。法務ページはアプリの画面ではないので、テストの対象外にした。
