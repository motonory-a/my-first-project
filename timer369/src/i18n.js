// 画面の文言(日本語と英語)。画面(App.js)には文言を直接書かず、必ずここの鍵(キー)を使う。
// test/check_texts.mjs が「日英で鍵がそろっているか」「{n} などの差し込みがそろっているか」「言い切りの言葉がないか」を確かめる。
// 方針:受験生向けに静かで、あおらない。合格や成績を約束する言い方はしない。

export const LANGS = ["ja", "en"];

export const STRINGS = {
  ja: {
    appName: "みろく自習室",
    tabTimer: "タイマー",
    tabRecords: "記録",
    tabSettings: "設定",

    phaseReady: "次の集中を始めましょう",
    phaseFocus: "集中",
    phaseBreak: "休憩",
    phaseLongBreak: "長めの休憩",
    paused: "一時停止中",
    roundOf: "今日 {n} / {goal} 回",
    rhythmLine: "集中 {focus}分 ・ 休憩 {brk}分 ・ {every}回ごとに {long}分",
    start: "開始",
    pause: "一時停止",
    resume: "再開",
    skip: "とばす",
    reset: "やり直す",
    resetTitle: "はじめからやり直しますか?",
    resetBody: "いまの回の残り時間と、長い休憩までの回数が0に戻ります。ここまでの集中時間は記録に残ります。",
    cancel: "やめる",
    ok: "やり直す",
    startBreakEarly: "休憩を切り上げて集中する",
    notifHint: "終わりの時刻はお知らせでも伝えます(アプリを閉じていても届きます)。",
    notifHint_android: "終わりの時刻はお知らせでも伝えます(アプリを閉じていても届きます)。画面を消していると、スマホの省電力のために少し遅れることがあります。残り時間はずれません。",

    cheer3: "3回目。いい流れです。",
    cheer6: "6回目。ここまでよく続けました。",
    cheerGoal: "今日のゴール達成。ゆっくり休んでください。",
    newReward: "新しい札:{name}",

    recordsTitle: "記録",
    streak: "連続",
    days: "{n}日",
    today: "今日",
    times: "{n}回",
    weekTitle: "今週の集中時間",
    minutesShort: "{n}分",
    hoursMinutes: "{h}時間{m}分",
    totalTitle: "これまで",
    totalLine: "{done}回 ・ {time}",
    rewardsTitle: "369の札",
    rewardsNote: "3・6・9 にちなんだ節目で、ことばの札が増えていきます。",
    lockedReward: "まだ",
    weekdays: "日,月,火,水,木,金,土",
    exportBtn: "記録を書き出す(CSV)",
    exportEmpty: "書き出す記録がまだありません。",

    reward_day_3: "三つ星の集中",
    reward_day_6: "六つの灯",
    reward_day_9: "九つの満ちる日",
    reward_streak_3: "三日の道",
    reward_streak_6: "六日の道",
    reward_streak_9: "九日の道",
    reward_streak_36: "三十六日の道",
    reward_streak_69: "六十九日の道",
    reward_streak_369: "みろくの道",
    reward_total_9: "はじめの九回",
    reward_total_36: "三十六回の積み重ね",
    reward_total_69: "六十九回の積み重ね",
    reward_total_369: "みろくの積み重ね",
    rewardHow_day: "1日に{n}回",
    rewardHow_streak: "{n}日続けて",
    rewardHow_total: "合わせて{n}回",

    settingsTitle: "設定",
    rhythmTitle: "集中のリズム",
    rhythmFocus: "集中",
    rhythmBreak: "休憩",
    rhythmLong: "長めの休憩",
    rhythmEvery: "長めの休憩までの回数",
    rhythmGoal: "1日のゴール",
    unitMin: "分",
    unitTimes: "回",
    more: "{name}を増やす",
    less: "{name}を減らす",
    rhythmDefault: "3・6・9 のリズムに戻す",
    rhythmLockedNote: "リズムの自由設定は「369 プロ」で使えます。無料版は 3・6・9 のリズムです。",
    themeTitle: "テーマ色",
    themeLockedNote: "ほかのテーマ色は「369 プロ」で使えます。",
    appearanceTitle: "画面の明るさ",
    appearanceAuto: "スマホに合わせる",
    appearanceDark: "暗い",
    appearanceLight: "明るい",
    languageTitle: "ことば",
    languageAuto: "スマホに合わせる",
    notifTitle: "終わりのお知らせ",
    notifOn: "お知らせする",
    notifOff: "お知らせしない",
    notifDenied: "お知らせが許可されていません。スマホの設定から変えられます。",
    notifDenied_ios: "お知らせが許可されていません。iPhone の「設定」→「通知」から変えられます。",
    notifDenied_android: "お知らせが許可されていません。スマホの「設定」→「アプリ」→「みろく自習室」→「通知」から変えられます。",

    openSettings: "スマホの設定を開く",

    theme_night: "夜の藍",
    theme_ink: "墨",
    theme_matcha: "抹茶",
    theme_sakura: "桜",
    theme_gold: "金",

    proTitle: "369 プロ(買い切り)",
    proPrice: "{price}・一度買えばずっと使えます",
    proFeature1: "テーマ色を選べる",
    proFeature2: "集中・休憩の長さと1日のゴールを自由に決められる",
    proFeature3: "記録を書き出せる(CSV)",
    proBuy: "購入する",
    proRestore: "購入を復元",
    proOwned: "ご購入ありがとうございます。すべての機能が使えます。",
    proNotReady: "購入の準備中です。もうしばらくお待ちください。",
    proThanks: "ありがとうございます。369 プロが使えるようになりました。",
    proFailed: "購入できませんでした。時間をおいてもう一度お試しください。",
    proRestored: "購入を復元しました。",
    proNothing: "復元できる購入は見つかりませんでした。",
    proRestoreFailed: "復元できませんでした。時間をおいてもう一度お試しください。",
    proLocked: "プロ",

    loadFailedTitle: "記録を読み込めませんでした",
    loadFailedBody: "記録は消えていません。守るために、読めるまでは何も書きこみません。もう一度読み込むか、アプリを閉じて開き直してください。",
    loadRetry: "もう一度読み込む",
    restoredFromBackup: "保存がこわれていたため、記録を控えから戻しました。",
    recordsLost: "保存がこわれていて、これまでの記録を読めませんでした。使える控えも無かったため、記録は0件から始まります。",
    saveFailed: "記録を保存できませんでした。スマホの空き容量を確かめてください。",
    exportFailed: "書き出せませんでした。時間をおいてもう一度お試しください。",
    contactTitle: "お問い合わせ先",

    aboutTitle: "このアプリについて",
    privacy: "プライバシーポリシー",
    terms: "利用規約",
    contact: "お問い合わせ",
    privacySummary: "記録や設定は、このスマホの中だけに保存します。名前・メールアドレス・位置情報などは集めず、会社にも送りません。",
    eraseTitle: "記録を全部消す",
    eraseConfirm: "これまでの記録と札を全部消します。元に戻せません。消しますか?",
    eraseOk: "消す",
    erased: "記録を消しました。",
    eraseFailed: "記録を全部は消せませんでした。スマホの空き容量を確かめて、もう一度お試しください。",
    company: "リュウライド株式会社",
    version: "バージョン {v}",

    notifFocusEndTitle: "集中おつかれさまでした",
    notifFocusEndBody: "{n}回目が終わりました。{min}分休憩しましょう。",
    notifBreakEndTitle: "休憩おわり",
    notifBreakEndBody: "準備ができたら、次の集中を始めましょう。",
  },

  en: {
    appName: "Miroku Study Room",
    tabTimer: "Timer",
    tabRecords: "Records",
    tabSettings: "Settings",

    phaseReady: "Ready for the next focus",
    phaseFocus: "Focus",
    phaseBreak: "Break",
    phaseLongBreak: "Long break",
    paused: "Paused",
    roundOf: "Today {n} / {goal}",
    rhythmLine: "Focus {focus} min · Break {brk} min · {long} min every {every}",
    start: "Start",
    pause: "Pause",
    resume: "Resume",
    skip: "Skip",
    reset: "Reset",
    resetTitle: "Start over?",
    resetBody: "The current timer and the count toward the long break will go back to zero. Focus time so far stays in your records.",
    cancel: "Cancel",
    ok: "Start over",
    startBreakEarly: "End the break and focus",
    notifHint: "We'll also send a notification when time is up, even if the app is closed.",
    notifHint_android: "We'll also send a notification when time is up, even if the app is closed. With the screen off, battery saving may make it a little late. The remaining time stays correct.",

    cheer3: "Session 3. Nice rhythm.",
    cheer6: "Session 6. You've kept at it well.",
    cheerGoal: "Today's goal reached. Take a good rest.",
    newReward: "New card: {name}",

    recordsTitle: "Records",
    streak: "Streak",
    days: "{n} days",
    today: "Today",
    times: "{n} sessions",
    weekTitle: "Focus time this week",
    minutesShort: "{n} min",
    hoursMinutes: "{h} h {m} min",
    totalTitle: "All time",
    totalLine: "{done} sessions · {time}",
    rewardsTitle: "369 cards",
    rewardsNote: "Collect word cards at milestones of 3, 6 and 9.",
    lockedReward: "Locked",
    weekdays: "Sun,Mon,Tue,Wed,Thu,Fri,Sat",
    exportBtn: "Export records (CSV)",
    exportEmpty: "There are no records to export yet.",

    reward_day_3: "Three Stars",
    reward_day_6: "Six Lights",
    reward_day_9: "Full Nine",
    reward_streak_3: "Three-Day Path",
    reward_streak_6: "Six-Day Path",
    reward_streak_9: "Nine-Day Path",
    reward_streak_36: "Thirty-Six-Day Path",
    reward_streak_69: "Sixty-Nine-Day Path",
    reward_streak_369: "The 369 Path",
    reward_total_9: "First Nine",
    reward_total_36: "Thirty-Six Sessions",
    reward_total_69: "Sixty-Nine Sessions",
    reward_total_369: "369 Sessions",
    rewardHow_day: "{n} in one day",
    rewardHow_streak: "{n} days in a row",
    rewardHow_total: "{n} in total",

    settingsTitle: "Settings",
    rhythmTitle: "Focus rhythm",
    rhythmFocus: "Focus",
    rhythmBreak: "Break",
    rhythmLong: "Long break",
    rhythmEvery: "Sessions before a long break",
    rhythmGoal: "Daily goal",
    unitMin: "min",
    unitTimes: "sessions",
    more: "Increase: {name}",
    less: "Decrease: {name}",
    rhythmDefault: "Back to the 3-6-9 rhythm",
    rhythmLockedNote: "Custom rhythms are part of 369 Pro. The free version uses the 3-6-9 rhythm.",
    themeTitle: "Theme color",
    themeLockedNote: "More theme colors are part of 369 Pro.",
    appearanceTitle: "Appearance",
    appearanceAuto: "Match device",
    appearanceDark: "Dark",
    appearanceLight: "Light",
    languageTitle: "Language",
    languageAuto: "Match device",
    notifTitle: "Time-up notifications",
    notifOn: "On",
    notifOff: "Off",
    notifDenied: "Notifications are not allowed. You can change this in your phone's settings.",
    notifDenied_ios: "Notifications are not allowed. You can change this in the iPhone Settings app under Notifications.",
    notifDenied_android: "Notifications are not allowed. You can change this in your phone's Settings under Apps, Miroku Study Room, Notifications.",

    openSettings: "Open phone settings",

    theme_night: "Night Indigo",
    theme_ink: "Ink",
    theme_matcha: "Matcha",
    theme_sakura: "Sakura",
    theme_gold: "Gold",

    proTitle: "369 Pro (one-time purchase)",
    proPrice: "{price} · Buy once, use forever",
    proFeature1: "Choose theme colors",
    proFeature2: "Set your own focus and break lengths and daily goal",
    proFeature3: "Export your records (CSV)",
    proBuy: "Buy",
    proRestore: "Restore purchase",
    proOwned: "Thank you for your purchase. All features are unlocked.",
    proNotReady: "Purchases are being prepared. Please check back soon.",
    proThanks: "Thank you. 369 Pro is now unlocked.",
    proFailed: "The purchase could not be completed. Please try again later.",
    proRestored: "Your purchase has been restored.",
    proNothing: "No purchase was found to restore.",
    proRestoreFailed: "Could not restore. Please try again later.",
    proLocked: "Pro",

    loadFailedTitle: "Your records could not be loaded",
    loadFailedBody: "They have not been erased. To protect them, nothing is written until they can be read. Try loading again, or close and reopen the app.",
    loadRetry: "Load again",
    restoredFromBackup: "The saved data was damaged, so your records were restored from the backup copy.",
    recordsLost: "The saved data was damaged, so your past records could not be read. There was no usable backup copy, so your records start from zero.",
    saveFailed: "Your records could not be saved. Please check the free space on your phone.",
    exportFailed: "The export did not work. Please try again later.",
    contactTitle: "Contact address",

    aboutTitle: "About",
    privacy: "Privacy Policy",
    terms: "Terms of Use",
    contact: "Contact",
    privacySummary: "Your records and settings are stored only on this phone. We do not collect your name, email address or location, and nothing is sent to us.",
    eraseTitle: "Erase all records",
    eraseConfirm: "This erases all your records and cards. It cannot be undone. Erase?",
    eraseOk: "Erase",
    erased: "Your records have been erased.",
    eraseFailed: "Not all of your records could be erased. Please check the free space on your phone and try again.",
    company: "Ryuride Inc.",
    version: "Version {v}",

    notifFocusEndTitle: "Nice focus",
    notifFocusEndBody: "Session {n} is done. Take a {min}-minute break.",
    notifBreakEndTitle: "Break is over",
    notifBreakEndBody: "When you're ready, start the next focus.",
  },
};

// ことばを選ぶ:"auto" ならスマホの設定(日本語なら日本語、それ以外は英語)
export function pickLang(pref, deviceLocale) {
  if (pref === "ja" || pref === "en") return pref;
  return String(deviceLocale || "").toLowerCase().startsWith("ja") ? "ja" : "en";
}

export function deviceLocale() {
  try { return Intl.DateTimeFormat().resolvedOptions().locale || "ja"; } catch { return "ja"; }
}

// 文言を取り出して {n} などを差し込む。鍵がなければ日本語、それもなければ鍵そのもの
// os("ios"・"android")を渡すと、「鍵_ios」「鍵_android」があるときだけ、そちらを使う(設定の場所などがOSで違うため)
export function t(lang, key, vars, os) {
  if (os && STRINGS.ja[`${key}_${os}`]) key = `${key}_${os}`;
  const s = STRINGS[lang]?.[key] ?? STRINGS.ja[key] ?? key;
  return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : s;
}

// 時間の表示(○時間○分 / ○分)
export function fmtDuration(lang, minutes) {
  const h = Math.floor(minutes / 60), m = minutes % 60;
  return h > 0 ? t(lang, "hoursMinutes", { h, m }) : t(lang, "minutesShort", { n: m });
}

// 残り時間の表示 mm:ss(60分以上は h:mm:ss)
export function fmtClock(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
  const p = (n) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`;
}
