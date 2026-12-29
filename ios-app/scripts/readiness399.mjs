// Local review of #39's six conditions. No SDK, store calls, or credential output.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {checkIcons} from './check_icons.mjs';
import {releaseErrors} from './check_release.mjs';
import {PRODUCTS} from '../src/texts.js';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url)));
export const required=[
 ['monthly','yearly','deep','restore'],
 ['monthlyPlan','yearlyPlan','deep','restore'],
 ['iosSigning','androidSigning'],
 [],
 ['terms','privacy','googleTerms','contact','quartz','onyx','amazonite','hokutolite'],
 ['iosDevice','androidDevice','purchase','cancel','restore','timezone','save','delete','back','imagePrivacy','listing','data','age']
];
export function pending(configErrors,icons,draft,record={},version){
 const flags=['iOS','Android','EAS'].map(k=>configErrors.some(x=>x.includes(k)));
 const issues=required.map((keys,i)=>{
   if(i===3)return icons.length?['正式Bの不一致']:[];
   const row=record[i+1]||{};
   const missing=keys.filter(k=>row[k]!==true);
   if(record.version!==version||!/^\d{4}-\d\d-\d\d$/.test(row.date||'')||
     !['reviewer','evidence','build'].every(k=>typeof row[k]==='string'&&row[k].trim()&&!/待ち|仮|未実施|TODO/i.test(row[k])))missing.push('版・担当・日付・証跡');
   if(flags[i])missing.push('設定不足');
   if(i===4&&draft)missing.push('案のまま');
   return missing;
 });
 return issues;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const cfg=read('app.json').expo;
 const record=process.argv[2]?JSON.parse(readFileSync(process.argv[2],'utf8')):{};
 const missing=releaseErrors({ios:process.env.EXPO_PUBLIC_RC_IOS,android:process.env.EXPO_PUBLIC_RC_ANDROID,project:cfg.extra?.eas?.projectId});
 const issues=pending(missing,checkIcons(cfg),/案|draft/i.test(JSON.stringify(read('src/legal.json'))),record,cfg.version);
 console.log('商品照合用',Object.values(PRODUCTS).map(x=>x.id).join(' '));
 issues.forEach((r,i)=>console.log(i+1,r.length?'待ち '+r.join('、'):'資料あり（要目視）'));
 if(issues.some(r=>r.length))process.exitCode=1;
}
