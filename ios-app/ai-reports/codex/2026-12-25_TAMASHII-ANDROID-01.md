# KANTEI-APP-01 ・ TAMASHII-ANDROID-01
## 要点
- S1〜S5。Androidの識別子は jp.co.ryuride.tamashii。不要な権限4件を除外。preview は APK、production は AAB。Web は画面検査用です。
- 通知は許可より先にチャンネルを作成。朝の次の30回を予約し、設定変更と取消を順番に処理します。
- Androidの定期購入だけプラン名を除いて照合。買い切りとiOSは完全一致。解約、規約、購入説明をOS別にしました。
- Androidの戻る操作は図鑑のモーダル、履歴、最初の画面の順です。日付欄を1行にし、操作領域を48以上に調整しました。
- 本番時だけ両OSの購入設定、EAS番号、仮アイコンを検査します。サイト、価格、商品ID、無料範囲、鑑定結果は変更していません。

## 直す前/直した後
幅360では「日」の中心が他の欄より40px下でした。修正後は幅320・360・393・430、文字1倍・1.3倍の全8条件で縦ずれ0、入力文字の欠けなし。写真はChromiumでのローカル表示です。1.3倍は文字と行高の拡大による近似です。

## Claudeに確認してほしいこと
別担当が下記の試験を再実行し、Androidで戻る順、通知の入れ替え、解約先を実機で確認してください。利用規約は仮にGoogle Play標準規約へ案内しています。固有規約とプライバシー文は文章担当に再確認をお願いします。

## 検査
- 変更前の追加試験 node --test test/check_mobile.mjs は失敗。変更後は8件合格。通知・商品は模擬です。
- npm test は17回の検査実行と6時間帯の一致判定に合格。npx expo export -p ios -p android -p web --max-workers 2 成功。
- 作業用コピーだけで npx expo prebuild -p android --no-install を実行。Manifestの権限4件の除外と通知画像を確認。
- npm run check:release は未設定を検出して終了1、EAS_BUILD_PROFILE=preview node scripts/check_release.mjs は終了0。

## 仮に置いた物と未確認
既存の仮アイコンをAndroid前景にも使用。通知は既存サイトのマークを白単色の96×96に変換。正式アイコン決定後に前景432×432と単色96×96を差し替えてください。EAS番号と実際の購入設定は未入力。実機、ストア、実際の配信と購入は未検査です。EASビルド・公開・取り込みはしていません。

## 画面写真

date

[320×1](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-android-01/ios-app/ai-reports/codex/KANTEI-APP-01/android/date-320-1.png) [320×1.3](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-android-01/ios-app/ai-reports/codex/KANTEI-APP-01/android/date-320-1.3.png)
[360×1](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-android-01/ios-app/ai-reports/codex/KANTEI-APP-01/android/date-360-1.png) [360×1.3](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-android-01/ios-app/ai-reports/codex/KANTEI-APP-01/android/date-360-1.3.png)
[393×1](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-android-01/ios-app/ai-reports/codex/KANTEI-APP-01/android/date-393-1.png) [393×1.3](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-android-01/ios-app/ai-reports/codex/KANTEI-APP-01/android/date-393-1.3.png)
[430×1](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-android-01/ios-app/ai-reports/codex/KANTEI-APP-01/android/date-430-1.png) [430×1.3](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-android-01/ios-app/ai-reports/codex/KANTEI-APP-01/android/date-430-1.3.png)

![幅360](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-android-01/ios-app/ai-reports/codex/KANTEI-APP-01/android/date-360-1.png)
