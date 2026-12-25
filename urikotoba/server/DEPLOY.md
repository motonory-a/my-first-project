# ウレコトバ 公開の手順書(代表と総合担当がやること)

AI(Claude)は、お金と鍵に触れる作業(公開・鍵の作成と登録・課金の設定・ストアへの提出・お金のかかるAIの呼び出し)をしていません。
**本番の公開は、代表の許可が出てから**、この手順書のとおりに進めてください。作り方は omikuji-lens(japan-power-spots リポジトリ)と同じです。

---

## A. 代表にお願いする最後の一手(3つだけ)

1. **Anthropic の鍵を作る**
   開くページ: https://console.anthropic.com/settings/keys
   「Create Key」を押し、名前は `urikotoba-server` にする。出てきた鍵(`sk-ant-` で始まる)は、総合担当が出す貼り付け欄(下の B-3)に貼る。チャットには貼らない。
2. **Anthropic の使いすぎ止め(月の上限)を決める**
   開くページ: https://console.anthropic.com/settings/limits
   おすすめは最初は **15ドル**(サーバー側でも、1か月およそ2,000円=約12.7ドルで止まる。下の D。その外側の、二重の守り)。D の金額を上げるときは、こちらも一緒に上げる。
3. **RevenueCat の秘密キーを貼る**(月額・年額の確認用。B-4 のとき)
   開くページ: https://app.revenuecat.com/ →(プロジェクト)→ API keys → 「+ New secret API key」(権限は読み取りだけ)。

---

## B. 総合担当がやる公開手順

前提:Cloudflare は **無料プランのまま**でよい(回数の記録係は無料でも使える Durable Object の SQLite 方式。KV は使わない)。

1. Cloudflare にログイン(初回だけ)
   ```
   cd urikotoba/server
   npx wrangler login
   ```
2. 公開前の点検(お金はかからない)
   ```
   cd ../app && npm ci && npm test        # 全部合格を確認
   cd ../server && npx wrangler deploy --dry-run   # 「env.LIMITER (Limiter)」と「env.REPORTS (Reports)」が出ればよい
   ```
3. Anthropic の鍵を登録:`npx wrangler secret put ANTHROPIC_API_KEY`
4. RevenueCat の秘密キーを登録:`npx wrangler secret put REVENUECAT_SECRET`(無いあいだは全員「無料」扱いになるだけ)
   報告を読むための合言葉(24文字以上のでたらめな文字。短いとだれも読めない)も登録:`npx wrangler secret put REPORT_READ_KEY`
5. 公開:`npx wrangler deploy`(最後に出る住所 `https://urikotoba-api.<名前>.workers.dev` を控える)
6. 動作確認(お金はかからない):`curl https://urikotoba-api.<名前>.workers.dev/health` → `{"ok":true,"ready":true}` ならよい
   本物の文づくりで試すのは1回だけ(約0.1円)。アプリの試しビルドから行う。
7. アプリに住所を入れる(手で書かない)
   ```
   cd ../app
   node scripts/set_api_url.mjs https://urikotoba-api.<名前>.workers.dev
   npm test
   ```
   ブランチ → PR → テスト合格 → マージ。

### 届いた報告の読み方(週に1回は見る)
AIの文への報告(アプリの「この文を報告」)は、30日で自動的に消える。読むときは、合言葉を環境変数に入れて次を実行する(合言葉を画面やチャットに書かない)。
```
curl -s -H "Authorization: Bearer $REPORT_READ_KEY" https://urikotoba-api.<名前>.workers.dev/reports
```
200件より多いときは `"more":true` と `"next"` が付く。続きは `/reports?before=<next の値>` で読む。
理由:wrong=事実と違う / overclaim=言いすぎ / offensive=不快・差別的 / personal=個人の情報 / other=そのほか。同じ言葉が続くときは `checker.js` に足す。

### 止めたいとき(緊急)
- いちばん早い:Anthropic の鍵を無効にする(https://console.anthropic.com/settings/keys)。
- または `wrangler.toml` の `AI_GLOBAL_PER_DAY = "0"` にして `npx wrangler deploy`。

---

## C. 1日の費用の上限(Anthropic)

料金(Claude Haiku 5.5、モデル名 `claude-haiku-5-5`、1回の依頼の入力が10万トークン以下):
入力 0.10ドル / 100万トークン、出力 0.50ドル / 100万トークン
出典:https://platform.claude.com/docs/en/about-claude/pricing (2026-12-20 確認)
モデル名の出典:https://platform.claude.com/docs/en/models/haiku-5-5/overview

1回の上限の見積もり(わざと多め。`src/cost.js` と `src/index.js` で計算し、テストで数字を確かめている):

| | 中身 | トークン |
|---|---|---|
| 入力の上限 | AIへの決まりの文(約1,270字)+ 入力欄が全部いっぱい(約740字)を、1文字=3トークンで数えて +200 | 6218 |
| 出力の上限 | `max_tokens` | 2,400 |
| **1回の費用の上限** | 6,218 × 0.10 + 2,400 × 0.50(100万トークンあたり) | **0.00182ドル** |
| ふつうの1回(目安) | 入力 約1,400・出力 約1,200 | 約 0.0007ドル |

サーバーの制限(`wrangler.toml`):

- 無料:1端末1日3回(AIの失敗が続いても1日6回までしかAIを呼ばない)
- 月額・年額の会員:1端末1日50回(失敗も数えて1日55回まで。端末ではなく購入ごとに数える)
- 無料の人全体:1日100回まで(`src/cost.js` の `FREE_GLOBAL_PER_DAY`)
- 全員合わせて:1日3,000回まで(`AI_GLOBAL_PER_DAY`)
- 1日の費用の上限:6ドル(`DAILY_BUDGET_USD`)。「6ドル ÷ 1回の上限」の回数(3,293回)と 3,000回 の小さいほうで止まる
- 同じ所から1分に6回まで

**1日の上限 = 3,000回 × 0.00182ドル = 5.47ドル**(1ドル=157円で約860円)。ただし、その前に下の D の「1か月の使いすぎ止め」で止まる。

### 会員1人で赤字にならない条件(代表の決定「赤字は出ない設定にして」)

手取り = 税込みの値段 ÷ 1.1(消費税)× (1 − ストアの手数料)。AI代 = 1日の回数 × 31日 × 0.00182ドル × 157円(1回の費用の上限で計算。`src/cost.js`、テストで数字を確かめている)。

| 会員 | 手数料 | 1か月の手取り | AI代が手取りを超えない回数(31日毎日) |
|---|---|---|---|
| 月額 980円 | 15% | 757円 | 1日85回 |
| 月額 980円 | 30% | 623円 | 1日70回 |
| 年額 9,800円(1か月あたり) | 15% | 631円 | 1日71回 |
| 年額 9,800円(1か月あたり) | 30% | 519円 | 1日58回 |

- **会員がAIを呼べるのは、失敗も数えて1日55回まで(`PAID_TRIES_PER_DAY`)。** 31日使い切っても最大 約488円で、どの場合も手取りを下回る。つくれる50回だけなら最大 約443円。
- 1ドル=約167円までは、いちばん悪い場合(年額・30%)でも赤字にならない。更新の日は購入の番号が変わり、その日だけ2回分使えることがある。それを足しても約162円まで赤字にならない(テストで162円まで確かめている)。
- 回数は購入ごとに数えるので、権利を別の端末へ移しても増えない。ただし「ファミリー共有」を入れると、家族1人ずつに別の番号が付くおそれがある。**App Store Connect で、ファミリー共有は切ったままにする。**
- 無料の人の分は別。上限(1日100回)まで毎日使われると、1か月に最大 約887円。変えるときは `src/cost.js` の `FREE_GLOBAL_PER_DAY`。
- 含めていないもの:RevenueCat・Cloudflare の料金、返金、為替と手数料の変化。

Cloudflare 側:無料プランのまま。無料の上限を超えるとエラーになるだけで、請求は来ない。

---

## D. 1か月の使いすぎ止め(サーバー側)

全員合わせた1か月のAIの費用が **およそ2,000円(6,992回)** に届くと、次の月の1日 朝9時まで、会員も含めて文づくりを止める。画面には「今月つくれる数が、アプリ全体でいっぱいになりました」と出る。AIが失敗した回も数える。

- 変える場所は1か所だけ:`server/src/cost.js` の `MONTH_BUDGET_YEN`(円)。`3000` にすれば、およそ3,000円まで。変えたら `cd app && npm test`、そのあと `npx wrangler deploy`。
- 計算:金額 ÷ 157円 ÷ 0.00182ドル(1回の費用の上限)。わざと多めの見積もりなので、実際の請求は、ふつうこの半分以下。
- **会員1人が毎日50回使うと、月に約1,550回。** 会員が増えて足りなくなる前に上げる。会員がお金を払っているのに使えない日が出ないよう、3人目の会員が入る前に見直す。
- 無料の人は全体で1日100回まで(`server/src/cost.js` の `FREE_GLOBAL_PER_DAY`)。1か月に最大3,100回なので、会員2人が毎日50回使い切っても月の上限に届かない。
