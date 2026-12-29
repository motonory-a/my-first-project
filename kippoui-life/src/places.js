const {norm,engine}=require('./searchSite');
const {regions,cities}=require('../data/towns.json');
const key='kippoui.home.v1';
const valid=p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180&&typeof p.label==='string';
function unpack(row){
  return row[6].split(';').map(item=>{
    const [name,y,x]=item.split('|');
    return {name,lat:+y,lon:+x,n:norm(name)};
  });
}
const index=cities.map(row=>{
  const [group,city,s,w,n,e]=row;
  const nc=norm(city);
  return {pref:regions[group][1],city,nc,ncg:nc.replace(/^.+?郡/,''),
    lat:(s+n)/2,lon:(w+e)/2,get towns(){return unpack(row)}};
});
const search=engine(index,[...new Set(regions.map(r=>r[1]))]);
function chome(s){
  return s.replace(/(\d{1,2})丁目/g,(v,d)=>{
    const digits='一二三四五六七八九',t=Math.floor(d/10);
    if(+d===0)return v;
    return (t?(t>1?digits[t-1]:'')+'十':'')+(digits[d%10-1]||'')+'丁目';
  });
}
// 町名だけの完全一致用。座標は一致した行だけ数値に展開する。

function byTown(text){
  const needle=text+'|';
  const out=[];
  for(let i=0;i<index.length;i++){
    const raw=cities[i][6];
    // 座標を含む全件の展開を避ける。表記ゆれのある行だけ正規化する。
    const needsFold=(text.includes('ケ')&&raw.includes('ヶ'))||
      (text.includes('-')&&/[－‐ー−]/.test(raw))||
      (/[0-9]/.test(text)&&/[０-９]/.test(raw));
    if(!raw.includes(needle)&&!needsFold)continue;
    const city=index[i];
    for(const item of raw.split(';')){
      if(!needsFold&&!item.startsWith(needle))continue;
      const [name,y,x]=item.split('|');
      if(norm(name)===text)out.push({label:city.pref+city.city+name,lat:+y,lon:+x});
    }
  }
  return out;
}
function lookup(input){
  const text=chome(norm(input.normalize('NFKC')));
  if(!text)return [];
  const matches=[];
  for(const city of index){
    const prefix=[city.pref+city.nc,city.nc].find(v=>text.startsWith(v));
    if(!prefix)continue;
    const rest=text.slice(prefix.length);
    for(const t of city.towns){
      if(!rest||rest.startsWith(t.n)||t.n.startsWith(rest)){
        matches.push({label:city.pref+city.city+t.name,lat:t.lat,lon:t.lon});
      }
    }
  }
  // A shorter town can be a prefix of the requested chome.
  const rank=m=>{
    const label=norm(m.label);
    return label.endsWith(text)||text.endsWith(label)?2:text.includes(label)?1:0;
  };
  const towns=matches.length && matches.some(m=>rank(m)===2) ? [] : byTown(text);
  if(towns.length||matches.length){
    const sorted=matches.sort((a,b)=>rank(b)-rank(a));
    return [...towns,...sorted.slice(0,30).filter(m=>!towns.some(t=>t.label===m.label))];
  }
  return search(text).filter(valid).map(({lat,lon,label,lvl})=>({lat,lon,label:lvl===1?label+'（市区町村の目安）':label}));
}
function span(p,km){return {lat:km/111.32,lon:km/(111.32*Math.max(0.01,Math.cos(p.lat*Math.PI/180)))}}
function move(p,east,north,km){
  const d=span(p,km);
  return {label:'地図で指定した地点',lat:Math.max(-90,Math.min(90,p.lat+north*d.lat)),lon:((p.lon+east*d.lon+540)%360)-180};
}
function nearby(p,km){
  const d=span(p,km),list=[];
  for(const r of cities){
    if(r[2]>p.lat+d.lat||r[4]<p.lat-d.lat||r[3]>p.lon+d.lon||r[5]<p.lon-d.lon)continue;
    for(const t of unpack(r)){
      const x=(t.lon-p.lon)/d.lon,y=(p.lat-t.lat)/d.lat;
      if(Math.abs(x)<=1&&Math.abs(y)<=1)list.push({...t,x,y,label:regions[r[0]][1]+r[1]+t.name});
    }
  }
  return list.sort((a,b)=>(a.x*a.x+a.y*a.y)-(b.x*b.x+b.y*b.y));
}
async function locate(api){
  try{
    const p=await api.requestForegroundPermissionsAsync();
    if(!p.granted)return {reason:'位置が許可されていません。住所か地図から選べます。'};
    const {coords}=await api.getCurrentPositionAsync({accuracy:api.Accuracy.Balanced,mayShowUserSettingsDialog:false});
    const point={label:'現在地から選んだ地点',lat:coords.latitude,lon:coords.longitude};
    if(valid(point))return {point,accuracy:coords.accuracy};
  }catch{/* Never include the original system error or coordinates in logs. */}
  return {reason:'現在地を取得できません。住所か地図から選べます。'};
}
async function saveHome(db,p){
  if(!valid(p))throw Error('地点が不正です');
  const {label,lat,lon}=p;
  await db.setItemAsync(key,JSON.stringify({label,lat,lon}),{keychainAccessible:db.WHEN_UNLOCKED_THIS_DEVICE_ONLY});
}
async function loadHome(db){
  const raw=await db.getItemAsync(key);
  if(raw==null)return null;
  const p=JSON.parse(raw);
  if(!valid(p))throw Error('登録を確認できません');
  return p;
}
module.exports={lookup,move,nearby,locate,saveHome,loadHome,removeHome:db=>db.deleteItemAsync(key)};

function outings(home,directions){
  if(!home||!directions.length)return [];
  const {dist,bearing,palOf,edgeNear}=require('./core');
  const found=new Map();
  for(const t of nearby(home,8)){
    const angle=bearing(home,t),dir=palOf(angle),distance=dist(home,t);
    if(!directions.includes(dir)||distance<0.1||distance>8||edgeNear(angle))continue;
    if(!found.has(dir)||found.get(dir).distance>distance)found.set(dir,{...t,dir,distance});
  }
  return [...found.values()];
}
module.exports.outings=outings;
