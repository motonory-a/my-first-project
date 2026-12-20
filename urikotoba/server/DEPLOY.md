# ウリコトバ(仮名) 公開の手順書(代表と総合担当がやること)

AI(Claude)は、お金と鍵に触れる作業(公開・鍵の作成と登録・課金の設定・ストアへの提出・お金のかかるAIの呼び出し)をしていません。
**本番の公開は、代表の許可が出てから**、この手順書のとおりに進めてください。作り方は omikuji-lens(japan-power-spots リポジトリ)と同じです。

---

## A. 代表にお願いする最後の一手(3つだけ)

1. **Anthropic の鍵を作る**
   開くページ: https://console.anthropic.com/settings/keys
   「Create Key」を押し、名前は `urikotoba-server` にする。出てきた鍵(`sk-ant-` で始まる)は、総合担当が出す貼り付け欄(下の B-3)に貼る。チャットには貼らない。
2. **Anthropic の使いすぎ止め(月の上限)を決める**
   開くページ: https://console.anthropic.com/settings/limits
   おすすめは最初は **30ドル**(下の C のとおり、サーバー側でも1日 約5.29ドルで止まる)。会員が増えたら上げる。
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
   cd ../server && npx wrangler deploy --dry-run   # 「env.LIMITER (Limiter) Durable Object」が出ればよい
   ```
3. Anthropic の鍵を登録:`npx wrangler secret put ANTHROPIC_API_KEY`
4. RevenueCat の秘密キーを登録:`npx wrangler secret put REVENUECAT_SECRET`(無いあいだは全員「無料」扱いになるだけ)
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
| 入力の上限 | AIへの決まりの文(約1,070字)+ 入力欄が全部いっぱい(約740字)を、1文字=3トークンで数えて +200 | 5624 |
| 出力の上限 | `max_tokens` | 2,400 |
| **1回の費用の上限** | 5,624 × 0.10 + 2,400 × 0.50(100万トークンあたり) | **0.00176ドル** |
| ふつうの1回(目安) | 入力 約1,300・出力 約1,200 | 約 0.0007ドル |

サーバーの制限(`wrangler.toml`):

- 無料:1端末1日3回(AIの失敗が続いても1日6回までしかAIを呼ばない)
- 月額・年額の会員:1端末1日50回(失敗が続いても1日80回まで)
- 無料の人全体:1日1,000回まで
- 全員合わせて:1日3,000回まで(`AI_GLOBAL_PER_DAY`)
- 1日の費用の上限:6ドル(`DAILY_BUDGET_USD`)。「6ドル ÷ 1回の上限」の回数(3,404回)と 3,000回 の小さいほうで止まる
- 同じ所から1分に6回まで

**1日の上限 = 3,000回 × 0.00176ドル = 5.29ドル**(1ドル=157円で約830円)。1か月ずっと上限まで使われても約159ドル。
ふつうの使われ方なら、この半分以下。さらに A-2 の「月の上限」で、それ以上は Anthropic 側で止まる。

会員1人あたり:1日50回を30日使い切っても 1,500回 × 0.00176ドル = 約2.6ドル(約415円)。月額980円(Apple の手数料15%を引いて約833円)を下回るので、使い切られても赤字にならない。

Cloudflare 側:無料プランのまま。無料の上限を超えるとエラーになるだけで、請求は来ない。
