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
test('元資料の48地域ごとに県・代表住所・緯度経度まで一致',()=>{
  // kaiun-site 7b2e3a2 の RG/PF と各 towns-N の先頭。再生成に追随させない。
  const known=require('./regions.json');
  a.equal(known.length,48);
  a.deepEqual(require('../data/towns.json').regions,known.map(r=>r.slice(0,2)));
  for(const [,pref,city,name,lat,lon] of known){
    const label=pref+city+name;
    a.deepEqual(lookup(label)[0],{label,lat,lon},label);
  }
});
test('参照版から再生成した全町と検索処理の指紋',()=>{
  const fs=require('node:fs'),{createHash}=require('node:crypto');
  for(const [path,expected] of [
    ['data/towns.json','7f6bc9bbc22f3041fdb9e8ed6d1e0ec07195fa7e337aadaeae44c387a0950754'],
    ['src/searchSite.js','57457d9404faaf70d9243afdc304969ce9053ff080df1a9c70c6009c504f594f']
  ])a.equal(createHash('sha256').update(fs.readFileSync(require.resolve('../'+path))).digest('hex'),expected,path);
});

test('町名だけでも全48地域の正しい自治体が選べる',()=>{
  for(const [,pref,city,name] of require('./regions.json')){
    for(const query of [name,city+name]){
      a.ok(lookup(query).some(m=>m.label===pref+city+name),query);
    }
  }
  const hits=lookup('幸町');
  a.ok(hits.some(m=>m.label==='埼玉県川越市幸町'));
  a.ok(new Set(hits.map(m=>m.label)).size>1);
  a.ok(hits.every(m=>!m.label.includes('目安')));
});
