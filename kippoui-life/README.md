# 開運！吉方位ライフ

日本語の試験用アプリ。Expo SDK 58、Node 24。識別名 jp.co.ryuride.kippouilife は案。未選定の絵やアイコンを追加しない。画面にはサイトの既存色と標準部品を利用。

- npm ci
- npm test
- npm run export（iOS は dist、Android は dist-android）
- node scripts/compare.cjs /path/to/kippoui-hikkoshi/index.html

計算の参照版は motonory-a/kippoui-hikkoshi 0d1b6240a73bbd2966ce96aed1ee370e737a1fec。HTML のハッシュを固定し、node scripts/source.cjs /path/to/index.html で抽出。ブラウザー用画面と計測タグには手を加えず、外部通信しない計算スクリプトだけを使用。比較では元の script を別の JS 実行環境に読み込む。1900年代以降の異なる生年月日1,000通りに対して2024年の各月を検査。全方位の判定と、順に8方位を割り当てた1方向ずつの月内の吉日一覧を比較。節入りの前後は別の単体試験でも検査。変更時は参照版・ハッシュ・期待値をレビューする。別の暦との正確さの検証は対象外。

設定は Expo config introspect の生成物で検査。配布用の署名、実機インストール、ストア登録は行っていない。
npm test には Chromium が必要です。CHROMIUM_PATH で指定できます。未指定時は /usr/bin/chromium または Playwright の Chromium を使います。
