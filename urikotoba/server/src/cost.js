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
// 費用の上限(ドル)から、AIを呼べる回数を決める(切り捨て)
export const callsForBudget = (budgetUsd, perCallUsd) => (perCallUsd > 0 ? Math.floor(budgetUsd / perCallUsd) : 0);
