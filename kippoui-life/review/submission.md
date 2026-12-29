# 開運！吉方位ライフ　A02 審査用の下書き

## 掲載文
**開運！吉方位ライフ**
今日はどちらへ？ 生年月日で見る、散歩のヒント。

生年月日を入力すると、九星気学にもとづく今日の方位と、年・月・日で重なる方位を表示します。町名地図で近くの町を探したり、対応端末で方位磁石を使ったりできます。自宅の登録や位置情報の許可は任意です。方位はお出かけの参考です。経路案内には使えません。

**Kippoui Life**
Find a direction for your next walk.

Enter your birth date to explore daily Nine Star Ki directions and see which ones overlap across the year, month and day. Browse nearby towns in Japan or use the compass on compatible devices. Saving a home point and granting location access are optional. For recreation, not navigation. The interface is in Japanese.

## 画像8枚の見出し
|順|撮影状態|日本語|English|
|---|---|---|---|
|1|今日の方位・入力前|今日はどちらへ？|Which way today?|
|2|架空の生年月日を入力|生年月日で調べる|Enter a birth date|
|3|日盤の結果|今日の方位を角度で見る|See today’s bearings|
|4|年・月・日の共通欄|重なる方位もひと目で|Compare year, month and day|
|5|自宅・地図の町名検索|町名から探せます|Search by town|
|6|東京駅付近の地図|地図の上が北|North is up|
|7|試験欄のない対応端末で測定|端末を向けて方位を確認|Check a bearing|
|8|許可拒否時の戻り口|磁石なしでも使えます|Explore without a compass|

公開用は実在の自宅や本人の生年月日を使わず、両OSの実際の表示で撮る。英語見出しでも日本語UIを維持する。

## データ申告と年齢の回答案
|項目|回答候補と根拠|
|---|---|
|Apple App Privacy|運営者による収集なし、トラッキングなし。生年月日は Today.js の入力と計算の状態だけ。位置許可そのものは外部収集ではない。|
|Google Play データセーフティ|第三者と共有なし、端末外収集なし。位置はおおよそ・正確とも任意で使用中だけ。アカウント作成なし、削除要求の対象アカウントなし。通信暗号化は収集なしの場合は非該当。|
|位置・削除|src/compassLogic.js の watch で使用中許可、真北が得られない場合だけ補正用の位置取得。src/places.js 64〜85行は候補取得、登録した地点名・緯度・経度の端末内保存と削除。app.json で背景測位を無効化。端末の設定から許可取消可。|
|広告・機能|広告、購入、外部チャット、利用者投稿、自由なWeb閲覧、位置の他者共有はなし。アプリ内の町名データを使う。|
|年齢質問|暴力、性、薬物、恐怖、賭博・くじ、医療助言はなし。占い・精神文化を直接問われたら九星気学の娯楽と明記。児童専用扱いなし。区分は各ストアの質問票の算出結果を本人が確認。|

対象は通常版だけ。外部SDK・更新通信・クラッシュ報告の有無を署名済み配布候補で再確認し、端末外に出るデータがあれば申告を書き直す。試験版は端末に仮名、角度、精度等を最大10件保存するので配布しない。日英規約・プライバシーは src/legal.json。運営名・窓口・施行日と両公開URLは本人承認後に確定し、案の表示を外す。

## 審査担当者へ
ログイン・購入不要。今日の方位で19900415を入力し「今日の方位を見る」を押します。「方位磁石」→「磁石で測る」で位置許可を断り、「地図・文字で見る」で結果に戻れます。「町名地図を開く」で地図を確認できます。位置情報を許可すると対応端末で真北の補正に使います。候補は「この地点を自宅に登録」を押した時だけ保存します。削除は「自宅・地図」→「自宅の登録を消す」→「登録を削除する」。規約は画面下部にあります。

No account or purchase is required. In 今日の方位 enter 19900415 and tap 今日の方位を見る. Open 方位磁石, tap 磁石で測る and deny location. Tap 地図・文字で見る to return to the results and 町名地図を開く for the map. If allowed, location supports true north correction on compatible phones. Only tapping この地点を自宅に登録 saves a home point. Remove it via 自宅・地図 → 自宅の登録を消す → 登録を削除する. Terms and privacy are at the bottom.

## アイコン
代表が選んだA(深緑・金の羅針輪、DOT-ICON-TWOAPPS-01)を反映済み。iPhone 用1024角(透過なし)、Android の前景・背景・単色版、起動画面(丸く切った絵)、ウェブ用は assets 内、Play 用512角は review/google-play-512.png。実機で丸・角の切れ方、テーマ色、起動画面を確認する。ストア画像8枚は別。権利面の類似調査は未実施。
