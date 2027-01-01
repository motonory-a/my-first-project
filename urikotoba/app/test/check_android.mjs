// Android対応・課金の商品さがし・「戻る」・押す所の大きさを確かめる。 node test/check_android.mjs
import fs from "fs";
import { p, imp, checker } from "./_root.mjs";
const { check, done } = checker();
const has = (f) => fs.existsSync(p(f));
const B = has("src/billing.js") ? await imp(p("src/billing.js")) : {};
const N = has("src/nav.js") ? await imp(p("src/nav.js")) : {};
const app = fs.readFileSync(p("App.js"), "utf8"), pur = fs.readFileSync(p("src/purchases.js"), "utf8");
const { T } = await imp(p("src/texts.js"));
const M = "jp.co.ryuride.urikotoba.monthly", Y = "jp.co.ryuride.urikotoba.yearly";
const pk = (id) => ({ product: { identifier: id, priceString: "¥980" } });

// 1. 課金
const ios = [pk(Y), pk(M)], android = [pk(`${Y}:yearly`), pk(`${M}:monthly`)];
check("iPhone の商品番号で、月額・年額が見つかる", B.findPackage?.(ios, M) === ios[1] && B.findPackage?.(ios, Y) === ios[0]);
check("Android の「番号:プラン名」でも、月額・年額が見つかる", B.findPackage?.(android, M) === android[1] && B.findPackage?.(android, Y) === android[0]);
check("似た番号の別の商品は選ばない・無ければ null", B.findPackage?.([pk(`${M}2:monthly`), {}], M) === null && B.findPackage?.(undefined, M) === null);
check("解約の行き先は、iPhone は Apple、Android は Google Play のこのアプリの定期購入", /^https:\/\/apps\.apple\.com\/account\/subscriptions$/.test(B.manageUrl?.("ios")) && /^https:\/\/play\.google\.com\/store\/account\/subscriptions\?package=jp\.co\.ryuride\.urikotoba$/.test(B.manageUrl?.("android")));
check("支払い待ち(コンビニ払いなど)は、失敗と言わずに知らせる", B.buyResult?.({ error: { code: "20" } }) === "buyPending" && B.buyResult?.({ error: { code: "2" } }) === "buyFailed");
check("自分でやめたときは何も出さない・買えたら「会員になりました」", B.buyResult?.({ error: { userCancelled: true } }) === "" && B.buyResult?.({ pro: true }) === "bought");
check("買えたのに会員になっていないときも、だまっていない", B.buyResult?.({ pro: false }) === "buyPending");
check("purchases.js が、この決まりを使っている", /findPackage\(all, PRODUCTS\.monthly\.id\)/.test(pur) && /buyResult\(/.test(pur));
check("商品を読めなかったときは「準備中」と言わず、もう一度読める", /loadFailed/.test(pur) && /T\.planLoadFailed/.test(app) && /pur\.reload/.test(app));
check("あとから会員になった・切れたことを、アプリを開いたまま受け取る", /addCustomerInfoUpdateListener/.test(pur));

// 2. 「戻る」
const st = { opened: false, asking: false };
check("戻る:結果→入力、保存から開いた文→保存の一覧、報告→結果、設定・保存・同意→入力",
  N.backTo?.("result", st) === "home" && N.backTo?.("result", { ...st, opened: true }) === "saved" && N.backTo?.("report", st) === "result" && ["settings", "saved", "consent"].every((x) => N.backTo?.(x, st) === "home"));
check("戻る:つくっている途中は何もしない・確認中なら確認だけ閉じる・最初の画面だけアプリを閉じる", N.backTo?.("making", st) === "stay" && N.backTo?.("home", { ...st, asking: true }) === "closeAsk" && N.backTo?.("home", st) === null);
check("Android の戻るボタンにつないでいる", /BackHandler\.addEventListener\("hardwareBackPress"/.test(app) && /backTo\(screen/.test(app));

// 3. 画面
check("上の余白は safe-area-context の部品を使う(react-native の SafeAreaView は Android で効かない)", /from "react-native-safe-area-context"/.test(app) && !/import \{[^}]*SafeAreaView[^}]*\} from "react-native"/.test(app) && /<SafeAreaProvider>/.test(app));
check("下の余白に、スマホの下の帯の分を足す", /paddingBottom: 48 \+ insets\.bottom/.test(app));
for (const k of ["btn", "chip", "alt", "input", "linkBox", "savedOpen"]) check(`押す所(${k})の高さは48以上`, Number((app.match(new RegExp(`\\n  ${k}: \\{[^}]*minHeight: (\\d+)`)) || [])[1]) >= 48);
check("長い言い換え候補やチップが、枠からはみ出さない(幅の上限がある)", ["alt", "chip"].every((k) => new RegExp(`\\n  ${k}: \\{[^}]*maxWidth: "100%"`).test(app)));
check("文字を大きくする設定を止めていない・高さを固定していない", !/allowFontScaling|maxFontSizeMultiplier/.test(app) && !/[{ ]height: \d/.test(app));
check("選んだチップが、読み上げでも分かる", /accessibilityState=\{\{ selected: value === k \}\}/.test(app));
check("入力欄に読み上げの名前がある", (app.match(/<TextInput/g) || []).length === (app.match(/accessibilityLabel=/g) || []).length);

// 4. 文
const shown = JSON.stringify(T);
check("どちらのスマホでも合う文(「この iPhone」が無い)", !/この ?iPhone/.test(shown));
check("支払いと解約の説明を、OSで分ける", /Apple/.test(T.autoRenewIos || "") && !/Google/.test(T.autoRenewIos || "x") && /Google Play/.test(T.autoRenewAndroid || "") && !/Apple|iPhone/.test(T.autoRenewAndroid || "") && /自動的に更新/.test(T.autoRenewAndroid || "") && /Platform\.OS === "android" \? T\.autoRenewAndroid : T\.autoRenewIos/.test(app));
done();
