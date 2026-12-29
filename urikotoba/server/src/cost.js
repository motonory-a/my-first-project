// 1回あたり・1日あたりの費用の上限の計算(Anthropic の公式料金から)。
// 料金の出典:https://platform.claude.com/docs/en/about-claude/pricing (2026-12-20 確認)
//   Claude Haiku 5.5(モデル名 claude-haiku-5-5)
//   入力 0.10ドル / 100万トークン、出力 0.50ドル / 100万トークン(1回の依頼の入力が10万トークン以下のとき)
//   10万トークンを超えると入力 0.50ドル・出力 2.50ドルになるが、このアプリの1回の入力は上限でも約1万トークンなので関係しない(テストで確かめる)。
// モデル名の出典:https://platform.claude.com/docs/en/models/haiku-5-5/overview

export const PRICE = {
  model: "claude-haiku-5-5",
  inputUsdPerMTok: 0.10,
  outputUsdPerMTok: 0.50,
  longContextTokens: 100000,
  source: "https://platform.claude.com/docs/en/about-claude/pricing",
  checkedAt: "2026-12-20",
};

// 入力のトークン数の見積もりは、わざと多め(安全側)にする。
// 日本語は1文字がだいたい1トークン前後だが、上限の計算では「1文字=3トークン」として数える。
export const TOKENS_PER_CHAR_MAX = 3;
// AIへの依頼の決まった部分(役割・形式など)の余裕
export const OVERHEAD_TOKENS = 200;

// ---- 1か月の使いすぎ止め ----
// ★代表が変えるのは、ここの1つだけ(円)。変えたら npm test を流し、npx wrangler deploy で公開し直す。
//   全員合わせた1か月のAIの費用が、この金額をこえる前に止まる(会員も止まる)。0 にすると、すぐ全部止まる。
export const MONTH_BUDGET_YEN = 2000;
// 無料の人全体で、1日につくれる数。★変えるのはここだけ。100回なら1か月に最大3,100回で、会員2人が毎日50回使い切っても月の上限に届かない
export const FREE_GLOBAL_PER_DAY = 100;
export const YEN_PER_USD = 157; // 計算に使う為替。大きく変わったら直す

export const inputTokensMax = (systemChars, userChars) => (systemChars + userChars) * TOKENS_PER_CHAR_MAX + OVERHEAD_TOKENS;
export const costUsd = (inTok, outTok) => (inTok * PRICE.inputUsdPerMTok + outTok * PRICE.outputUsdPerMTok) / 1e6;
// ---- 1人の会員で赤字にならない条件(代表の決定「赤字は出ない設定にして」2026-12-25) ----
// 手取り = 税込みの値段から消費税(10%)を除き、ストアの手数料(小さな会社 15%・それ以外 30%)を引いた額。
// 為替(上の YEN_PER_USD)と手数料の率は「この値で計算した」というだけで、変わることがある。変わったらここを直してテストを流す。
export const takeHomeYen = (priceYen, feeRate) => (priceYen / 1.1) * (1 - feeRate);
export const monthlyCostYen = (callsPerDay, perCallUsd, yen = YEN_PER_USD) => callsPerDay * 31 * perCallUsd * yen;
// 毎日この回数までなら、31日使い切られてもAI代が手取りを超えない
export const safeCallsPerDay = (priceYen, feeRate, perCallUsd, yen = YEN_PER_USD) => Math.floor(takeHomeYen(priceYen, feeRate) / (31 * perCallUsd * yen));
// 費用の上限(ドル)から、AIを呼べる回数を決める(切り捨て)
export const callsForBudget = (budgetUsd, perCallUsd) => (perCallUsd > 0 ? Math.floor(budgetUsd / perCallUsd) : 0);
