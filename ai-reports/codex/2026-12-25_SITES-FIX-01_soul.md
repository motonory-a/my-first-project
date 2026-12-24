## 要点
- CODEX-SITES-FIX-01 ／ 魂の系統鑑定 ／ main 2dc6b42 が基準。
- 連打時の設問飛ばし防止と先頭画像の優先読込。測定タグの変更なし。

## 直す前/直した後
2問目を連打した直後の表示は4/10から3/10に改善。次へ進むタイマーを一つに限定。結果の小さな文字を拡大し、最初の写真を先読み。判定式・選択肢は維持。

初回描画 276→304 ms。画像 151,534→151,534 B。

初期負荷の候補（修正後、ファイル容量上位）　/index.html（523,460 B）、/top.webp（151,534 B）、/favicon.svg（983 B）。

## Claudeに確認してほしいこと
連打や選択直後に戻る操作でも設問が欠けないか。

## 確かめた手順
幅320・390で通常、タップ、Enter、二度押しの各条件を実行。開始 → 生年月日 → 各問の先頭の選択肢 → 鑑定結果。計8条件で結果を表示。

幅390のローカルChromiumで新規コンテキストを前後交互に各3回実行し、初回コンテンツ描画と画像ファイル合計の中央値を記録。外部通信は遮断。画像は別ファイルのみでHTML内の埋込分を除外。公開環境の速度・検索順位への影響は未確認。

題名　大開運！魂の系統で選ぶ天然石ブレスレット｜全94種・生年月日で無料鑑定

説明　あなたの魂はどこから来た？ オリオン、プレアデス、地底の一族、神様、天使…全94種から、生年月日であなたの魂の系統と今年の運勢を無料で鑑定。相性診断も。ピッタリの天然石でつくる、世界で一つのブレスレットをご提案します。

構造化データ　WebSite、WebApplication、Person

検査対象HTML 136件。相対・ルート相対の内部リンク 137件をGitツリーと照合し、ファイル欠落 0件。指定タグ未検出 133件。対象範囲と一覧はリポジトリ内の報告を参照。

## 戻し方
取り込み前はPRを閉じる。取り込み後はこのPRだけをGitHubのRevertで取り消すPRを作成し、同じ手順で再検査する。

## 前後の画面写真

|幅|前|後|
|---|---|---|
|320|![前 320](2026-12-25_SITES-FIX-01_soul/before-320.png)|![後 320](2026-12-25_SITES-FIX-01_soul/after-320.png)|
|390|![前 390](2026-12-25_SITES-FIX-01_soul/before-390.png)|![後 390](2026-12-25_SITES-FIX-01_soul/after-390.png)|

## 検査したHTMLと指定タグ

対象は下記ファイルのみ。公開サーバーの応答、外部リンク、動的生成先の全件、サイト全体は未確認。

- bracelet/index.html　あり
- index.html　あり
- privacy/index.html　あり
- s/00.html　未検出
- s/01.html　未検出
- s/02.html　未検出
- s/03.html　未検出
- s/04.html　未検出
- s/05.html　未検出
- s/06.html　未検出
- s/07.html　未検出
- s/08.html　未検出
- s/09.html　未検出
- s/10.html　未検出
- s/11.html　未検出
- s/12.html　未検出
- s/13.html　未検出
- s/14.html　未検出
- s/15.html　未検出
- s/16.html　未検出
- s/17.html　未検出
- s/18.html　未検出
- s/19.html　未検出
- s/20.html　未検出
- s/21.html　未検出
- s/22.html　未検出
- s/23.html　未検出
- s/24.html　未検出
- s/25.html　未検出
- s/26.html　未検出
- s/27.html　未検出
- s/28.html　未検出
- s/29.html　未検出
- s/30.html　未検出
- s/31.html　未検出
- s/32.html　未検出
- s/33.html　未検出
- s/34.html　未検出
- s/35.html　未検出
- s/36.html　未検出
- s/37.html　未検出
- s/38.html　未検出
- s/39.html　未検出
- s/40.html　未検出
- s/41.html　未検出
- s/42.html　未検出
- s/43.html　未検出
- s/44.html　未検出
- s/45.html　未検出
- s/46.html　未検出
- s/47.html　未検出
- s/48.html　未検出
- s/49.html　未検出
- s/50.html　未検出
- s/51.html　未検出
- s/52.html　未検出
- s/53.html　未検出
- s/54.html　未検出
- s/55.html　未検出
- s/56.html　未検出
- s/57.html　未検出
- s/58.html　未検出
- s/59.html　未検出
- s/60.html　未検出
- s/61.html　未検出
- s/62.html　未検出
- s/63.html　未検出
- s/64.html　未検出
- s/65.html　未検出
- s/66.html　未検出
- s/67.html　未検出
- s/68.html　未検出
- s/69.html　未検出
- s/70.html　未検出
- s/71.html　未検出
- s/72.html　未検出
- s/73.html　未検出
- s/74.html　未検出
- s/75.html　未検出
- s/76.html　未検出
- s/77.html　未検出
- s/78.html　未検出
- s/79.html　未検出
- s/80.html　未検出
- s/81.html　未検出
- s/82.html　未検出
- s/83.html　未検出
- s/84.html　未検出
- s/85.html　未検出
- s/86.html　未検出
- s/87.html　未検出
- s/88.html　未検出
- s/89.html　未検出
- s/90.html　未検出
- s/91.html　未検出
- s/92.html　未検出
- s/93.html　未検出
- works/p/02ca809c2c.html　未検出
- works/p/03262dfc9a.html　未検出
- works/p/0766c41ab4.html　未検出
- works/p/16115e64f8.html　未検出
- works/p/204cb79d67.html　未検出
- works/p/25117ed9ad.html　未検出
- works/p/388516266b.html　未検出
- works/p/3c4b7bf5f4.html　未検出
- works/p/3e8444bb18.html　未検出
- works/p/4b8da7436c.html　未検出
- works/p/4d6d16d889.html　未検出
- works/p/50efa62da4.html　未検出
- works/p/571e38f85d.html　未検出
- works/p/615d0d795a.html　未検出
- works/p/6c6f1955ed.html　未検出
- works/p/76e49061bf.html　未検出
- works/p/79ff5c0ef9.html　未検出
- works/p/95eca404ea.html　未検出
- works/p/9bf40d9bfa.html　未検出
- works/p/a3ada6c577.html　未検出
- works/p/a49e3b2569.html　未検出
- works/p/ad3a235e05.html　未検出
- works/p/b2920f83e6.html　未検出
- works/p/b2c575e555.html　未検出
- works/p/b36087c4ac.html　未検出
- works/p/b58b721e9a.html　未検出
- works/p/b933f63fe8.html　未検出
- works/p/ba43d8c0d6.html　未検出
- works/p/bf5f4f62b0.html　未検出
- works/p/c599d797ff.html　未検出
- works/p/c5ab2aac5b.html　未検出
- works/p/c679a15731.html　未検出
- works/p/cbb414ccc5.html　未検出
- works/p/d9c28367c5.html　未検出
- works/p/f1a6df06ab.html　未検出
- works/p/f269236045.html　未検出
- works/p/f379454544.html　未検出
- works/p/f7c7e7259e.html　未検出
- works/p/fcee29e3f7.html　未検出
