## 要点
- CODEX-WORDS-02 「直す」5件。main 2dc6b42 が土台。
- LINEでの確認と送信を区別。見出し、贈り物の質問、西暦の例を整理。
- 英語・繁体字は母語の人の確認がまだです。

## 直す前/直した後
|ID|ファイル|元の文・表示例|変更案・表示例|
|---|---|---|---|
|S55|index.html|入力した内容はこのサイトには保存されず、次のボタンでLINEのメッセージとしてアッキーに届きます。|入力内容は端末に一時保存されます。LINEが開いたら、内容を確認して送信してください。|
|S56|index.html|LINEでアッキーに送る|LINEで相談文を確認する|
|S62|index.html|Only Here|この鑑定でできること|
|S64|index.html|贈る相手に、どんな運を届けたい？|どんな願いを込めて贈りますか？|
|S67|index.html|生まれた年は西暦4けたで入力してください|生まれた年を西暦4桁で入力してください（例 1980）|

## Claudeに確認してほしいこと
S55は相談内容を端末のsessionStorageに一時保存する実装に合わせました。保存しないという原案との差を確認してください。LINE送信はしていません。

## 検査
Chromium の幅320・393で修正前後の代表画面を比較し、変更後の検査対象に横のはみ出しなし。実機未確認。
対象文の未特定は0件。回数や点数が変わる文は生成箇所で照合。取り込み・公開・ストア文変更・有料追加なし。

## 画面比較

|場面・幅|直す前|直した後|
|---|---|---|
|line 320|![line 320 before](2026-12-24_CODEX-WORDS-02_soul/line-320-before.png)|![line 320 after](2026-12-24_CODEX-WORDS-02_soul/line-320-after.png)|
|line 393|![line 393 before](2026-12-24_CODEX-WORDS-02_soul/line-393-before.png)|![line 393 after](2026-12-24_CODEX-WORDS-02_soul/line-393-after.png)|
|intro 320|![intro 320 before](2026-12-24_CODEX-WORDS-02_soul/intro-320-before.png)|![intro 320 after](2026-12-24_CODEX-WORDS-02_soul/intro-320-after.png)|
|intro 393|![intro 393 before](2026-12-24_CODEX-WORDS-02_soul/intro-393-before.png)|![intro 393 after](2026-12-24_CODEX-WORDS-02_soul/intro-393-after.png)|
