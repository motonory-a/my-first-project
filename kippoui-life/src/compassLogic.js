const {declination,palOf,PJ}=require('./core');
const valid=n=>Number.isFinite(n)&&n>=0&&n<360;
// 方位は実測値で決める。表示の丸めで次の区間に入るときだけ、手前の0.1度に留める。
function degrees(angle){
  const rounded=Math.round(angle*10)/10;
  const crosses=rounded===360||palOf(rounded)!==palOf(angle);
  return (crosses?Math.round(rounded*10-1)/10:rounded)+'°';
}
function reading(sample,point){
  if(!sample)return {reason:'方位を感知できません。'};
  const accuracy=['不明','低','中','高'][sample.accuracy]||'不明';
  if(![2,3].includes(sample.accuracy))return {accuracy,reason:'精度が不足しています。金属から離し、端末を8の字に動かして合わせてください。'};
  let angle=sample.trueHeading,mode='真北';
  if(!valid(angle)){
    if(!valid(sample.magHeading))return {accuracy,reason:'有効な向きを感知できません。'};
    if(!point||!Number.isFinite(point.lat)||!Number.isFinite(point.lon)||
      point.lat<20||point.lat>46||point.lon<122||point.lon>154)
      return {accuracy,reason:'磁北補正に使う日本付近の現在地を確認できません。'};
    angle=(sample.magHeading-declination(point.lat,point.lon)+360)%360;
    mode='磁北＋偏角補正';
  }
  return {angle,mode,accuracy,direction:PJ[palOf(angle)]};
}
function record(r,name,value){
  const map=Number(value);
  if(!valid(r.angle)||!name.trim()||!/^\d{1,3}(\.\d+)?$/.test(value.trim())||!valid(map))return null;
  const delta=Math.abs(map-r.angle);
  return {name:name.trim().slice(0,24),angle:r.angle,accuracy:r.accuracy,mode:r.mode,map,diff:Math.min(delta,360-delta)};
}
// Acquire only on explicit request. A late native subscription must remove itself.
function watch(api,publish,timeout=15000){
  let stopped=false,sub,timer,last,point,locating=false;
  function stop(){
    if(stopped)return;
    stopped=true;clearTimeout(timer);sub?.remove();
  }
  function fail(reason){if(!stopped){stop();publish({reason})}}
  function arm(){
    clearTimeout(timer);
    timer=setTimeout(()=>fail('新しい方位を感知できません。端末を少し回してから再試行してください。'),timeout);
  }
  async function receive(sample){
    if(stopped)return;
    arm();last=sample;publish(reading(last,point));
    if(!valid(sample?.trueHeading)&&valid(sample?.magHeading)&&!locating&&!point){
      locating=true;
      try{
        const {coords}=await api.getCurrentPositionAsync({accuracy:api.Accuracy.Balanced,mayShowUserSettingsDialog:false});
        point={lat:coords.latitude,lon:coords.longitude};
        if(!stopped)publish(reading(last,point));
      }catch{/* Keep the explicit no-fix message, never guess from home. */}
    }
  }
  (async()=>{
    const permission=await api.requestForegroundPermissionsAsync();
    if(stopped)return;
    if(!permission.granted)return fail('位置情報が許可されていません。');
    arm();
    if(!await api.hasServicesEnabledAsync())return fail('位置情報がオフです。');
    if(stopped)return;
    sub=await api.watchHeadingAsync(receive,()=>fail('方位センサーを利用できません。'));
    if(stopped)sub.remove();
  })().catch(()=>fail('この端末では方位を取得できません。'));
  return stop;
}
module.exports={degrees,reading,watch,record};
