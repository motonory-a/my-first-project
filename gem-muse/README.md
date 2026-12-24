# GEMMUSE-APP-01　石を見比べる試作

Expo SDK 58、日英、iOS と Android。Omikuji Lens の画面部品を流用。キャラの絵は未収録。既存の石名と担当名だけを使う。公開用の設定や購入、外部AIの呼び出しは含まない。

## 実行と検査

Node 24 を使用。gem-muse/ で実行する。

```sh
for d in accuracy server app; do (cd "$d" && npm ci && npm test) || exit 1; done
cd app
npm run export -- --max-workers 2
# Playwright の Chromium がある場合。システム版は CHROMIUM に場所を指定する
node test/screens.mjs
```

手元で試すときは app で npm start -- --offline。設定画面から同意取り消しと「分かりません」の見本を選べる。表示名は app/name.js の APP_NAME、仮の識別子は app/app.config.js。写真アクセスと撮影の許可説明は日英で用意。レイアウトは Omikuji Lens の app/src/ui.js が元。

- 同意は起動ごと。図鑑は同意不要。写真は長辺1,092px以下に再圧縮し JPEG の APP、コメント、画像末尾の付属情報を外す。失敗時もアプリ内の一時コピーを片付ける。選択元の写真は消さない。
- この版では端末内の模擬処理だけを使う。選んだ写真の内容によらず、通常は先頭3件を見本として表示する。相談や購入はない。端末には試行回数と、報告ボタンを押した累計だけを残す。試作の報告は運営に届かない。
- 通常の画面は app/src/local.js の trial を呼ぶ。外部接続は未実装。server/local.mjs は画面と同じ submit からローカル Worker へ接続する試験。Miniflare 5.20261216.0 が解決できる環境で server から node local.mjs。確認した配線を外部に移す前に送信先・同意文・本人認証・報告先・審査要件の再点検が必要。
- サーバーは POST /read で consent が true、device が英数字等16〜64文字、image が付属情報なしの JPEG の base64 の場合に受理。2,100,000バイトを超える本文を拒否。MOCK_CASE は demo（3候補）、other（石でない）、unknown（不明）。候補は id と near（close / possible）のみ。写真の保存、ログ、AIへの送信なし。
- UTC 日替わり。1つの Durable Object の単一トランザクションで個人別・全体・費用を同時に予約。無料3回/日。会員30回/日かつ300回/月。会員は運営側の MEMBERS に有効な登録がある場合のみ。未接続のため通常は全員無料。端末が申告した会員区分は使わない。仮番号の作り直し対策と課金連携は公開前に必要。番号のハッシュと当月回数は翌月のアラームで古い分を順次削除。全体集計は直近の利用日1件。実データの投入不可。
- wrangler.toml の仮設定は1日1,000件、単価上限2,000、日額1,000,000（単位は百万分の1米ドル）。整数で事前に引き当てるので最大500件。見積り用の仮単価。実運用時はモデル、画像、入出力トークン上限、再試行の最悪費用を確認してから設定する。

## 50種の差し替え

[主要50種案](https://drive.google.com/open?id=1uVd-08dd7MF7K096kN3SRxQBO4Z4EJtm) の順序。scripts/selection.json の番号と英名を編集し、次を実行する。

```sh
node scripts/extract.mjs /path/to/ishiken369/data/chars.js
```

元データは ishiken369 2d28a94。369人から n、stone、name の3項目を取り出し、英名を合わせる。app/src/catalog.mjs を画面、サーバー、採点で共有。採点の番号は主要50種案の行番号と異なる。広い分類は暫定でアルマンディンガーネット100、ピンクトルマリン108、モスアゲート46、ホワイトカルセドニー36、レッドジャスパー54に絞った。真珠はパール185、琥珀はアンバー181、翡翠はジェダイト161。正式な採点前に範囲を確定する。

## 採点

accuracy/private/ に写真と UTF-8 の cases.csv を置く。写真は長辺1,092px以内の JPEG、1枚1.5MiB以内。正解 id と順位順の候補を入力。分からない行も分母に含める。写真は1〜100枚。実データをコミットしない。

```csv
file,id,first,second,third
sample1.jpg,84,91,92,84
sample2.jpg,91,,,
```

accuracy で node score.mjs private を実行。全体・石別の枚数、正解数、上位3件に正解が入る割合を表示。写真名は出力しない。実行時は候補を表から読む。外部AI用の命令は許可フラグがあっても停止する。実写真の精度を測る G5 は別工程。
