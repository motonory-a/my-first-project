// No store, native permissions or customer accounts are used.
import {test} from "node:test";
import assert from "node:assert/strict";
import {PRODUCTS} from "../src/texts.js";
const info=(...keys)=>({entitlements:{active:Object.fromEntries(keys.map(k=>[k,{}]))}});
const offline=async()=>{throw Error("offline")};
const database=()=>{
  const values=new Map();
  return {getItem:async k=>values.get(k)??null,setItem:async(k,v)=>values.set(k,v),removeItem:async k=>values.delete(k)};
};
async function setup(os,override={},db=database()){
  const {createBilling}=await import("../src/billing.js");
  const packages=Object.values(PRODUCTS).map(({id})=>({product:{identifier:id}}));
  const sdk={getCustomerInfo:async()=>info(),getOfferings:async()=>({current:{availablePackages:packages}}),
    restorePurchases:async()=>info("deep"),purchasePackage:async()=>({customerInfo:info()}),...override};
  const bill=createBilling(sdk,os,db,()=>{});
  await bill.start();
  return {bill,sdk,db};
}
for(const os of ["android","ios"]){
  test(os+" 一覧がなくても権利と復元は使える",async()=>{
    const {bill}=await setup(os,{getOfferings:offline,getCustomerInfo:async()=>info("pass")});
    assert(bill.state.ready && bill.state.own.pass);
    assert(!bill.available("deep"));
    await bill.restore();assert(bill.state.own.deep);
  });
  test(os+" 権利不明なら購入を呼べない",async()=>{
    let calls=0;
    const {bill}=await setup(os,{getCustomerInfo:offline,purchasePackage:()=>calls++});
    assert(!bill.available("monthly"));await bill.buy("monthly");assert.equal(calls,0);
    assert(bill.state.ready);await bill.restore();assert(bill.state.own.deep);
  });
  for(const kind of ["monthly","yearly","deep"])test(os+" "+kind+" 別の権利は成功扱いせず再起動後も保留",async()=>{
    let calls=0,queries=0;
    const right=kind==="deep"?"deep":"pass",other=right==="pass"?"deep":"pass";
    const {bill,db,sdk}=await setup(os,{getCustomerInfo:async()=>{queries++;return info()},
      purchasePackage:async()=>{calls++;return {customerInfo:info(other)}}});
    await Promise.all([bill.buy(kind),bill.buy(kind)]);
    assert(queries>=2);assert.match(bill.state.msg,/確認中/);assert.doesNotMatch(bill.state.msg,/使える/);
    await bill.buy(kind);assert.equal(calls,1);
    const next=(await setup(os,sdk,db)).bill;
    await next.buy(kind);assert.equal(calls,1);assert(!next.available("monthly")&&!next.available("deep"));
    await next.refresh();assert.match(next.state.msg,/確認中/);
    await next.receive(info(right));assert(next.state.own[right]);assert(!next.state.pending);
    assert.match(next.state.msg,/使える/);assert(!next.available(kind));
  });
}
test("取消は解除、決済保留は再照会、保存不能なら決済前に中止",async()=>{
  const {bill,sdk,db}=await setup("ios");
  sdk.purchasePackage=async()=>{throw {userCancelled:true}};
  await bill.buy("deep");assert(bill.available("deep"));
  db.setItem=offline;let calls=0;sdk.purchasePackage=async()=>calls++;
  await bill.buy("deep");assert.equal(calls,0);
  const result=await setup("android",{purchasePackage:async()=>{throw {code:"20"}}});
  await result.bill.buy("yearly");assert.match(result.bill.state.msg,/確認中/);
  result.sdk.getCustomerInfo=async()=>info("pass");
  await result.bill.refresh();assert(result.bill.state.own.pass);
});
test("保存失敗と再試行、通知取消失敗と削除失敗で前の状態を維持",async()=>{
  const {createJournal}=await import("../src/journal.js");
  const db=database();let state={bracelets:[]},issue;
  const journal=createJournal(db,"test",state,v=>state=v,v=>issue=v);
  const write=db.setItem;db.setItem=offline;
  await journal.save(v=>({...v,bracelets:[1]}));assert(issue);assert.deepEqual(state.bracelets,[]);
  db.setItem=write;await journal.retry();assert.equal(issue,null);assert.deepEqual(state.bracelets,[1]);
  await journal.reset(offline,{});assert(issue);assert(await db.getItem("test"));
  journal.dismiss();const remove=db.removeItem;db.removeItem=offline;
  await journal.reset(async()=>{},{});assert(issue);assert.deepEqual(state.bracelets,[1]);
  db.removeItem=remove;await journal.retry();assert.deepEqual(state,{});assert.equal(await db.getItem("test"),null);
});
test("復帰時の東京→LAと日付変更。重複なし、現地の7:30",async()=>{
  const {watchClock,scheduler}=await import("../src/scheduler.js");
  const initial=process.env.TZ;
  let now=new Date("2026-12-01T17:00Z"),rows=[],count=0,foreground;
  const api={cancelAllScheduledNotificationsAsync:async()=>{rows=[];count++},getPermissionsAsync:async()=>({granted:true}),
    SchedulableTriggerInputTypes:{DATE:"date"},scheduleNotificationAsync:async x=>rows.push(x)};
  const clock=scheduler(api,"ios",()=>now);
  const run=()=>clock.reschedule("1999-12-28",{morning:true,hour:7,minute:30});
  process.env.TZ="Asia/Tokyo";
  const stop=watchClock({addEventListener:(_,f)=>{foreground=f;return {remove(){}}}},run,()=>now);
  try{
    await run();process.env.TZ="America/Los_Angeles";
    assert.equal(rows[0].trigger.date.getHours(),14);
    await foreground("active");await foreground("active");assert.equal(count,2);assert.equal(rows.length,30);
    for(const x of rows)assert.equal(x.trigger.date.getHours()*60+x.trigger.date.getMinutes(),450);
    now=new Date(now.getTime()+86400000);await foreground("active");assert.equal(count,3);
  }finally{stop();if(initial)process.env.TZ=initial;else delete process.env.TZ}
});
test("商品一覧が応答しなくても復元可、遅れた初回照会が復元を上書きしない",async()=>{
  const {createBilling}=await import("../src/billing.js");
  let finish;
  const sdk={getOfferings:()=>new Promise(()=>{}),
    getCustomerInfo:()=>new Promise(resolve=>{finish=resolve}),
    restorePurchases:async()=>info("pass")};
  const bill=createBilling(sdk,"ios",database(),()=>{});
  const started=bill.start();
  await new Promise(r=>setImmediate(r));
  await bill.restore();assert(bill.state.own.pass);
  finish(info());await started;assert(bill.state.own.pass);
});
test("失敗した権利照会の後も購入済みの更新を受け取り、再購入は止める",async()=>{
  const {bill,sdk}=await setup("android");
  sdk.getCustomerInfo=offline;
  await bill.buy("deep");
  await bill.receive(info("deep"));
  assert(bill.state.own.deep);assert(!bill.available("deep"));
  assert.equal(bill.state.pending,null);
});
test("端末記録の読込失敗でも権利を利用・復元でき、購入だけを止める",async()=>{
  const db=database();db.getItem=offline;
  const {bill}=await setup("ios",{getCustomerInfo:async()=>info("pass")},db);
  assert(bill.state.own.pass);assert(!bill.available("deep"));
  await bill.restore();assert(bill.state.own.deep);assert(!bill.available("yearly"));
});
