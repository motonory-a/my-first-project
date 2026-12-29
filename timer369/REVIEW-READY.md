# みろく自習室　ストア掲載と審査の原稿

販売方式は未確定（pending）。このままでは提出できません。以下のプロ・購入・復元・CSVの説明と審査手順は買い切りが承認された場合だけ使用します。無料版を選んだ場合はこれらを削除し、購入関連の申告も配布物に合わせて見直します。

日英とも案。金額、規約の改定日、提出日をこの文書では定めません。画面と実際のストア表示を照合してから使ってください。

## 掲載案

|欄|日本語|English|
|---|---|---|
|名称|みろく自習室|Miroku Study Room|
|短い説明|集中30分、休憩6分。今日の積み重ねを手元に。|Focus for 30 minutes, rest for 6 and keep your progress on your phone.|
|サブタイトル|集中と休憩を刻むタイマー|A focus and break timer|
|分類案|仕事効率化|Productivity|

「開始」を押したら、目の前の勉強や作業へ。30分集中したら6分休み、3回ごとに18分の長い休憩を取れます。途中の一時停止もできます。記録の画面で集中した時間を振り返り、節目ごとに増える札を見てみましょう。

会員登録は不要です。お知らせは任意です。消灯中のお知らせは端末設定によって遅れる場合があります。記録はスマホに残ります。買い切りの「369 プロ」ではテーマ色、集中と休憩の長さ、1日のゴールを選べ、記録をCSVで書き出せます。

Tap Start to begin studying or working. Focus for 30 minutes, take a 6-minute break and enjoy an 18-minute break every third round. Pause when needed. Look back at your focus time and see the cards you have earned.

No sign-in is required. Reminders are optional and may be delayed by device settings while the screen is off. Records stay on your phone. The optional one-time 369 Pro purchase unlocks theme colors, custom intervals, a daily goal and CSV export.

## 画面写真の見出し

|順と撮る画面|日本語|English|
|---|---|---|
|1 開始前|まずは30分|Start with 30 minutes|
|2 集中中|必要なときは一時停止|Pause when you need to|
|3 休憩|6分、ひと休み|Take a 6-minute break|
|4 長めの休憩|3回ごとに18分|Rest for 18 minutes every third round|
|5 記録|今日の集中を振り返る|Review your focus time|
|6 札|節目に集まることばの札|Collect cards at milestones|
|7 設定|お知らせはお好みで|Choose whether to get reminders|
|8 時間設定と書き出し|369 プロ（買い切り）で時間の変更とCSV出力|Customize intervals and export CSV with 369 Pro (one-time purchase)|

架空の記録と各言語の実機画面を使用。無料と有料の境目を隠さない。共有先、個人の通知、アカウントを写さない。端末別の画像寸法は提出時にストアで確認。

## データ申告の照合表

|質問|両OSの回答案と根拠|
|---|---|
|端末内の記録・設定|外部収集なし。src/persist.js、store.js に開始・終了・完走と設定。Android は app.json の allowBackup=false。OSのバックアップと当社収集は区別。|
|通知・許可|src/notify.js と notify_core.js の端末内予約。外部配信なし。通常通知も Android の正確なアラームも任意。SCHEDULE_EXACT_ALARM を使い、常時許可や位置は要求しない。|
|書き出し・消去|src/exporter.js と App.js の eraseAll。本人操作で共有先を選択。運営者の受取なし。途中の区間・記録・札・端末内の控え・書き出し用一時ファイルが対象。設定と購入権は維持。外部コピーは利用者が保存先で管理。|
|Apple App Privacy|購入有効版は購入履歴とアプリ利用者IDの収集ありを前提に、機能提供・復元。匿名IDと取引が結び付くため関連付けありで仮置き。広告追跡なし。カード番号は取得しない。|
|Google Play データセーフティ|購入履歴とユーザーIDは収集ありで仮置き。src/purchases.js は起動時も確認。買わない人の通信も照合し、任意と即断しない。委託先の扱い、端末ID・診断・利用状況・IP、保持期間、暗号化、削除窓口を配布SDKと契約に照らすまで未確定。|
|その他|会員登録、広告、ユーザー間通信、賭け、位置、録音なし。アプリ内購入あり。年齢区分は本人が回答後の算出値を確認。|

規約は legal/terms.html 第2項、個人情報は legal/privacy.html 第4項の日英を変更。復元、返金先、外部の控え、通知拒否を照合。従来の改定日表記は引き継いだだけで、採用・更新は未決定。

## 審査担当者への案内

ログイン不要です。「タイマー」で開始し、通知を断っても一時停止と再開ができます。「記録」で履歴と札を確認できます。「設定」で表示と言語を切り替え、「記録を全部消す」の確認で取消または消去を選べます。消去時は進行中のタイマーも止まります。通知や正確なアラームは任意です。369 プロは買い切りです。「設定」から同じストアアカウントで購入を復元できます。プロでは時間の変更と「記録」からのCSV出力を試せます。

No login is required. Start the timer, decline notifications, then pause and resume. Open Records to see sessions and cards. In Settings, change the language or appearance. Choose Erase all records to cancel or confirm. Confirming stops a running timer. Notifications and exact alarms are optional. 369 Pro is a one-time purchase. Use Restore purchase in Settings with the original store account. Pro allows custom intervals and CSV export from Records.

## 実機での20分・15手（1台ごと）

架空データ専用の試験端末で行います。事前に試験用のプロ状態と過去の架空記録を用意。実課金・外部共有・本人の記録削除はしません。

|分|操作|合格の印|
|---|---|---|
|0–1|1 起動して設定を開く|登録不要、言語とテーマが選べる|
|1–2|2 集中5分、休憩1分にする|設定が反映される|
|2–3|3 開始を続けて2回押し、通常通知を断る|集中が1回だけ進む|
|3–4|4 一時停止し10秒後に再開|止めた間が加算されない|
|4–5|5 別アプリへ移り、戻る|残り時間に飛びがない|
|5–7|6 消灯、終了直前に復帰|音や予約の重複なし|
|7–8|7 終了後に記録を開く|完走1回、集中5分|
|8–9|8 通常通知だけ許可。Androidでは正確なアラームを断る|タイマーを使え、案内で設定を選べる|
|9–10|9 次の集中を開始して消灯|カウント開始|
|10–14|10 省電力状態で待ち、復帰|予約の遅れと音の回数を記録。正確な通知は保証しない|
|14–15|11 再起動して記録を見る|完走は計2回増加。二重記録なし|
|15–16|12 CSVの共有画面を開いて取消|外部送信せず戻れる|
|16–17|13 文字を大きくして英語に切替、日本語に戻す|ボタンが読め、戻れる|
|17–18|14 再度開始、設定で全消去を選び「やめる」|進行と記録が残る|
|18–20|15 全消去を確定、再起動|進行、予約、札と記録が消え、設定と権利は残る|

## アイコン注文案

2026-12-26:代表がAを選び、アプリに反映済み(下の注文文は記録)。実機での丸・角の切れ方、お知らせの印、起動画面の確認と、ストア画像は残り。

dotへ。暗めの背景に、開いた本と一つの時計の針。文字、数字、ブランドロゴを入れず、48pxでも針が分かる線に。既存案があれば優先。原画はレイヤー別。iOS共通原画1024角RGB不透過1枚、起動用1024角透過1枚、Androidストア512角1枚、前景と単色用1024角透過各1枚（主形を中央61%以内）、通知用96角白透過1枚。角丸はOSに任せる。app.json の起動用とアイコンを別指定し、仮ファイル名のまま渡さない。
