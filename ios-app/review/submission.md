# 魂の系統鑑定　提出資料案　A01
価格・掲載内容は審査用ビルドとストアで突合後に確定する。会社の承認前。日英の規約とプライバシーの原稿はアプリが直接読む src/legal.json の terms と privacy。設定と購入前、初回説明からオフラインで閲覧できる。ストア標準条項へのリンクは補足として区別。承認後に案の表示を外し、制定日・運営窓口・公開URLを確定する。

## 掲載文
**魂の系統鑑定**
生年月日で読む、あなたの物語と石の組み合わせ

生年月日から、94種類の中であなたに重なる物語を読みます。今日のひとことを開いたり、大切な人との相性を1枚の画像にしたり。4種類の天然石の見本を使って、ブレスレットの配置も試せます。見本は在庫や注文と連動しません。

基本鑑定と今月のカレンダーは無料。相性の無料登録は1人です。深掘り鑑定は買い切り、深掘りパスは月額または年額の自動更新で、期間中は買い切り対象も読めます。料金・更新条件は購入画面で確認できます。占いと石の意味を楽しむ読み物です。将来や効果を保証しません。

**Soul Reading**
A daily story and a bracelet to design

Enter a birth date to discover one of 94 stories. Read a daily message, explore compatibility, save a card or arrange a bracelet using four sample stones. Samples do not represent stock or an order. The app and its readings are in Japanese.

Basic readings, this month’s calendar and one saved compatibility profile are free. An optional one-time purchase unlocks the in-depth reading. Auto-renewing monthly and yearly passes include that reading while active. Check the purchase screen for prices and terms. For entertainment only. No prediction or effect is guaranteed.

## 画面8枚の見出し
|画面|日本語|English|
|---|---|---|
|今日|今日のひとことを開く|Start with today’s message|
|鑑定|94の物語の中から|Find your story among 94|
|図鑑|気になる系統を読む|Explore the collection|
|相性|ふたりの相性を見てみよう|Explore two readings together|
|画像確認|相性を1枚のカードに|Make a compatibility card|
|石の提案|3つのデザインを見比べる|Compare three designs|
|組み替え|石を選び直して保存|Swap stones and save|
|カレンダー|今月の流れを見る|Explore this month’s calendar|

架空の日付を使い、画面上の呼び名・生年月日が不要な構図で撮影。パス限定部分を写す場合は有料と記す。購入商品の審査用に月額・年額・買い切りの価格、更新条件、復元の実画面も別に確保する。

## データ申告案
- iOS App Privacy は購入機能を有効にする前提で収集あり。購入履歴とRevenueCatのアプリ利用者識別子を機能提供、購入確認・復元目的で申告。識別子に紐づくため関連付けありで仮置き。追跡なし。カード番号にはアクセスしない。src/purchases.js 17–39、src/billing.js 4–18。
- Google Play データセーフティは購入履歴、ユーザーIDを収集ありとして照合。委託先としてのみ処理する契約なら共有の例外の適用を確認。収集の任意性は購入ボタンだけで判断しない。SDK初期化時の端末ID、IP、診断、利用イベント、暗号化、削除窓口と保存期間は実設定で確定。本人の氏名・メール・位置を要求する機能なし。
- 両OSで生年月日・呼び名・石の組み合わせは端末内。設定から削除。サーバーアカウント作成なし。src/journal.js 25–48、App.js 432, 543–546, 712。通知は任意のローカル予約（src/notify.js）。画像は利用者が保存先・共有先を指定（src/exportCard.js 7–22）。運営への自動送信なし。外部店舗への遷移と端末バックアップを区別する。
- 年齢質問案は占い・精神世界の読み物。暴力、賭博、性的表現、公開投稿、利用者間チャット、医療診断なし。外部リンクとアプリ内購入あり。最終年齢区分は実際の質問票と全画像を確認して確定する。

## 審査員向け案内
ログインは不要です。初回説明を読み、架空の生年月日で「鑑定」「今日」「相性」を確認できます。相性は1人まで無料登録でき、登録の削除は確認後に確定します。石のデザインは見本です。購入は月額・年額のパスと買い切りの深掘り鑑定で、パスの有効中は買い切り対象も読めます。設定から復元と入力の全消去ができます。通知は任意です。

No sign-in is required. Use a fictional birth date to try 鑑定 (Reading), 今日 (Today) and 相性 (Compatibility). One saved profile is free. Deleting a profile requires confirmation. Bracelet designs are examples only. The optional monthly or annual pass includes the in-depth reading while active. The reading is also available as a one-time purchase. 設定 (Settings) offers purchase restoration and local data deletion. Notifications are optional.

## 代表決定のアイコンB（金の輪）
DOT-KANTEI-ICON-02 の7用途を反映。Google Play用は review/google-play-512.png。iPhone・Android前景／背景／単色・通知・起動は assets 内。納品時のSHAと全指定先を npm test で照合。実機でアイコンのマスク、テーマ、通知、両OSの起動時の余白を確認する。実際の画面写真と本番設定の確認は別に残る。
