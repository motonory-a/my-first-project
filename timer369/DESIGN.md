---
version: alpha
name: みろく自習室(Miroku Study Room)
description: 受験生の夜の勉強に寄りそう集中の時計。基本は暗い「夜の藍」の画面({colors.canvas} の地、{colors.surface} のカード)に、細い大きな数字の時計と、うすい青のアクセント({colors.accent})。色はテーマ(夜の藍・墨・抹茶・桜・金)とその明るい版から選べる。影は使わず、髪の毛ほどの細い線で区切る静かな画面。値はすべて App.js・src/・app.json から読み取ったもの(2026-12-21 時点)。

colors:
  # ---- 基本(無料のテーマ「夜の藍」night・暗い画面)----
  accent: "#8fa8d8"
  canvas: "#0e1220"
  surface: "#171c2e"
  ink: "#e6e9f2"
  muted: "#8d94ab"
  hairline: "#262c42"
  on-accent: "#101318"
  danger: "#d98080"
  danger-light: "#a84343"
  splash-background: "#0e1220"
  # ---- 「夜の藍」の明るい画面 ----
  night-light-canvas: "#f4f5f9"
  night-light-surface: "#ffffff"
  night-light-ink: "#1b2035"
  night-light-muted: "#5e6680"
  night-light-hairline: "#e0e3ec"
  # ---- 「墨」ink(プロ)----
  sumi-accent: "#b8b8b8"
  sumi-dark-canvas: "#0b0b0c"
  sumi-dark-surface: "#161618"
  sumi-dark-ink: "#ededed"
  sumi-dark-muted: "#8e8e93"
  sumi-dark-hairline: "#26262a"
  sumi-light-canvas: "#f5f5f4"
  sumi-light-surface: "#ffffff"
  sumi-light-ink: "#1c1c1e"
  sumi-light-muted: "#6b6b70"
  sumi-light-hairline: "#e2e2e0"
  # ---- 「抹茶」matcha(プロ)----
  matcha-accent: "#8dbf9a"
  matcha-dark-canvas: "#0d1411"
  matcha-dark-surface: "#16201b"
  matcha-dark-ink: "#e5eee8"
  matcha-dark-muted: "#8ba195"
  matcha-dark-hairline: "#24322a"
  matcha-light-canvas: "#f3f7f4"
  matcha-light-surface: "#ffffff"
  matcha-light-ink: "#1a2a20"
  matcha-light-muted: "#5c7064"
  matcha-light-hairline: "#dce7e0"
  # ---- 「桜」sakura(プロ)----
  sakura-accent: "#e3a6b4"
  sakura-dark-canvas: "#160f12"
  sakura-dark-surface: "#21171b"
  sakura-dark-ink: "#f2e7ea"
  sakura-dark-muted: "#a88f97"
  sakura-dark-hairline: "#33242a"
  sakura-light-canvas: "#fbf5f6"
  sakura-light-surface: "#ffffff"
  sakura-light-ink: "#2e1d22"
  sakura-light-muted: "#7a6268"
  sakura-light-hairline: "#efdfe3"
  # ---- 「金」gold(プロ)----
  gold-accent: "#d9b45a"
  gold-dark-canvas: "#12100b"
  gold-dark-surface: "#1d1a12"
  gold-dark-ink: "#f1ebdd"
  gold-dark-muted: "#a39a84"
  gold-dark-hairline: "#2f2a1e"
  gold-light-canvas: "#faf7ef"
  gold-light-surface: "#ffffff"
  gold-light-ink: "#2a2414"
  gold-light-muted: "#736a54"
  gold-light-hairline: "#ece4d0"
  # ---- その他の色(個別用途):ごほうびの札の色(src/rewards.js の REWARD_COLORS)----
  reward-3: "#7fa7c9"
  reward-6: "#8dbf9a"
  reward-9: "#d9b45a"
  reward-36: "#b39ddb"
  reward-69: "#e59a8c"
  reward-369: "#f2d16b"

typography:
  clock:
    fontFamily: System(数字は等幅 tabular-nums)
    fontSize: 76px
    fontWeight: 200
    lineHeight: normal
  big-number:
    fontFamily: System
    fontSize: 28px
    fontWeight: 300
    lineHeight: normal
  heading-1:
    fontFamily: System
    fontSize: 24px
    fontWeight: 600
    lineHeight: normal
  phase:
    fontFamily: System
    fontSize: 18px
    fontWeight: 400
    lineHeight: normal
    letterSpacing: 2px
  heading-2:
    fontFamily: System
    fontSize: 16px
    fontWeight: 600
    lineHeight: normal
  button:
    fontFamily: System
    fontSize: 16px
    fontWeight: 400
    lineHeight: normal
  button-primary:
    fontFamily: System
    fontSize: 16px
    fontWeight: 600
    lineHeight: normal
  body:
    fontFamily: System
    fontSize: 15px
    fontWeight: 400
    lineHeight: 24px
  ui:
    fontFamily: System
    fontSize: 14px
    fontWeight: 400
    lineHeight: normal
  small:
    fontFamily: System
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
  tiny:
    fontFamily: System
    fontSize: 11px
    fontWeight: 400
    lineHeight: normal

rounded:
  bar: 2px
  chart: 4px
  circle: 50%
  chip: 10px
  toast: 12px
  card: 14px
  button: 24px

spacing:
  xxs: 2px
  xs: 4px
  sm: 6px
  md: 8px
  lg: 12px
  xl: 14px
  card: 16px
  page: 20px
  section: 24px
  section-lg: 28px
  page-bottom: 40px
  page-top: 48px

components:
  button:
    backgroundColor: transparent
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.button}"
    padding: "12px 26px"
    border: "1px solid {colors.hairline}"
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "{typography.button-primary}"
    rounded: "{rounded.button}"
    padding: "12px 26px"
    border: "1px solid {colors.accent}"
  button-small:
    padding: "4px 14px"
  button-pressed:
    opacity: 0.6
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.card}"
    padding: "{spacing.card}"
    border: "hairline(髪の毛ほどの細さ) {colors.hairline}"
  chip:
    backgroundColor: transparent
    textColor: "{colors.ink}"
    typography: "{typography.ui}"
    rounded: "{rounded.chip}"
    padding: "8px 12px"
    border: "1px solid {colors.hairline}"
  chip-selected:
    border: "1px solid {colors.accent}"
  progress-bar:
    backgroundColor: "{colors.hairline}"
    fill: "{colors.accent}(休憩中は {colors.muted})"
    height: 4px
    rounded: "{rounded.bar}"
  round-dot:
    size: 14px
    border: "1px solid {colors.muted}"
    filled: "{colors.accent}"
  toast:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.toast}"
    padding: "14px"
    border: "1px solid {colors.accent}"
  tab-bar:
    backgroundColor: "{colors.canvas}"
    border: "hairline {colors.hairline}(上だけ)"
    padding: "12px 0"
  tab:
    textColor: "{colors.muted}"
    typography: "{typography.ui}"
  tab-selected:
    textColor: "{colors.ink}"
    fontWeight: 600
  link:
    textColor: "{colors.ink}"
    typography: "{typography.ui}"
    textDecoration: underline
  link-danger:
    textColor: "{colors.danger}"
    typography: "{typography.ui}"
---

# みろく自習室 デザインの決まり(DESIGN.md)

この文書は、AI がこのアプリの画面を作る・直すときに守る「見た目の決まり」です。値はすべて、いまのアプリのコード(`App.js` の `makeStyles`、`src/access.js` のテーマ色 `THEMES`、`src/rewards.js` の札の色、`app.json`)から読み取りました。推測で作った値はありません。

## 1. 雰囲気(Visual Theme)

- 夜に勉強する受験生のための、**暗い画面が基本**(スマホの設定が分からないときも暗い画面)。明るい画面も用意してあり、スマホの設定(`userInterfaceStyle: automatic`)か、設定画面で選べる。
- 画面の主役は、真ん中の大きくて細い時計の数字(76・太さ200)。そのまわりに、細い進み具合の棒、今日の回数の丸、ボタンを少しだけ置く。
- 色はテーマで切り替える。無料は「夜の藍」だけ。プロ(買い切り)で「墨・抹茶・桜・金」が使える。どのテーマも「地・カード・文字・うすい文字・線・アクセント」の6つの役割は同じ。
- 影は使わない。カードとタブの帯は髪の毛ほどの細い線で区切る。静かで、目が疲れない、集中をじゃましない画面。
- 起動画面・アプリの地は「夜の藍」の地 #0E1220。お知らせのアイコンの色は、暗い通知の欄でも見えるようにアクセント #8FA8D8。

## 2. 色(Color Palette & Roles)

### 役割(どのテーマでも同じ)

| 役割 | 「夜の藍」暗い画面 | 「夜の藍」明るい画面 | 使う場所 |
|---|---|---|---|
| canvas(地) | #0E1220 | #F4F5F9 | 画面全体の背景、タブの帯 |
| surface(カード) | #171C2E | #FFFFFF | カード、お知らせ(トースト) |
| ink(文字) | #E6E9F2 | #1B2035 | 見出し・本文・ボタンの文字・リンク・時計の数字 |
| muted(うすい文字) | #8D94AB | #5E6680 | 「集中」などの表示、補足、選んでいないタブ、丸の枠、休憩中の棒、準備中の時計 |
| hairline(線) | #262C42 | #E0E3EC | カード・チップ・ボタンの枠、進み具合の棒の下地、タブの帯の上の線 |
| accent(アクセント) | #8FA8D8 | #8FA8D8 | 主ボタン、進み具合の棒、終えた回数の丸、選んだチップの枠、トーストの枠、今日の棒グラフ |

アクセントは暗い画面・明るい画面で同じ色。

### どのテーマでも変わらない色

| 役割 | 色番号 | 使う場所 |
|---|---|---|
| on-accent | #101318 | 主ボタン(アクセントの背景)の上の文字。どのテーマでも読める濃い色 |
| danger | #D98080(暗い画面)/#A84343(明るい画面) | 「記録を全部消す」の文字だけ。どちらも地との差が 4.5 以上 |
| splash-background | #0E1220 | app.json の起動画面・アプリの地・Android のアイコンの地 |

### テーマ(プロ)

| テーマ | アクセント | 暗い画面 地/カード/文字/うすい文字/線 | 明るい画面 地/カード/文字/うすい文字/線 |
|---|---|---|---|
| 夜の藍 night(無料) | #8FA8D8 | #0E1220/#171C2E/#E6E9F2/#8D94AB/#262C42 | #F4F5F9/#FFFFFF/#1B2035/#5E6680/#E0E3EC |
| 墨 ink | #B8B8B8 | #0B0B0C/#161618/#EDEDED/#8E8E93/#26262A | #F5F5F4/#FFFFFF/#1C1C1E/#6B6B70/#E2E2E0 |
| 抹茶 matcha | #8DBF9A | #0D1411/#16201B/#E5EEE8/#8BA195/#24322A | #F3F7F4/#FFFFFF/#1A2A20/#5C7064/#DCE7E0 |
| 桜 sakura | #E3A6B4 | #160F12/#21171B/#F2E7EA/#A88F97/#33242A | #FBF5F6/#FFFFFF/#2E1D22/#7A6268/#EFDFE3 |
| 金 gold | #D9B45A | #12100B/#1D1A12/#F1EBDD/#A39A84/#2F2A1E | #FAF7EF/#FFFFFF/#2A2414/#736A54/#ECE4D0 |

画面のコードには色番号を直接書かず、必ずテーマ(`th.bg`・`th.card`・`th.text`・`th.sub`・`th.line`・`th.accent`)から取る。danger も `th.danger` から取る。直接書いてあるのは on-accent だけ。

### その他の色(個別用途)

ごほうびの札の色(`src/rewards.js` の `REWARD_COLORS`)。札の文字と枠、今日のはげましの文字に使う。

| 節目 | 色番号 |
|---|---|
| 3 | #7FA7C9 |
| 6 | #8DBF9A(抹茶のアクセントと同じ) |
| 9 | #D9B45A(金のアクセントと同じ) |
| 36 | #B39DDB |
| 69 | #E59A8C |
| 369 | #F2D16B |

## 3. 文字(Typography)

- 書体:**システム標準**(iOS: 日本語はヒラギノ角ゴシック、英数字は SF Pro)。`fontFamily` の指定は無い。時計の数字だけ等幅数字(`fontVariant: tabular-nums`、数字が変わっても幅が揺れない)。
- 時計の数字は 76 が基本。スマホの「文字の大きさ」に合わせて大きくなり、1行に収まる所で止まる(1:30:00 のように長いときは小さくなる。`src/layout.js` の clockSize)。
- 太さは 200(時計)・300(大きな数字)・400(普通)・600(見出し・主ボタン・選んだタブ)。

| 段階 | 大きさ | 太さ | 行の高さ | 使う場所 |
|---|---|---|---|---|
| clock | 76 | 200 | 標準 | 時計の数字 |
| big-number | 28 | 300 | 標準 | 記録の大きな数字 |
| heading-1 | 24 | 600 | 標準 | 画面の見出し |
| phase | 18 | 400・字間 2 | 標準 | 「集中」「休憩」の表示(うすい文字) |
| heading-2 | 16 | 600 | 標準 | カードの見出し |
| button | 16 | 400(主ボタンは 600) | 標準 | ボタン |
| body | 15 | 400 | 24 | 本文、はげまし、トースト |
| ui | 14 | 400 | 標準 | チップ、タブ、リンク、補足 |
| small | 13 | 400 | 20 | 小さい説明(うすい文字) |
| tiny | 11 | 400 | 標準 | 棒グラフの曜日 |

## 4. 余白の段階(Spacing)

2・4・6・8・10・12・14・16・20・24・26・28・40・48 を使う。

- 画面の外側は 20(タイマー画面は左右 24・上 48)、画面の一番下は 40。
- カードの中は 16、カードの下は 14。
- 部品のすき間 `gap` は 8 が基本(3か所)。ほかに 12(ボタンの横並び)・6(チップの中)・4(棒グラフ)。
- 区切りは 6・8・12・24・28(時計の上下 12、棒の下 28、回数の丸の上 24)。
- ボタンは上下 12・左右 26(小さいボタンは上下 4・左右 14)。チップは上下 8・左右 12。タブは上下 12。

## 5. 角の丸み(Rounded)

| 名前 | 値 | 使う場所 |
|---|---|---|
| bar | 2 | 進み具合の棒(高さ 4) |
| chart | 4 | 記録の棒グラフ |
| circle | 50% | 今日の回数の丸・テーマの色見本(14×14 に 7) |
| chip | 10 | チップ(選択肢) |
| toast | 12 | お知らせ(トースト) |
| card | 14 | カード |
| button | 24 | ボタン(ほぼ丸い) |

## 6. 影(Elevation)

- **影は使わない**(`shadow*`・`elevation` はコードに無い)。重なりは、地より少し明るいカードの色+細い線で表す。
- 押したとき・使えないときは半透明(`opacity: 0.6`)。
- トーストだけ、画面の下(タブの帯のすぐ上、12 あける)に浮かせて、アクセント色の 1px の枠で目立たせる。

## 7. 部品(Components)

- **ボタン**:ふつうのボタン=透明の背景+線の色の 1px 枠+文字の色。主ボタン=アクセントの背景と枠+濃い文字 #101318(太さ 600)。角 24、上下 12・左右 26、上に 6 あける。小さいボタンは上下 4・左右 14。
- **押せる所**:見た目が小さくても、縦横とも 48 以上(`src/layout.js` の TARGET)。リンクの文字は 14 のまま、押せる所だけ広げる。
- **文字を大きくしたとき**:札は横幅いっぱいで止めて、中の文字を折り返す。設定の行は、文字 1.4 倍から2段(名前の下にボタン)。記録の上の2つのカードは、言葉が途中で折れるときだけ縦に並べる。棒グラフの数字と曜日は 1.5 倍で止める(幅が7等分で、となりとくっつくため。読み上げでは全部伝わる)。
- **カード**:カードの色、角 14、余白 16、髪の毛ほどの線。
- **チップ(選択肢)**:透明、線の色の 1px 枠、角 10、文字 14。選ぶと枠がアクセントの色。ごほうびの札もチップの形で、手に入れた札は札の色の枠と文字。
- **進み具合の棒**:高さ 4、角 2、下地は線の色、進んだ所はアクセント(休憩中はうすい文字の色)。
- **今日の回数の丸**:14×14 の丸、うすい文字の色の枠。終えた回はアクセントで塗る。
- **トースト**:カードの色、アクセントの枠、角 12、余白 14、文字 15 を中央に。
- **タブ**:画面の下に横並び(地の色、上に細い線)。文字 14 のうすい色、選んだタブは文字の色+太さ 600。
- **リンク**:文字の色+下線、14。「記録を全部消す」だけ danger の色。
- **入力欄**:無し(数字は − / + のボタンで変える)。
- **画面の上のヘッダー・ナビゲーションバー**:無し。

## 8. 写真とアイコンの使い方

- 写真・イラストは使わない。ごほうびも「文字と色の札」だけ(絵は使わない、という決まり。`src/rewards.js` に書いてある)。
- アイコンの絵(アイコンフォント)も使っていない。
- アプリのアイコン・起動画面の絵は `assets/icon.png`(いまは仮の単色。公開前に dot の本番アイコンに差し替える予定。`scripts/make_placeholder_icon.mjs` で作ったもの)。起動画面の背景は #0E1220。Android 用のアイコン(前景・単色版)とお知らせのアイコンも、いまは仮の輪だけの絵(`assets/placeholder-android-*.png`)。

## 9. やってはいけないこと(Don'ts)

- 画面のコードに色番号を直接書かない。色はテーマ(`THEMES`)から取る。新しい色が要るときは、先にこの文書の `colors` に足す(テストが見張っている)。
- この文書に無い色を足さない。特に、ありきたりな紫と青のグラデーション、ネオンのように光る色、真っ白の地(#FFFFFF の地)は使わない。暗い画面の地は真っ黒(#000000)にもしない。
- グラデーション・影・ぼかしを足さない。
- 時計の数字を太くしない(76・太さ 200 の細い数字が、この画面の顔)。数字の幅が揺れないよう等幅数字のままにする。
- 時計の画面に部品を詰めこまない。逆に、カードの中をスカスカにもしない(カードの中は 16、カード同士は 14)。
- 赤い色(danger)を、消す操作以外に使わない。
- アクセントの上の文字を白にしない(明るいアクセントの上では読めない。#101318 を使う)。
- 角の丸みを混ぜない:ボタン 24・カード 14・チップ 10。四角いボタンを作らない。
- 写真・キャラクターの絵・アイコンの絵を入れない(文字と色だけの静かな画面)。

## 10. 食い違いと採用した値(Known Gaps)

アプリの中の食い違い:
- **枠線の太さ**:カードとタブの帯は髪の毛ほどの線(`StyleSheet.hairlineWidth`、2か所)、チップ・ボタン・丸・トーストは 1px(4か所)。部品ごとに使い分けとして両方そのまま採用(多数派は 1px)。
- **主ボタンの文字の色 #101318**:「夜の藍」の地 #0E1220 に近いが、別の色。どのテーマでも同じ色を使うため、テーマに入れず `on-accent` として採用。
- **札の色とテーマのアクセントの重なり**:札「6」は抹茶のアクセント #8DBF9A、札「9」は金のアクセント #D9B45A と同じ色。別の役割として両方に書いた。
- **明るい画面のカードの色**:どのテーマも #FFFFFF(テーマごとの違いは無い)。
- **余白**:`marginTop` は 6 が 3か所、24・8 が 2か所ずつ。`gap` は 8 が 3か所で多数派 → すき間の基本は 8。
- **角の丸み**:7(丸)が 2か所、ほかは 2・4・10・12・14・24 が 1か所ずつ(部品ごとの使い分け)。多数派で決める食い違いは無し。

元のサイトとの違い:
- **元サイト無し**。同じリポジトリと motonory-a.github.io を探したが、このアプリの元になったウェブサイトは無い。
- 参考:アプリと一緒に置いてある法務のページ(`legal/privacy.html`・`legal/terms.html`)は「夜の藍」の色を使っているが、線の色に #DDE0E8 を使っていて、アプリの明るい画面の線 #E0E3EC と少し違う。書体はページ側が -apple-system・Hiragino Sans の指定。法務ページはアプリの画面ではないので、テストの対象外にした。
