import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { PRODUCTS } from "../src/texts.js";
const read = p => fs.readFileSync(new URL("../"+p,import.meta.url),"utf8");
const cfg=JSON.parse(read("app.json")).expo;
const eas=JSON.parse(read("eas.json")).build;
const platform=()=>import("../src/platform.js");

test("S1 両OS・配布形式・権限",()=>{
  assert.equal(cfg.android?.package,"jp.co.ryuride.tamashii");
  for(const id of ["ios","android"])assert(cfg.platforms.includes(id));
  for(const perm of ["SYSTEM_ALERT_WINDOW","READ_EXTERNAL_STORAGE","WRITE_EXTERNAL_STORAGE","RECORD_AUDIO"])
    assert(cfg.android.blockedPermissions.includes("android.permission."+perm));
  assert(read(cfg.android.adaptiveIcon.foregroundImage).length);
  assert.equal(eas.preview.android.buildType,"apk");
  assert.equal(eas.production.android.buildType,"app-bundle");
  assert.match(read("App.js"),/s\.dateRow/);
});
test("S2 通知の単色素材とチャンネル",async()=>{
  const {PNG}=await import("pngjs");
  const options=cfg.plugins.find(p=>p[0]==="expo-notifications")[1];
  assert.equal(options.defaultChannel,"daily");
  const {width,height,data}=PNG.sync.read(fs.readFileSync(new URL("../"+options.icon,import.meta.url)));
  assert.equal(width,height);assert(width>=96);
  let visible=0;
  for(let i=0;i<data.length;i+=4)if(data[i+3]){
    assert.equal(data[i]+data[i+1]+data[i+2],765);visible++;
  }
  assert(visible>0&&visible<width*height);
});
for(const os of ["android","ios"]){
  test("S2 "+os+" 許可、朝を過ぎても30回、連続変更・解除",async()=>{
    const {scheduler}=await import("../src/scheduler.js");
    let granted=false,requests=0;
    const saved=[],calls=[];
    const n={AndroidImportance:{DEFAULT:3},SchedulableTriggerInputTypes:{DATE:"date"},
      async setNotificationChannelAsync(id){calls.push(id)},
      async getPermissionsAsync(){calls.push("get");return {granted,canAskAgain:true}},
      async requestPermissionsAsync(){requests++;granted=true;return {granted}},
      async cancelAllScheduledNotificationsAsync(){saved.length=0},
      async scheduleNotificationAsync(item){await Promise.resolve();saved.push(item)}
    };
    const from=new Date(2026,11,31,12);
    const api=scheduler(n,os,()=>from);
    const run=hour=>api.reschedule("2000-02-29",{morning:true,hour,minute:30});
    assert.equal(await run(6),0);assert.equal(requests,0);
    calls.length=0;assert(await api.askPermission());
    assert.equal(calls[0],os==="android"?"daily":"get");
    assert.equal(await run(7),30);
    await Promise.all([run(6),run(8)]);
    assert.equal(saved.length,30);
    assert.equal(new Set(saved.map(x=>x.trigger.date.getTime())).size,30);
    for(const {trigger} of saved){
      assert.equal(trigger.channelId,os==="android"?"daily":undefined);
      assert(trigger.date>from);assert.equal(trigger.date.getHours(),8);assert.equal(trigger.date.getMinutes(),30);
    }
    await Promise.all([run(7),api.cancelAll()]);assert.equal(saved.length,0);
  });
  test("S3 "+os+" 月・年・買い切りと管理先",async()=>{
    const {pickPackages,storeInfo}=await platform();
    const list=Object.entries(PRODUCTS).map(([k,p])=>({product:{identifier:p.id+(os==="android"&&k!=="deep"?":base":"")}}));
    const found=pickPackages(list,os);
    assert.deepEqual([found.monthly,found.yearly,found.deep],list);
    assert(!pickPackages([{product:{identifier:PRODUCTS.deep.id+":invalid"}}],os).deep);
    assert(!pickPackages([],os).monthly);
    assert.equal(storeInfo(os).manage,os==="android"?"https://play.google.com/store/account/subscriptions":"https://apps.apple.com/account/subscriptions");
  });
}
test("S4 OSごとの説明・規約・戻る履歴",async()=>{
  const {storeInfo,previousScreen}=await platform();
  assert.doesNotMatch(JSON.stringify(storeInfo("android")),/Apple|iPhone|apple\.com/);
  assert.match(storeInfo("android").terms,/play.google.com/);
  assert.match(storeInfo("ios").note,/Apple ID/);
  assert.deepEqual(previousScreen("deep",["today","result"]),{screen:"result",back:["today"]});
  assert.deepEqual(previousScreen("settings",[]),{screen:"today",back:[]});
  assert.equal(previousScreen("today",[]),null);
  assert.match(read("App.js"),/hardwareBackPress/);
  assert.match(read("App.js"),/onRequestClose=/);
  assert.match(read("privacy.html"),/Google Play/);
});
test("S5 本番限定の停止と仮値検知",async()=>{
  const run=profile=>spawnSync(process.execPath,["scripts/check_release.mjs"],{env:{EAS_BUILD_PROFILE:profile}});
  assert.equal(run("preview").status,0);
  assert.equal(run("production").status,1);
  assert.match(run("production").stderr.toString(),/EAS/);
  const {releaseErrors}=await import("../scripts/check_release.mjs");
  const good={ios:"appl_"+"a".repeat(24),android:"goog_"+"b".repeat(24),project:"ae2bca34-81a3-43f6-8552-3694b8b7d1ed",placeholderArt:false};
  assert.deepEqual(releaseErrors(good),[]);
  for(const bad of [{ios:""},{android:""},{android:"goog_placeholder"},{project:""},{project:"仮"},{placeholderArt:true}])
    assert(releaseErrors({...good,...bad}).length>0);
});

test("S4 実際に登録した Android の戻るハンドラで履歴を消費",async()=>{
  const {transformSync}=await import("esbuild");
  const {runInNewContext}=await import("node:vm");
  const handlers={},module={exports:{}},slots=[null,"deep",["today","result"]];
  let index=0;
  const React={
    useRef:current=>({current}),useEffect:fn=>fn(),
    useState:initial=>{const i=index++;return [slots[i]??initial,v=>slots[i]=v]},
  };
  const native={
    Platform:{OS:"android"},StyleSheet:{create:s=>s},
    BackHandler:{addEventListener:(k,f)=>{handlers[k]=f;return {remove(){}}}},
  };
  const mocks={react:React,"react-native":native,"./src/platform.js":await platform(),
    "./src/purchases.js":{usePurchases:()=>({})},
    "@react-native-async-storage/async-storage":{getItem:()=>new Promise(()=>{})}};
  runInNewContext(transformSync(read("App.js"),{loader:"jsx",format:"cjs"}).code,{
    module,require:key=>mocks[key]||{},
  });
  for(const expected of ["result","today",null]){
    index=0;module.exports.default();
    assert.equal(handlers.hardwareBackPress(),!!expected);
    if(expected)assert.equal(slots[1],expected);
  }
});
