const test=require('node:test');
const a=require('node:assert/strict');
const {reading,record,watch}=require('../src/compassLogic');
const {declination}=require('../src/core');
const tokyo={lat:35.68,lon:139.76};
const good={accuracy:3,magHeading:2,trueHeading:0};
test('真北0も実測として優先',()=>a.equal(reading(good,tokyo).angle,0));
test('西偏を引いて360を折り返す',()=>{
  const r=reading({...good,trueHeading:-1},tokyo);
  a.equal(r.angle,362-declination(tokyo.lat,tokyo.lon));
  a.match(r.mode,/磁北/);
});
test('存在しない方位・不正値・低精度に角度を足さない',()=>{
  for(const v of [undefined,{},...[-1,0,1,4,NaN,null].map(accuracy=>({...good,accuracy})),
    {...good,trueHeading:-1,magHeading:NaN},{...good,trueHeading:360,magHeading:-1}])
    a.equal(reading(v,tokyo).angle,undefined);
  a.equal(reading({...good,trueHeading:-1}).angle,undefined);
});
test('実測なし・地図角なしでは記録不可、北を挟む差は2度',()=>{
  a.equal(record({},'公園','20'),null);
  for(const deg of ['',' ', '-1','360','x'])a.equal(record(reading(good),'公園',deg),null);
  const item=record(reading({...good,trueHeading:359}),'公園','1');
  a.equal(item.diff,2);a.equal(item.map,1);a.equal(item.angle,359);
});
const wait=()=>new Promise(r=>setImmediate(r));
const device={requestForegroundPermissionsAsync:async()=>({granted:true}),hasServicesEnabledAsync:async()=>true};
test('許可なし・サービスなし・センサーなしでは角度なし',async()=>{
  for(const overrides of [{requestForegroundPermissionsAsync:async()=>({granted:false})},
     {hasServicesEnabledAsync:async()=>false},{watchHeadingAsync:async()=>{throw Error()}}]){
    let result;
    const stop=watch({...device,...overrides},r=>result=r);
    await wait();stop();a.ok(result.reason);a.equal(result.angle,undefined);
  }
});
test('端末の値に追従し低精度になると古い数字を消す',async()=>{
  let send,r;
  const stop=watch({...device,watchHeadingAsync:async cb=>{send=cb;return {remove(){}}}},x=>r=x);
  await wait();
  for(const h of [0,51.3,298,14.9]){send({...good,trueHeading:h});a.equal(r.angle,h)}
  send({...good,accuracy:1});a.equal(r.angle,undefined);a.match(r.reason,/合わせ/);
  stop();send(good);a.equal(r.angle,undefined);
});
test('計測なしのタイムアウトと遅れて届く購読の解除',async()=>{
  let finish,result,removed=0;
  const stop=watch({...device,watchHeadingAsync:()=>new Promise(r=>finish=r)},r=>result=r,15);
  await new Promise(r=>setTimeout(r,35));
  a.match(result.reason,/感知/);a.equal(result.angle,undefined);
  stop();finish({remove:()=>removed++});await wait();a.equal(removed,1);
});
test('拒否時は利用可能なセンサー・位置・サービスの呼び出しもゼロ',async()=>{
  const calls=[],results=[];
  const stop=watch({...device,Accuracy:{Balanced:3},
    requestForegroundPermissionsAsync:async()=>({granted:false}),
    hasServicesEnabledAsync:async()=>{calls.push('services');return true},
    watchHeadingAsync:async receive=>{calls.push('heading');await receive({...good,trueHeading:90});return {remove(){}}},
    getCurrentPositionAsync:async()=>{calls.push('position');return {coords:{latitude:35,longitude:139}}}
  },r=>results.push(r));
  await wait();stop();
  a.deepEqual(calls,[]);
  a.deepEqual(results,[{reason:'位置情報が許可されていません。'}]);
});

test('境界直前も表示角と実測の方位が同じ。記録は元の精度',()=>{
  const {degrees}=require('../src/compassLogic');
  const {palOf,PJ}=require('../src/core');
  for(const edge of [15,75,105,165,195,255,285,345,360]){
    for(const delta of [-0.051,-0.05,-0.001,-1e-12,0,0.001,0.051]){
      const angle=(edge+delta)%360;
      const r=reading({trueHeading:angle,accuracy:3});
      const shown=Number(degrees(angle).slice(0,-1));
      a.equal(PJ[palOf(shown)],r.direction);
      a.ok(shown>=0&&shown<360&&Math.abs(angle-shown)<0.1);
      a.equal(record(r,'試験','12').angle,angle);
    }
  }
  a.equal(degrees(14.99),'14.9°');
  a.equal(degrees(15),'15°');
  a.equal(degrees(97.78),'97.8°');
});
