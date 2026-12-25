---
version: alpha
name: 魂の系統鑑定(iPhoneアプリ)
description: 生年月日から「魂の系統」を鑑定するアプリ。真珠のような淡いピンクの地({colors.canvas})に白いカード、濃い紺({colors.primary})の丸いボタン、見出しは深い赤紫({colors.plum})、星やラッキー表示は金({colors.accent-gold})。影は使わず、細い線({colors.hairline})で区切る、静かでやさしい画面。値はすべて App.js・src/・app.json から読み取ったもの(2026-12-21 時点)。

colors:
  primary: "#1b1f4b"
  on-primary: "#ffffff"
  plum: "#6e2e5e"
  accent-gold: "#c9993f"
  ink: "#3a2238"
  muted: "#66505f"
  canvas: "#fbf6f7"
  surface: "#ffffff"
  surface-cream: "#fff8ec"
  hairline: "#ecdde6"
  line-green: "#06c755"
  splash-background: "#f9d7da"
  # ---- その他の色(個別用途):src/engine.js(サイトから写した鑑定データ)の中の色。画面の部品には使わない ----
  element-light: "#c9a15a"
  element-water: "#5e93c9"
  element-fire: "#d2694e"
  element-wind: "#5dae96"
  element-earth: "#9a7a5c"
  element-star: "#8c74c2"
  stance-moderate: "#4e9a79"
  stance-neutral: "#7c6bb0"
  stance-militant: "#c2553f"
  stone-himalaya: "#eef3f6"
  stone-crystal: "#f2f5f7"
  stone-rutile: "#f3eedd"
  stone-hokuto: "#7e6340"
  stone-citrine: "#e9c25a"
  stone-tiger: "#9a6a2c"
  stone-onyx: "#16171b"
  stone-amethyst: "#8a63b5"
  stone-rose: "#ebb8bf"
  stone-incarose: "#d9707e"
  stone-moon: "#eef0f2"
  stone-aqua: "#a9d3df"
  stone-lapis: "#22378a"
  stone-jade: "#5e9e78"
  stone-amazonite: "#7fc2b4"
  stone-garnet: "#7a1e2a"
  stone-carnelian: "#c25a2c"
  stone-smoky: "#6b5747"
  lucky-clear: "#f4f7f9"
  lucky-white: "#ffffff"
  lucky-black: "#1a1a1e"
  lucky-gold: "#c9a24a"
  lucky-yellow: "#e9c25a"
  lucky-red: "#b2333b"
  lucky-pink: "#ebb0ba"
  lucky-purple: "#8a63b5"
  lucky-blue: "#2a44a0"
  lucky-lightblue: "#9ed0df"
  lucky-green: "#5e9e78"
  lucky-brown: "#8a6a4c"

typography:
  display:
    fontFamily: System
    fontSize: 26px
    fontWeight: 700
    lineHeight: normal
  heading:
    fontFamily: System
    fontSize: 22px
    fontWeight: 700
    lineHeight: normal
  latin-italic:
    fontFamily: System (italic)
    fontSize: 22px
    fontWeight: 400
    lineHeight: normal
  body-lg:
    fontFamily: System
    fontSize: 17px
    fontWeight: 400
    lineHeight: normal
  body:
    fontFamily: System
    fontSize: 15px
    fontWeight: 400
    lineHeight: 26px
  body-bold:
    fontFamily: System
    fontSize: 15px
    fontWeight: 700
    lineHeight: normal
  button:
    fontFamily: System
    fontSize: 16px
    fontWeight: 700
    lineHeight: normal
  ui:
    fontFamily: System
    fontSize: 14px
    fontWeight: 400
    lineHeight: normal
  label:
    fontFamily: System
    fontSize: 13px
    fontWeight: 700
    lineHeight: normal
  small:
    fontFamily: System
    fontSize: 12.5px
    fontWeight: 400
    lineHeight: 20px
  badge:
    fontFamily: System
    fontSize: 12px
    fontWeight: 400
    lineHeight: normal
  micro:
    fontFamily: System
    fontSize: 11.5px
    fontWeight: 400
    lineHeight: normal

rounded:
  xs: 6px
  sm: 10px
  md: 12px
  image: 14px
  lg: 16px
  full: 999px
  circle: 50%

spacing:
  xxs: 3px
  xs: 4px
  sm: 6px
  md: 8px
  lg: 10px
  xl: 14px
  card: 16px
  page: 18px
  section: 18px
  page-bottom: 60px

components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button}"
    rounded: "{rounded.full}"
    padding: "15px 18px"
  button-line:
    backgroundColor: "{colors.line-green}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button}"
    rounded: "{rounded.full}"
    padding: "15px 18px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.plum}"
    typography: "{typography.button}"
    rounded: "{rounded.full}"
    padding: "15px 18px"
    border: "1px solid {colors.plum}"
  button-pressed:
    opacity: 0.55
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: "{spacing.card}"
    border: "1px solid {colors.hairline}"
  card-notice:
    backgroundColor: "{colors.surface-cream}"
    rounded: "{rounded.lg}"
    padding: "{spacing.card}"
    border: "1px solid {colors.hairline}"
  akki-box:
    backgroundColor: "{colors.surface-cream}"
    rounded: "{rounded.md}"
    padding: "{spacing.lg}"
  chip:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.ui}"
    rounded: "{rounded.full}"
    padding: "8px 14px"
    border: "1px solid {colors.hairline}"
  chip-selected:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    border: "1px solid {colors.primary}"
  badge:
    textColor: "{colors.on-primary}"
    typography: "{typography.badge}"
    rounded: "{rounded.full}"
    padding: "3px 10px"
  checkbox:
    size: 24px
    rounded: "{rounded.xs}"
    border: "2px solid {colors.primary}"
  text-input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body-lg}"
    rounded: "{rounded.sm}"
    padding: "10px"
    border: "1px solid {colors.hairline}"
  tab-bar:
    backgroundColor: "{colors.surface}"
    border: "1px solid {colors.hairline} (上だけ)"
    padding: "12px 0"
  tab:
    textColor: "{colors.muted}"
    typography: "{typography.ui}"
  tab-selected:
    textColor: "{colors.accent-gold}"
    fontWeight: 700
  link:
    textColor: "{colors.plum}"
    typography: "{typography.ui}"
    textDecoration: underline
---

# 魂の系統鑑定 デザインの決まり(DESIGN.md)

この文書は、AI がこのアプリの画面を作る・直すときに守る「見た目の決まり」です。値はすべて、いまのアプリのコード(`App.js` の `StyleSheet` と色の定数、`src/engine.js`、`app.json`)から読み取りました。推測で作った値はありません。

## 1. 雰囲気(Visual Theme)

- 真珠のような淡いピンクの地(`canvas` #FBF6F7)に、白いカードを縦に並べる、1列だけの画面。
- 大事なボタンは濃い紺(`primary` #1B1F4B)の、角が完全に丸いボタン。見出しは深い赤紫(`plum` #6E2E5E)で中央ぞろえ。
- 星(★)・ラッキー表示・選んでいるタブ・英字の飾り見出しは金(`accent-gold` #C9993F)。
- 影は使わない。カードや入力欄は 1px の細い線(`hairline` #ECDDE6)で区切る。落ち着いた、やさしい、占いの「ていねいさ」を感じる画面。
- 起動画面の背景は薄桃色(#F9D7DA)。お知らせの色は紺(#1B1F4B)。明るい画面だけ(`userInterfaceStyle: light`)。

## 2. 色(Color Palette & Roles)

### 画面の部品に使う色

| 役割 | 色番号 | 使う場所 |
|---|---|---|
| primary(紺) | #1B1F4B | 主ボタンの背景、選んだチップ、チェック欄の枠と中、系統バッジ、お知らせの色 |
| on-primary(白) | #FFFFFF | 紺・緑・属性色の上の文字、チェックの ✓ |
| plum(深い赤紫) | #6E2E5E | 見出し(`s.h`)、リンク、白いボタンの文字と枠、強調したい一言。コードの変数名は `rose` だが色は赤紫 |
| accent-gold(金) | #C9993F | 英字の飾り見出し、★、ラッキー表示、相性の種類、選んでいるタブの文字 |
| ink(濃い紫の文字) | #3A2238 | 本文、太字、魂の名前、チップの文字、入力した文字 |
| muted(うすい文字) | #66505F | 小さい注意書き、ラベル、選んでいないタブ |
| canvas(地) | #FBF6F7 | 画面全体の背景(`paper`) |
| surface(白) | #FFFFFF | カード、入力欄、チップ、タブの帯、白いボタン |
| surface-cream(クリーム) | #FFF8EC | お知らせ・同意・アッキーのひとことのカード |
| hairline(線) | #ECDDE6 | カード・入力欄・チップの枠線、タブの帯の上の線 |
| line-green(LINEの緑) | #06C755 | 「LINEで…」ボタンだけ |
| splash-background | #F9D7DA | 起動時とAndroidアイコンの背景代替色 |

### その他の色(個別用途)

サイト(my-first-project/index.html)から写した鑑定データ `src/engine.js` の中にある色です。データとして意味があるので、そのまま使います。ボタンや地の色には使いません。

- 属性の色(`EL_COLOR`):光 #C9A15A/水 #5E93C9/火 #D2694E/風 #5DAE96/地 #9A7A5C/星 #8C74C2。魂のカードの枠線と属性バッジの背景に使う。
- 立場の色(`STANCE_COLOR`):穏健派 #4E9A79/中立派 #7C6BB0/好戦派 #C2553F。立場バッジの背景に使う。
- 守護石の地色(`STONES[].base`):ヒマラヤ水晶 #EEF3F6、水晶 #F2F5F7、ルチルクォーツ #F3EEDD、北投石 #7E6340、シトリン #E9C25A、タイガーアイ #9A6A2C、オニキス #16171B、アメジスト #8A63B5、ローズクォーツ #EBB8BF、インカローズ #D9707E、ムーンストーン #EEF0F2、アクアマリン #A9D3DF、ラピスラズリ #22378A、翡翠 #5E9E78、アマゾナイト #7FC2B4、ガーネット #7A1E2A、カーネリアン #C25A2C、スモーキークォーツ #6B5747。
- ラッキーカラー(`COLORS`):透明 #F4F7F9、白 #FFFFFF、黒 #1A1A1E、金 #C9A24A、黄色 #E9C25A、赤 #B2333B、ピンク #EBB0BA、紫 #8A63B5、青 #2A44A0、水色 #9ED0DF、緑 #5E9E78、茶 #8A6A4C。

## 3. 文字(Typography)

- 書体:**システム標準**(iOS: 日本語はヒラギノ角ゴシック、英数字は SF Pro)。`fontFamily` の指定はどこにもない。英字の飾り見出しだけ斜体(`fontStyle: italic`)。
- 太さは「普通(400)」と「太字(700)」の2つだけ。

| 段階 | 大きさ | 太さ | 行の高さ | 使う場所 |
|---|---|---|---|---|
| display | 26 | 700 | 標準 | 最初の画面のアプリ名 |
| heading | 22 | 700 | 標準 | 見出し(赤紫・中央)、魂の名前(濃い紫) |
| latin-italic | 22 | 400・斜体 | 標準 | 英字の飾り見出し(金) |
| body-lg | 17 | 400 | 標準 | 今日のひとこと、入力欄 |
| body | 15 | 400 | 26 | 本文 |
| body-bold | 15 | 700 | 標準 | 本文の中の太字・名前 |
| button | 16 | 700 | 標準 | ボタンの文字 |
| ui | 14 | 400 | 標準 | チップ、タブ、リンク |
| label | 13 | 700 | 標準 | 入力欄の上のラベル(うすい文字) |
| small | 12.5 | 400 | 20 | 注意書き・補足(うすい文字) |
| badge | 12 | 400 | 標準 | 系統・立場・属性のバッジ |
| micro | 11.5 | 400 | 標準 | 魂の一覧の名前(マス目) |

## 4. 余白の段階(Spacing)

3・4・6・8・10・14・16・18・60 を使う。

- 画面の外側の余白は 18、画面の一番下は 60(タブの帯に隠れないように)。
- カードの中は 16、カード同士・部品同士のすき間は 10(画面)/6(カードの中・並び)/8(マス目)。
- 見出しの上は 18(`marginTop: 18`)、小さな区切りは 6・8・10・14。
- ボタンは上下 15・左右 18。チップは上下 8・左右 14。バッジは上下 3・左右 10。タブは上下 12。

## 5. 角の丸み(Rounded)

| 名前 | 値 | 使う場所 |
|---|---|---|
| xs | 6 | チェック欄 |
| sm | 10 | 入力欄 |
| md | 12 | アッキーのひとことの箱 |
| image | 14 | 魂の大きな絵(240×320) |
| lg | 16 | カード |
| full | 999 | ボタン・チップ・バッジ(完全に丸い) |
| circle | 50% | 丸い顔の絵(150×150 は 75、56×56 は 28) |

## 6. 影(Elevation)

- **影は使わない**(`shadow*`・`elevation` はコードに1つもない)。重なりは白いカード+1px の線(`hairline`)で表す。
- 押したとき・使えないときは、影ではなく半透明(`opacity: 0.55`)。まだ出会っていない魂の絵は `opacity: 0.45`。

## 7. 部品(Components)

- **ボタン**:3種類。主ボタン=紺の背景+白い太字。LINEボタン=緑の背景+白い太字。サブボタン=白の背景+赤紫の 1px 枠+赤紫の文字。どれも角は 999(完全に丸い)、上下 15・左右 18、上に 6 あける。
- **カード**:白、角 16、1px の線、中の余白 16、中の部品のすき間 6。お知らせ・同意はクリーム色(#FFF8EC)のカード。魂のカードは枠線をその魂の属性の色にする。
- **チップ(選択肢)**:白、角 999、1px の線、14 の文字。選ぶと紺の背景+白い文字。
- **バッジ**:白い 12 の文字、角 999、背景は系統=紺/立場=立場の色/属性=属性の色。
- **タブ**:画面の下に横並びの帯(白、上に 1px の線)。文字は 14 のうすい色、選んだタブは金の太字。上部のタブ(切り替え用の別の形)は無し。
- **入力欄**:白、1px の線、角 10、余白 10、文字 17。
- **チェック欄**:24×24、角 6、紺の 2px 枠。チェックすると紺で塗り、白い ✓。
- **切り替えスイッチ**:iOS 標準の `Switch`(色の指定なし)。
- **画面の上のヘッダー・ナビゲーションバー**:無し(戻るは文字のリンク)。

## 8. 写真とアイコンの使い方

- 魂の絵は `assets/soul/` の webp(サイトの絵と同じもの)。大きい絵 `b**`(240×320、角 14)と、丸い顔 `t**`(150×150 または 56×56、丸く切る)。表示は `expo-image` の `contentFit="cover"`。
- 絵には必ず `accessibilityLabel`(「◯◯のイメージ」)をつける。
- アイコンの絵(アイコンフォント)は使っていない。記号は文字(✓・★・☆)で出す。
- アプリのアイコン・起動画面は `assets/icon.png`・`assets/splash-icon.png`。起動時の背景はB案の薄桃色。Android用は前景・背景・単色の3枚を分ける。

## 9. やってはいけないこと(Don'ts)

- この文書に無い色を足さない(紫と青のありきたりなグラデーション、ネオン色など)。新しい色が要るときは、先にこの文書の `colors` に足す(テストが見張っている)。
- グラデーションと影を足さない。いまの画面は平らな白いカード+細い線でできている。
- 主ボタンを紺以外の色にしない。サイトのローズゴールド(#93564C 系)のグラデーションボタンを持ち込まない(アプリでは採用していない)。
- 赤紫(plum)を本文に使わない。本文は濃い紫(ink)。うすい文字(muted)より薄い色で文章を書かない(老眼でも読める濃さ、というサイトの決まり)。
- 文字を 11.5 より小さくしない。太さ 400 と 700 以外を使わない。
- 余白をスカスカにしない(カードの中は 16、画面の外側は 18 が上限の目安。大きな空白で間をもたせない)。
- 角の丸みを混ぜない:ボタン・チップは完全に丸く(999)、カードは 16。四角いボタンを作らない。
- 属性・立場・守護石の色を、ボタンや地の色に流用しない(データの色)。
- 占いの言い切り表現(必ず・絶対・当たる 等)を画面の文字に入れない(`test/check_wording.mjs` が見張っている)。

## 10. 食い違いと採用した値(Known Gaps)

アプリの中の食い違い:
- **白の書き方**:`"#fff"` と書いた所が 11 か所(定数にしていない)。色としては同じ #FFFFFF なので、そのまま `surface` / `on-primary` として採用。
- **クリーム色(#FFF8EC)**:定数にせず、5 か所に直接書いてある(お知らせカード4か所+アッキーの箱)。`surface-cream` として採用。
- **金が3種類**:画面の金 #C9993F(`gold`)、ラッキーカラーの金 #C9A24A、属性「光」の色 #C9A15A。画面の部品には #C9993F を採用し、ほかの2つはデータの色として「その他の色」に入れた。
- **変数名と色のずれ**:`App.js` の変数 `rose` の中身は赤紫 #6E2E5E(サイトの `--rose` #93564C とは別の色)。この文書では `plum` と呼ぶ。
- **角の丸み**:ボタン・チップ・バッジの 999 が 3 か所、ほかは 6・10・12・14・16 が 1 か所ずつ(部品ごとに使い分け)。多数派で決める食い違いは無し。
- **余白**:上の余白 `marginTop` は 18 が 4 か所、14・10・6 が 3 か所ずつ、8 が 2 か所。部品のすき間 `gap` は 6 が 2 か所、8・10 が 1 か所ずつ → すき間の基本は 6 を採用。

元のサイト(my-first-project の `index.html` の CSS)との違い:
- **同じ色**:地 #FBF6F7、文字 #3A2238、うすい文字 #66505F、線 #ECDDE6、LINE の緑 #06C755、金 #C9993F(サイトでは英字の飾り)、赤紫 #6E2E5E(サイトでは大きな見出し)は、サイトと同じ。
- **主ボタンの色が違う**:サイトの主ボタンはローズゴールドのグラデーション(#B5786B→#E2B2A4)+影。アプリは紺 #1B1F4B の単色・影なし。紺はサイトに無い色。アプリの値を採用。
- **書体が違う**:サイトは Klee One(見出し)・Zen Maru Gothic(本文)・Allura(筆記体)・Cormorant Garamond(英字)。アプリはシステム標準のみ。アプリの値を採用。
- **本文の大きさが違う**:サイトの本文は 17px・行の高さ 1.85。アプリは 15・行の高さ 26(約 1.73)。
- **影**:サイトはカード・ボタンにやわらかい影を多く使う。アプリは影なし。
- **角の丸み**:サイトは 999px(16か所)・50%(15か所)・16px(14か所)・14px(13か所)が多い。アプリのボタン 999・カード 16 はサイトの多数派と同じ。
- サイトにある色でアプリに無いもの:薄いラベンダー #F2E8F0、ローズゴールド #93564C・#E2B2A4・#B5786B、#FBEDEA、ラベンダー #7C5A9E、注意 #A34A3A、OK #3E7A5B。アプリに持ち込むときは先にこの文書に足す。
