// EAS build hook. Report field names only, never values.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";

export function releaseErrors({ios,android,project,placeholderArt}) {
  const errors=[];
  const fake=/dummy|placeholder|example|sample|changeme|replace|test_|^0{8}-/i;
  for(const [name,prefix,value] of [["iOS","appl_",ios],["Android","goog_",android]]){
    if (!value || !value.startsWith(prefix) || !/^[A-Za-z0-9_-]{20,}$/.test(value) || fake.test(value))
      errors.push("RevenueCat "+name+" の公開設定");
  }
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(project||"") || fake.test(project))
    errors.push("EAS プロジェクト番号");
  if (placeholderArt) errors.push("仮アイコンの差し替え");
  return errors;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  if (process.env.EAS_BUILD_PROFILE==="production" || process.argv.includes("--production")) {
    const read=p=>readFileSync(new URL("../"+p,import.meta.url));
    const config=JSON.parse(read("app.json")).expo;
    const icons=[config.icon,config.ios.icon,config.android.adaptiveIcon?.foregroundImage];
    const placeholderArt=icons.some(path=>!path || createHash("sha256").update(read(path)).digest("hex")===
      "0cf592d71e8293c8e37bb3148f9178b133cb0064bcbdf988dc6ffff26e9a3ed9");
    const errors=releaseErrors({
      ios:process.env.EXPO_PUBLIC_RC_IOS,android:process.env.EXPO_PUBLIC_RC_ANDROID,
      project:config.extra?.eas?.projectId,placeholderArt,
    });
    if(errors.length){
      console.error("本番の準備が必要です。"+errors.join("、"));
      process.exitCode=1;
    }
  }
}
