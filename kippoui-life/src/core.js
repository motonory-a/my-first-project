// Generated from motonory-a/kippoui-hikkoshi 0d1b6240a73bbd2966ce96aed1ee370e737a1fec by scripts/source.cjs
// ===== 九星気学 計算コア =====
const STAR=['','一白水星','二黒土星','三碧木星','四緑木星','五黄土星','六白金星','七赤金星','八白土星','九紫火星'];
const SHORT=['','一白','二黒','三碧','四緑','五黄','六白','七赤','八白','九紫'];
const ELEM=[null,'水','土','木','木','土','金','金','土','火'];
const GEN={'木':'火','火':'土','土':'金','金':'水','水':'木'};
const PAL=['N','NE','E','SE','S','SW','W','NW'];
const PJ={N:'北',NE:'北東',E:'東',SE:'南東',S:'南',SW:'南西',W:'西',NW:'北西',C:'中央'};
const OPP={N:'S',S:'N',NE:'SW',SW:'NE',E:'W',W:'E',SE:'NW',NW:'SE'};
const FLIGHT=['C','NW','W','NE','S','N','SW','E','SE'];
const BR='子丑寅卯辰巳午未申酉戌亥';
const STEM='甲乙丙丁戊己庚辛壬癸';
const BRPAL=['N','NE','NE','E','SE','SE','S','SW','SW','W','NW','NW'];
const CENTER={N:0,NE:45,E:90,SE:135,S:180,SW:225,W:270,NW:315};
const SECT={N:[345,15],NE:[15,75],E:[75,105],SE:[105,165],S:[165,195],SW:[195,255],W:[255,285],NW:[285,345]};
const SETSU=[315,345,15,45,75,105,135,165,195,225,255,285];
const MONTHNAME=['寅','卯','辰','巳','午','未','申','酉','戌','亥','子','丑'];

function wrap9(n){return ((n-1)%9+9)%9+1;}
function goodStar(H,s){
  if(s===5||s===H)return false;
  const a=ELEM[H],b=ELEM[s];
  return a===b||GEN[b]===a||GEN[a]===b;
}
function relName(H,s){
  const a=ELEM[H],b=ELEM[s];
  if(s===5)return '五黄';
  if(a===b)return '比和';
  if(GEN[b]===a)return '生気(相手から力をもらう)';
  if(GEN[a]===b)return '退気(力を注ぐ)';
  return '相剋';
}

// ---- 暦 ----
function jdn(y,m,d){const a=Math.floor((14-m)/12),yy=y+4800-a,mm=m+12*a-3;return d+Math.floor((153*mm+2)/5)+365*yy+Math.floor(yy/4)-Math.floor(yy/100)+Math.floor(yy/400)-32045;}
function fromJdn(J){const a=J+32044,b=Math.floor((4*a+3)/146097),c=a-Math.floor(146097*b/4),d=Math.floor((4*c+3)/1461),e=c-Math.floor(1461*d/4),m=Math.floor((5*e+2)/153);return {y:100*b+d-4800+Math.floor(m/10),m:m+3-12*Math.floor(m/10),d:e-Math.floor((153*m+2)/5)+1};}
const WD='日月火水木金土';
function fmt(J,withY=true,withW=false){const o=fromJdn(J);const w=WD[(J+1)%7];return (withY?o.y+'年':'')+o.m+'月'+o.d+'日'+(withW?'('+w+')':'');}
function rad(x){return x*Math.PI/180;}
function sunLon(jd){
  const T=(jd-2451545)/36525;
  const L0=280.46646+36000.76983*T+0.0003032*T*T;
  const M=rad(357.52911+35999.05029*T-0.0001537*T*T);
  const C=(1.914602-0.004817*T-0.000014*T*T)*Math.sin(M)+(0.019993-0.000101*T)*Math.sin(2*M)+0.000289*Math.sin(3*M);
  const om=rad(125.04-1934.136*T);
  let l=L0+C-0.00569-0.00478*Math.sin(om);
  return ((l%360)+360)%360;
}
const termCache={};
function termJdn(y,deg){
  const k=y+':'+deg; if(termCache[k]!=null)return termCache[k];
  let jd=jdn(y,3,20)-0.5+deg/360*365.2422; if(deg>=285)jd-=365.2422;
  for(let i=0;i<8;i++){const l=sunLon(jd);const diff=((deg-l+540)%360)-180;jd+=diff/0.98565;}
  return termCache[k]=Math.floor(jd+0.5+9/24); // 日本時間の日付
}
function yearStar(ky){const r=(11-(((ky%9)+9)%9))%9;return r===0?9:r;}
function monthBase(ys){return [1,4,7].includes(ys)?8:[3,6,9].includes(ys)?5:2;}
function monthStar(ky,idx){return wrap9(monthBase(yearStar(ky))-idx);}
function yearBranch(ky){return ((ky-4)%12+12)%12;}
function yearStem(ky){return ((ky-4)%10+10)%10;}
function solarMonths(y0,y1){
  const arr=[];
  for(let Y=y0;Y<=y1;Y++)for(let i=0;i<12;i++){arr.push({ky:Y,idx:i,branch:(i+2)%12,start:termJdn(i===11?Y+1:Y,SETSU[i])});}
  for(let i=0;i<arr.length-1;i++)arr[i].end=arr[i+1].start-1;
  arr.pop(); return arr;
}
function monthOf(J){const y=fromJdn(J).y;return solarMonths(y-1,y).find(m=>m.start<=J&&J<=m.end);}
function ganzhi(J){return ((J-11)%60+60)%60;}
function gzName(i){return STEM[i%10]+BR[i%12];}
function nearestKoshi(J){const i=ganzhi(J);const back=i,fwd=(60-i)%60;return fwd<back?J+fwd:J-back;}
const swCache={};
function switchPoints(y){
  if(swCache[y])return swCache[y];
  const pts=[];
  for(let Y=y-1;Y<=y+1;Y++){pts.push({j:nearestKoshi(termJdn(Y,270)),yang:true});pts.push({j:nearestKoshi(termJdn(Y,90)),yang:false});}
  pts.sort((a,b)=>a.j-b.j); return swCache[y]=pts;
}
function dayStar(J){
  const pts=switchPoints(fromJdn(J).y);let p=null;
  for(const q of pts){if(q.j<=J)p=q;}
  const n=J-p.j;
  return p.yang?{star:(n%9)+1,dir:1}:{star:9-(n%9),dir:-1};
}

// ---- 人・会社の星 ----
function profileFrom(y,m,d,label){
  const J=jdn(y,m,d);const mo=monthOf(J);
  return {label,H:yearStar(mo.ky),G:monthStar(mo.ky,mo.idx),ky:mo.ky,mIdx:mo.idx};
}

// ---- 方位盤 ----
function findPal(b,s){for(const p of FLIGHT)if(b[p]===s)return p;}
function board(center,branch,dir,profiles,haName){
  const b={};FLIGHT.forEach((p,k)=>b[p]=wrap9(center+dir*k));
  const bad={};const add=(p,r)=>{if(!p||p==='C')return;(bad[p]=bad[p]||[]);if(!bad[p].includes(r))bad[p].push(r);};
  const p5=findPal(b,5);if(p5!=='C'){add(p5,'五黄殺');add(OPP[p5],'暗剣殺');}
  add(OPP[BRPAL[branch]],haName);
  profiles.forEach(pr=>{const ph=findPal(b,pr.H);if(ph!=='C'){add(ph,pr.tag+'本命殺');add(OPP[ph],pr.tag+'本命的殺');}});
  return {b,bad,center,branch};
}
function evalPal(info,p,profiles){
  const s=info.b[p];
  if(info.bad[p])return {ok:false,best:false,star:s,why:info.bad[p]};
  const ok=profiles.every(pr=>goodStar(pr.H,s));
  const best=ok&&profiles.every(pr=>goodStar(pr.G,s));
  return {ok,best,star:s,why:ok?[]:['相性の合わない星('+SHORT[s]+')']};
}
function yearBoard(ky,profiles){return board(yearStar(ky),yearBranch(ky),1,profiles,'歳破');}
function monthBoard(mo,profiles){return board(monthStar(mo.ky,mo.idx),mo.branch,1,profiles,'月破');}
function dayBoard(J,profiles){const d=dayStar(J);return board(d.star,ganzhi(J)%12,d.dir,profiles,'日破');}
function monthGrade(mo,p,profiles){
  const y=evalPal(yearBoard(mo.ky,profiles),p,profiles),m=evalPal(monthBoard(mo,profiles),p,profiles);
  const ok=y.ok&&m.ok;
  return {ok,mark:ok?(y.best&&m.best?'◎':'○'):'×',y,m};
}
function dayOk(J,p,profiles){return evalPal(dayBoard(J,profiles),p,profiles).ok;}
function goodDays(mo,p,profiles,fromJ,max=6){
  const out=[];for(let j=Math.max(mo.start,fromJ);j<=mo.end&&out.length<max;j++){if(dayOk(j,p,profiles))out.push(j);}return out;
}

// ---- 地理 ----
function bearing(a,b){const f1=rad(a.lat),f2=rad(b.lat),dl=rad(b.lon-a.lon);const y=Math.sin(dl)*Math.cos(f2),x=Math.cos(f1)*Math.sin(f2)-Math.sin(f1)*Math.cos(f2)*Math.cos(dl);return (Math.atan2(y,x)*180/Math.PI+360)%360;}
function dist(a,b){const R=6371,f1=rad(a.lat),f2=rad(b.lat),df=rad(b.lat-a.lat),dl=rad(b.lon-a.lon);const h=Math.sin(df/2)**2+Math.cos(f1)*Math.cos(f2)*Math.sin(dl/2)**2;return 2*R*Math.asin(Math.sqrt(h));}
function destPoint(a,brg,km){const R=6371,d=km/R,t=rad(brg),f1=rad(a.lat),l1=rad(a.lon);const f2=Math.asin(Math.sin(f1)*Math.cos(d)+Math.cos(f1)*Math.sin(d)*Math.cos(t));const l2=l1+Math.atan2(Math.sin(t)*Math.sin(d)*Math.cos(f1),Math.cos(d)-Math.sin(f1)*Math.sin(f2));return {lat:f2*180/Math.PI,lon:l2*180/Math.PI};}
// 国土地理院の偏角の近似式(2020.0値)。西偏を正で返す
function declination(lat,lon){const p=lat-37,l=lon-138;return (8*60+15.822+18.462*p-7.726*l+0.007*p*p-0.007*p*l-0.655*l*l)/60;}
function palOf(b){for(const p of PAL){const [a,c]=SECT[p];if(a>c?(b>=a||b<c):(b>=a&&b<c))return p;}return 'N';}
function edgeNear(b){for(const p of PAL){const [a,c]=SECT[p];for(const e of [a,c]){const d=Math.abs(((b-e+540)%360)-180);if(d<3)return true;}}return false;}

module.exports={STAR,SHORT,ELEM,GEN,PAL,PJ,OPP,FLIGHT,BR,STEM,BRPAL,CENTER,SECT,SETSU,MONTHNAME,wrap9,goodStar,relName,jdn,fromJdn,WD,fmt,rad,sunLon,termCache,termJdn,yearStar,monthBase,monthStar,yearBranch,yearStem,solarMonths,monthOf,ganzhi,gzName,nearestKoshi,swCache,switchPoints,dayStar,profileFrom,findPal,board,evalPal,yearBoard,monthBoard,dayBoard,monthGrade,dayOk,goodDays,bearing,dist,destPoint,declination,palOf,edgeNear};
