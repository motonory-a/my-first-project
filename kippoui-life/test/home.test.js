const test=require('node:test'),a=require('node:assert/strict');
const {lookup,move,nearby,locate,saveHome,loadHome,removeHome}=require('../src/places');
const sample={label:'東京都千代田区神田小川町二丁目',lat:35.6947,lon:139.76445};
test('県番号ではなくRGとPFの全48組',()=>{
  const {regions,cities}=require('../data/towns.json');
  a.equal(regions.length,48);
  a.equal(regions[0][0],'23区');a.equal(regions[1][1],'東京都');a.equal(regions[2][1],'神奈川県');a.equal(regions[13][1],'静岡県');
  a.equal(cities.reduce((n,r)=>n+r[6].split(';').length,0),189894);
});
test('住所から町を見つける。番地を保持しない',()=>{
  const hit=lookup('東京都 千代田区 神田小川町２丁目 3-4')[0];
  a.deepEqual(hit,sample);
  a.match(lookup('三島市大宮町二丁目')[0].label,/静岡県三島市/);
  a.match(lookup('東京都八王子市')[0].label,/東京都八王子市/);
  a.deepEqual(lookup(''),[]);
  a.deepEqual(lookup('999,999'),[]);
});
test('北が上。周囲は実在の地点、地図の移動で元の町名は残さない',()=>{
  const moved=move(sample,1,1,2);
  a.ok(moved.lat>sample.lat&&moved.lon>sample.lon);
  a.notEqual(moved.label,sample.label);
  a.ok(nearby(sample,2).some(r=>r.label===sample.label));
});
test('位置拒否のまま住所検索→地図→保存→再読込→削除',async()=>{
  let requests=0,store;
  const db={getItemAsync:async()=>store,setItemAsync:async(k,x)=>{store=x},deleteItemAsync:async()=>{store=null}};
  const res=await locate({requestForegroundPermissionsAsync:async()=>({granted:false}),getCurrentPositionAsync:()=>requests++});
  a.equal(requests,0);a.ok(res.reason);
  const home=move(lookup('静岡県三島市大宮町二丁目')[0],0.2,-0.3,1);
  await saveHome(db,home);a.deepEqual(await loadHome(db),home);
  await removeHome(db);a.equal(await loadHome(db),null);
});
test('大まかな現在地は保存せず候補として返す',async()=>{
  const r=await locate({requestForegroundPermissionsAsync:async()=>({granted:true}),Accuracy:{Balanced:3},
    getCurrentPositionAsync:async opts=>{a.equal(opts.accuracy,3);return {coords:{latitude:35,longitude:139,accuracy:1900}}}});
  a.equal(r.point.lat,35);a.equal(r.accuracy,1900);
});
test('壊れた保存・範囲外・取得失敗',async()=>{
  for(const v of ['{','{}','{"lat":-91,"lon":0,"label":"x"}'])await a.rejects(loadHome({getItemAsync:async()=>v}));
  await a.rejects(saveHome({}, {lat:NaN,lon:139,label:'x'}));
  a.ok((await locate({requestForegroundPermissionsAsync:async()=>{throw Error()}})).reason);
});
test('磁石なしで自宅から日盤に合う町の例を出す',()=>{
  const {outings}=require('../src/places'),c=require('../src/core');
  const result=outings(sample,['N','W','SW']);
  a.ok(result.length>0);
  for(const p of result){
    a.ok(['N','W','SW'].includes(p.dir));
    a.equal(p.dir,c.palOf(c.bearing(sample,p)));
    a.ok(p.distance>=0.1);
  }
  a.deepEqual(outings(null,['N']),[]);
});
