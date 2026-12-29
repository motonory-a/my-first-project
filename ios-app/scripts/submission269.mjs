// Local evidence checklist. Never reads store accounts or prints configuration values.
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {checkIcons} from './check_icons.mjs';
import {releaseErrors} from './check_release.mjs';
import {PRODUCTS,ENTITLEMENTS} from '../src/texts.js';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url)));
export const config=read('app.json').expo;
export const tasks=[
 ['iosMonthly','iosYearly','iosDeep','iosRestore','iosCancel'],
 ['androidMonthlyBase','androidYearlyBase','androidDeep','androidRestore','androidCancel'],
 ['easIos','easAndroid','signingAndBuildNumbers'],[],
 ['appleEula','playTerms','ownTerms','privacy','shopFourSamples'],
 ['iosDevice','androidDevice','reminderTimezone','saveStone','cancelErase','restartAfterErase','back','privateCard','screenshots','storeCopy','ageRating','dataDeclarations']
];
export function inspect(env,record={},legal=read('src/legal.json'),cfg=config){
 const errors=releaseErrors({ios:env.EXPO_PUBLIC_RC_IOS,android:env.EXPO_PUBLIC_RC_ANDROID,project:cfg.extra?.eas?.projectId,placeholderArt:checkIcons(cfg).length>0});
 const rows=tasks.map(()=>[]);
 for(const error of errors)rows[error.includes('iOS')?0:error.includes('Android')?1:error.includes('EAS')?2:3].push(error);
 if(Object.values(legal).some(a=>!Array.isArray(a)||!a.length||/案|draft/i.test(a[0]))||!legal.terms||!legal.privacy)rows[4].push('利用規約・個人情報説明の確定');
 if(cfg.ios.bundleIdentifier!==cfg.android.package||cfg.ios.bundleIdentifier!=='jp.co.ryuride.tamashii')rows[2].push('両OS識別子');
 const match=record.iosBuild===cfg.ios.buildNumber&&record.androidBuild===cfg.android.versionCode&&record.version===cfg.version&&record.appId===cfg.ios.bundleIdentifier;
 tasks.forEach((keys,i)=>keys.forEach(k=>{
   const ref=record.evidence?.[k];
   if(!match||typeof ref!=='string'||ref.trim().length<5||/未実施|待ち|仮|TODO|dummy|example/i.test(ref))rows[i].push(k);
 }));
 return rows;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const template={iosBuild:config.ios.buildNumber,androidBuild:config.android.versionCode,version:config.version,appId:config.ios.bundleIdentifier,evidence:Object.fromEntries(tasks.flat().map(k=>[k,""]))};
 if(process.argv[2]==='--template')console.log(JSON.stringify(template,null,2));
 else{
  const record=process.argv[2]?JSON.parse(fs.readFileSync(process.argv[2])):{};
  for(const [k,v] of Object.entries(PRODUCTS))console.log(k,v.id,k==='deep'?ENTITLEMENTS.deep:ENTITLEMENTS.pass);
  const rows=inspect(process.env,record);
  rows.forEach((a,i)=>console.log(i+1,a.length?'待ち '+a.join('、'):'検査通過'));
  if(rows.some(a=>a.length))process.exitCode=1;
 }
}
