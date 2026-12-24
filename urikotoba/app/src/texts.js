// 画面の文言はすべてここに置く(テストで、危ない言葉が入っていないか・使っていない文言がないかを確かめる)。
// 入力の上限・トーン・業種は、サーバー(server/src/index.js)と同じ。テストで一致を確かめる。

export const INPUT_LIMITS = { name: 40, features: 300, price: 30, mood: 100, season: 60 };
export const TONES = { gentle: "やさしい", lively: "元気", elegant: "上品", funny: "面白い" };
export const CATEGORIES = {
  food: "飲食店・カフェ", sweets: "お菓子・パン", grocery: "食品・農産物", goods: "雑貨・ハンドメイド",
  fashion: "服・アクセサリー", beauty: "美容・サロン・コスメ", service: "サービス・教室", other: "その他",
};

export const KIND_LABEL = { instagram: "Instagram の投稿文", pop: "POP・チラシ", line: "LINE公式の配信文", shop: "ネットショップの商品説明" };
export const FIELD_LABEL = { text: "本文", hashtags: "ハッシュタグ", headline: "見出し", body: "説明", title: "商品名" };

export const FORM = [
  { key: "name", label: "商品名(必須)", ph: "例:朝摘みいちごのタルト", lines: 1 },
  { key: "features", label: "特徴・こだわり", ph: "例:近くの農園で朝に摘んだいちご。甘さひかえめのカスタード。", lines: 4 },
  { key: "price", label: "値段", ph: "例:1切れ 480円(税込)", lines: 1 },
  { key: "mood", label: "お店の雰囲気", ph: "例:木のぬくもりのある小さなカフェ", lines: 2 },
  { key: "season", label: "季節・数のかぎりなど(本当のことだけ)", ph: "例:12月だけ / 1日20個まで", lines: 1 },
];

// AIの文の報告の理由と、送る文の長さの上限(サーバーの reports.js と同じ。テストで一致を確かめる)
export const REPORT_REASONS = { wrong: "事実と違う", overclaim: "言いすぎ・大げさ", offensive: "不快・差別的", personal: "個人の情報が入っている", other: "そのほか" };
export const REPORT_MAX = 2000;

export const T = {
  appName: "ウレコトバ",
  tagline: "商品のことを書くだけで、販促の文ができあがります。",
  homeLead: "Instagram・POP・LINE・ネットショップの文を、1回で4種類まとめてつくります。",
  seasonNote: "「限定」や値引きのことは、ここに書いたときだけ文に入ります。",
  personalStop: "個人の情報らしいものが入っています:{words}\nお客様のものなら消してください。お店の連絡先など、載せてよいものだけなら、このままつくれます。",
  personalFix: "もどって直す",
  personalGo: "このままつくる",
  sendNote: "「文をつくる」を押すと、上に書いた内容がAI(Anthropic社のClaude)へ送られます。写真は送りません。",
  personalNote: "お客様のお名前や電話番号など、個人の情報は入れないでください。",
  categoryLabel: "業種",
  toneLabel: "文の雰囲気",
  make: "文をつくる",
  leftFree: "今日はあと{n}回つくれます(無料は1日{max}回)",
  leftPaid: "今日はあと{n}回つくれます(会員は1日{max}回)",
  resetNote: "回数は、毎日 朝9時に戻ります。",
  backToResult: "さっきつくった文にもどる",
  inputWarnTitle: "入力に、気をつけたい言葉があります",
  inputWarnBody: "このままでもつくれます。AIには、こうした言葉を使わないように伝えています。",
  making: "文をつくっています…(10〜20秒ほどかかります)",
  resultTitle: "できあがった文",
  editHint: "文は自由に書きかえられます。書きかえるたびに、言葉のチェックをやり直します。",
  removedNote: "広告で使えない言い切りが入っていたため、{n}か所を外しました。前後のつながりを確かめてください。",
  removedOpen: "外した文と、元の文を見る",
  removedClose: "閉じる",
  removedGone: "外した文",
  removedBefore: "元の文(このまま広告に使わないでください)",
  photoNote: "投稿に写真を添えるときは、お客様の顔・名札・車のナンバー・住所が写っていないか確かめてください。写っている方には、載せてよいか聞いてください。",
  checkNote: "言葉のチェックは機械による目安で、法律の判断ではありません。使う前にお店の方が内容を確かめてください。気になるときは専門家にご相談ください。",
  issueNg: "使わないほうがよい言葉",
  issueCaution: "根拠があるときだけ使える言葉",
  replaceLabel: "言い換え:",
  noIssue: "機械では見つかりませんでした。見のがすこともあるので、効き目や「一番」などの言い切りが無いか、読んで確かめてください。",
  copy: "コピー",
  copied: "コピーしました",
  share: "共有",
  report: "この文を報告",
  reportTitle: "AIがつくった文の報告",
  reportWhy: "理由を1つ選んでください",
  reportSends: "送る物は、選んだ理由・種類の名前・下の文です(1日の件数を数えるため、端末の番号も使います)。当社が文づくりを直すために読み、30日たつと自動で消します。AIには送りません。",
  reportPreview: "送る文",
  reportSend: "この内容を送る",
  reportDone: "報告を受け取りました。ありがとうございます。",
  saveAll: "4種類まとめて保存",
  savedDone: "保存しました(このスマホの中だけに残ります)",
  saveFailed: "保存できませんでした。スマホの空きを確かめて、もう一度お試しください。",
  warnTitle: "まだ注意の言葉が残っています",
  warnBody: "このまま使う前に、言い換えるか、根拠があるかを確かめてください。",
  useAnyway: "確かめたので使う",
  cancel: "やめる",
  back: "もどる",
  toSaved: "保存した文",
  savedTitle: "保存した文",
  savedEmpty: "まだ保存した文はありません。",
  savedNote: "保存した文は、このスマホの中だけにあります。アプリを消すと一緒に消えます。200件をこえると、古いものから消えます。",
  remove: "消す",
  removeTitle: "この文を消しますか?",
  removeBody: "消した文は元に戻せません。",
  settings: "設定",
  planTitle: "ウレコトバ会員",
  planBody: "1日{paid}回まで文をつくれます(無料は1日{free}回)。",
  buyMonthly: "月額 {price} ではじめる",
  buyYearly: "年額 {price} ではじめる",
  autoRenewAndroid: "お支払いは Google Play のアカウントに請求されます。次の更新日より前に解約しないと、同じ期間で自動的に更新されます。解約や確認は、Google Play の「お支払いと定期購入」→「定期購入」でできます。",
  autoRenewIos: "お支払いは Apple のアカウントに請求されます。期間が終わる24時間前までに解約しないと、同じ期間で自動的に更新されます。解約や確認は、iPhone の「設定」から自分の名前 →「サブスクリプション」でできます。",
  isMember: "会員です。いつもありがとうございます。",
  comingSoon: "会員のお申し込みは準備中です。",
  restore: "購入を復元する",
  manage: "定期購入(サブスクリプション)の確認・解約",
  bought: "ありがとうございます。会員になりました。",
  buyPending: "お支払いの確認を待っています。確認が済むと、自動で会員になります。",
  planLoadFailed: "会員の商品を読みこめませんでした。電波のよい所で、もう一度お試しください。",
  reload: "もう一度読みこむ",
  buyFailed: "お申し込みできませんでした。時間をおいてもう一度お試しください。",
  restored: "購入を復元しました。",
  nothingToRestore: "復元できる購入は見つかりませんでした。",
  restoreFailed: "復元できませんでした。時間をおいてもう一度お試しください。",
  consentTitle: "はじめに(大切なお知らせ)",
  consentBody: "文をつくるとき、入力した内容は当社のサーバーを通って、AI(Anthropic社のClaude)に送られます。当社は入力を保存しません。Anthropic社は、受け取った内容を30日以内に自動で削除します(同社の規約違反の調査や、法律で必要なときは、より長く残ることがあります)。",
  consentSend: "AIへ送る物:商品名、特徴・こだわり、値段、お店の雰囲気、季節・数のかぎりなど、業種、文の雰囲気。",
  consentNotSend: "写真は送りません(写真を使う機能はありません)。回数を数えるための番号は、AIには送りません。",
  consentAgree: "同意してはじめる",
  consentLater: "あとで",
  consentWithdraw: "AIへ送ることへの同意を取り消す",
  consentAgain: "AIへ送ることに同意する",
  privacy: "プライバシーポリシー",
  terms: "利用規約",
  tokushoho: "特定商取引法にもとづく表記",
  contact: "お問い合わせ:{mail}",
  company: "運営:リュウライド株式会社",
};

// 報告を送れなかったときの文言
export const REPORT_ERROR = {
  report_limit: "今日送れる報告の数をこえました。次の朝9時に、また送れます。",
  report_full: "今日受け取れる報告がいっぱいになりました。次の朝9時に、また送れます。",
  too_fast: "少し時間をおいてから送ってください。",
  other: "報告を送れませんでした。電波のよい所でもう一度お試しいただくか、{mail} へお知らせください。",
};

// サーバーの答え(error)を、画面の文言にする
export const ERROR_TEXT = {
  no_consent: "AIへ送ることに同意すると、文をつくれます。",
  no_name: "商品名を入れてください。",
  too_long: "文字数が多すぎます。少し短くしてください。",
  bad_input: "入力の内容を読み取れませんでした。もう一度お試しください。",
  free_used_up: "今日の無料の回数を使いました。次の朝9時に、また使えます。会員になると1日50回までつくれます。",
  day_limit: "今日の回数を使いました。次の朝9時に、また使えます。",
  too_many_tries: "うまくつくれないことが続いたため、今日はここまでにします。次の朝9時に、また使えます。",
  ai_paused: "今日つくれる数が、アプリ全体でいっぱいになりました。次の朝9時に、また使えます。あなたの回数は減っていません。",
  free_paused: "今日の無料の分が、アプリ全体でいっぱいになりました。次の朝9時に、また使えます。あなたの回数は減っていません。",
  too_fast: "少し時間をおいてからお試しください。",
  not_ready: "ただいま準備中です。もうしばらくお待ちください。",
  offline: "つながりませんでした。入力は残っています。電波のよい所で、もう一度押してください(同じ内容なら、二重には数えません)。",
  timeout: "返事が遅いため、待つのをやめました。入力は残っています。もう一度押してください(同じ内容なら、二重には数えません)。",
  in_progress: "前に押した分を、まだつくっています。1分ほど待ってから、もう一度押してください。",
  member_unknown: "会員かどうかを、いま確かめられません。会員の方は、時間をおいてもう一度お試しください。回数は減っていません。",
  ai_busy: "文をつくるAIが混み合っているか、止まっています。回数は減っていません。しばらくしてからお試しください。",
  not_suitable: "この内容では販促の文をつくれませんでした。回数は減っていません。商品の情報を見直してください。",
  unsafe_answer: "広告で使えない言い切りが入ったため、文を出しませんでした。回数は減っていません。商品名や特徴の言い切りを、やわらかい言い方に直してお試しください。",
  ai_failed: "うまくつくれませんでした。回数は減っていません。もう一度お試しください。",
  ai_bad_answer: "うまくつくれませんでした。回数は減っていません。もう一度お試しください。",
  server_error: "うまくつくれませんでした。時間をおいてもう一度お試しください。",
};

export const fmt = (s, vars = {}) => String(s).replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
