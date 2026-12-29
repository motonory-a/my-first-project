# KANTEI-APP-01 ・ TAMASHII-BRACELET-01
## 要点
- 12と13（S6〜S8）です。#31 と同じ main d4d0eb2 から分けました。Android配布設定は #31 にあります。
- サイトの石選びと既存の完成図描画を構文木から取り出しました。鑑定エンジン再生成結果は従来とバイト一致です。
- 石の交換、配列3種、端末に3件までの保存・再表示・削除に対応。保存内容は絵の再現用の配置と乱数の種などです。ショップへの導線は最下部に1つです。
- 相性画面で既存のカードをPNGにして保存・共有できます。呼び名や日付は画像を作る部品に渡しません。共有先は本人が選びます。

## 直す前/直した後
店や相談先を開くだけだった画面で、組み合わせを作って端末内で見返せます。相性は結果の下の「相性を1枚の画像にする」からプレビューを見て保存・共有できます。価格、商品ID、無料の人数、鑑定の計算・結果文、サイトは変更していません。

## Claudeに確認してほしいこと
別担当の点検で実機のオフライン描画、再起動後の復元、iOS「ファイルに保存」、Androidのフォルダ選択と両OSの共有・取消を確認してください。商品担当に下記4種の現行取扱いと素材単位の案内可否を確認してください。

## 仮に置いた物
高次元SHOPがアクセス制限中のため、過去の掲載資料で確認できた4種だけを使い「仮のデータ」と画面に明記。販売中・在庫・この組み合わせでの受注可否は未確認です。照合元は AI共有 の SHOP-TEXT-01 商品別見直し（暫定）。店舗側は変更していません。

|素材|掲載商品の番号|
|---|---|
|ヒマラヤ水晶|95352983|
|オニキス（組み合わせ品）|95353610|
|アマゾナイト|95353230|
|北投石|86348185|

S9の正式な台紙は未使用です。既存の系統画像、カード、配色、サイトの描画を使用しています。画像を新規に描いていません。

## 検査
- node --test test/check_bracelet.mjs は実装前4件失敗、後4件合格。600日×制限なしと店舗限定×3案の3,600案でサイトの計算と一致。店舗限定はサイトでも同じ除外条件で比較しています。94系統の画像用データを検査しました。
- node scripts/build_bracelet.mjs --check、npm test（17回の検査実行と6時間帯の比較）、npx expo export -p ios -p android -p web --max-workers 2 が合格。更新時は node scripts/build_engine.mjs と node scripts/build_bracelet.mjs の順に実行します。
- 幅320・360・393・430、通常と文字・行高1.3倍の8条件をChromiumで確認。配列変更、石の交換、保存上限、再読込後の絵の一致、削除、PNG保存、模擬共有を検査。実際に送信していません。画面写真と保存PNGは下記です。
- 実機・実際の共有先・ストアは未検査。取り込み、公開、EASビルドはしていません。

## 画面写真

stone

[320×1](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-bracelet-01/ios-app/ai-reports/codex/KANTEI-APP-01/bracelet/stone-320-1.png) [320×1.3](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-bracelet-01/ios-app/ai-reports/codex/KANTEI-APP-01/bracelet/stone-320-1.3.png)
[360×1](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-bracelet-01/ios-app/ai-reports/codex/KANTEI-APP-01/bracelet/stone-360-1.png) [360×1.3](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-bracelet-01/ios-app/ai-reports/codex/KANTEI-APP-01/bracelet/stone-360-1.3.png)
[393×1](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-bracelet-01/ios-app/ai-reports/codex/KANTEI-APP-01/bracelet/stone-393-1.png) [393×1.3](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-bracelet-01/ios-app/ai-reports/codex/KANTEI-APP-01/bracelet/stone-393-1.3.png)
[430×1](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-bracelet-01/ios-app/ai-reports/codex/KANTEI-APP-01/bracelet/stone-430-1.png) [430×1.3](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-bracelet-01/ios-app/ai-reports/codex/KANTEI-APP-01/bracelet/stone-430-1.3.png)

![幅360](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-bracelet-01/ios-app/ai-reports/codex/KANTEI-APP-01/bracelet/stone-360-1.png)

match

[320×1](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-bracelet-01/ios-app/ai-reports/codex/KANTEI-APP-01/bracelet/match-320-1.png) [320×1.3](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-bracelet-01/ios-app/ai-reports/codex/KANTEI-APP-01/bracelet/match-320-1.3.png)
[360×1](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-bracelet-01/ios-app/ai-reports/codex/KANTEI-APP-01/bracelet/match-360-1.png) [360×1.3](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-bracelet-01/ios-app/ai-reports/codex/KANTEI-APP-01/bracelet/match-360-1.3.png)
[393×1](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-bracelet-01/ios-app/ai-reports/codex/KANTEI-APP-01/bracelet/match-393-1.png) [393×1.3](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-bracelet-01/ios-app/ai-reports/codex/KANTEI-APP-01/bracelet/match-393-1.3.png)
[430×1](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-bracelet-01/ios-app/ai-reports/codex/KANTEI-APP-01/bracelet/match-430-1.png) [430×1.3](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-bracelet-01/ios-app/ai-reports/codex/KANTEI-APP-01/bracelet/match-430-1.3.png)

![幅360](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-bracelet-01/ios-app/ai-reports/codex/KANTEI-APP-01/bracelet/match-360-1.png)

card

[320×1](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-bracelet-01/ios-app/ai-reports/codex/KANTEI-APP-01/bracelet/card-320-1.png) [320×1.3](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-bracelet-01/ios-app/ai-reports/codex/KANTEI-APP-01/bracelet/card-320-1.3.png)
[360×1](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-bracelet-01/ios-app/ai-reports/codex/KANTEI-APP-01/bracelet/card-360-1.png) [360×1.3](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-bracelet-01/ios-app/ai-reports/codex/KANTEI-APP-01/bracelet/card-360-1.3.png)
[393×1](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-bracelet-01/ios-app/ai-reports/codex/KANTEI-APP-01/bracelet/card-393-1.png) [393×1.3](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-bracelet-01/ios-app/ai-reports/codex/KANTEI-APP-01/bracelet/card-393-1.3.png)
[430×1](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-bracelet-01/ios-app/ai-reports/codex/KANTEI-APP-01/bracelet/card-430-1.png) [430×1.3](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-bracelet-01/ios-app/ai-reports/codex/KANTEI-APP-01/bracelet/card-430-1.3.png)

![幅360](https://raw.githubusercontent.com/motonory-a/my-first-project/refs/heads/codex/tamashii-bracelet-01/ios-app/ai-reports/codex/KANTEI-APP-01/bracelet/card-360-1.png)
