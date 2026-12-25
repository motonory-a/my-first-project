# 開運！吉方位ライフ

日本語の試験用アプリ。Expo SDK 58、Node 24。識別名 jp.co.ryuride.kippouilife は案。未選定の絵を追加しない。アイコンは代表が選んだA(方位じしん)。assets/icon.png を元に大きさ合わせと切り抜きだけで各用途を作り、test/icons.test.js が確かめる。assets/notification.png はお知らせ機能を足す時の小さい印(今は未使用)。画面にはサイトの既存色と標準部品を利用。

- npm ci
- npm test
- npm run export（iOS は dist、Android は dist-android）
- node scripts/compare.cjs /path/to/kippoui-hikkoshi/index.html

計算の参照版は motonory-a/kippoui-hikkoshi 0d1b6240a73bbd2966ce96aed1ee370e737a1fec。HTML のハッシュを固定し、node scripts/source.cjs /path/to/index.html で抽出。ブラウザー用画面と計測タグには手を加えず、外部通信しない計算スクリプトだけを使用。比較では元の script を別の JS 実行環境に読み込む。1900年代以降の異なる生年月日1,000通りに対して2024年の各月を検査。全方位の判定と、順に8方位を割り当てた1方向ずつの月内の吉日一覧を比較。節入りの前後は別の単体試験でも検査。変更時は参照版・ハッシュ・期待値をレビューする。別の暦との正確さの検証は対象外。

設定は Expo config introspect の生成物で検査。配布用の署名、実機インストール、ストア登録は行っていない。

## 自宅と今日

- 自宅は任意。町丁目、緯度と経度、町名地図のタップ、現在地のいずれかから選び、登録ボタンで端末の保護領域に保存。生年月日はメモリのみ。町名は代表点で、道順や番地を示さない。
- 元データは kaiun-site の 7b2e3a2ebc4d9e5d488572b3ac32fda592a3d738。Geolonia 住所データ（CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ ）から町名と位置を加工。点数は含めない。node scripts/towns.cjs /path/to/kaiun-site/assets /path/to/kippoui-hikkoshi/index.html で再生成。RGの48分割で13は静岡。
- node scripts/screens.cjs はローカルのChromiumを使用（CHROMIUM_PATHで指定可）。React Native Webで上下24の余白、位置拒否、メモリ保存を模擬した画面検査。実機の代わりにはならない。
- 試験記録を有効にする時だけ EXPO_PUBLIC_COMPASS_TRIAL=1 npm run export を使う。通常の書き出しとは出力先が重なるので別に保管。実機手順は K4.md 参照。
npm test には Chromium が必要です。CHROMIUM_PATH で指定できます。未指定時は /usr/bin/chromium または Playwright の Chromium を使います。
参照データ更新時は node scripts/towns.cjs /path/to/kaiun-site/assets /path/to/index.html --check で出力2点を非破壊比較し、npm test の固定値との差も点検します。
