import React,{useEffect,useRef,useState} from 'react';
import {AppState,Platform,Text,View} from 'react-native';
import * as Location from 'expo-location';
import * as SecureStore from 'expo-secure-store';
import {Action,Field,gap} from './controls';
const {watch,record,degrees}=require('./compassLogic');
const trial=process.env.EXPO_PUBLIC_COMPASS_TRIAL==='1';
const entry=i=>'kippoui.test.'+i;
const slots=Array.from({length:10},(_,i)=>entry(i));
// Keep a single queue across tab changes. A new Log may mount while a delete is pending.
let pending=Promise.resolve();
function serial(task){
  const run=pending.then(task);
  pending=run.catch(()=>{});
  return run;
}
async function readLog(){
  const saved=await Promise.all(slots.map(key=>SecureStore.getItemAsync(key)));
  const rows=saved.filter(s=>s!=null).map(s=>{
    const row=JSON.parse(s);
    if(typeof row?.name!=='string'||typeof row.mode!=='string'||typeof row.accuracy!=='string'||
       ![row.angle,row.map,row.diff].every(Number.isFinite))throw Error('invalid record');
    return row;
  });
  return {rows,free:saved.findIndex(s=>s==null)};
}
function Log({value}){
  const [place,name]=useState(''),[angle,edit]=useState(''),[rows,setRows]=useState(null);
  const [busy,setBusy]=useState(true),[error,setError]=useState('');
  const locked=useRef(false);
  function reload(){
    setBusy(true);
    serial(readLog).then(data=>{setRows(data.rows);setError('')})
      .catch(()=>setError('記録を読み込めません。')).finally(()=>setBusy(false));
  }
  useEffect(reload,[]);
  async function save(clear){
    if(locked.current||busy||(!clear&&!rows))return;
    const item=record(value,place,angle);
    if(!clear&&!item)return setError('測定中に場所と地図の角度（0以上360未満）を入力してください。');
    locked.current=true;
    setBusy(true);
    try{
      const result=await serial(async()=>{
        if(clear){
          const results=await Promise.allSettled(slots.map(key=>SecureStore.deleteItemAsync(key)));
          if(results.some(r=>r.status==='rejected'))throw Error('partial delete');
          return [];
        }
        // A failed delete can leave holes. Only an absent key is writable.
        const {rows:current,free}=await readLog();
        if(free<0)throw Error('full');
        await SecureStore.setItemAsync(slots[free],JSON.stringify(item),{keychainAccessible:SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY});
        current.splice(free,0,item);
        return current;
      });
      setRows(result);setError('');name('');edit('');
    }catch{
      try{setRows((await serial(readLog)).rows)}
      catch{setRows(null)}
      setError('端末の記録を更新できませんでした。');
    }finally{locked.current=false;setBusy(false)}
  }
  return <View style={gap}>
    <Text>試験用の記録　{rows?.length??'–'}/10　この端末だけに保存</Text>
    <Field label="場所の呼び名（例 屋外1）" maxLength={24} value={place} onChangeText={name}/>
    <Field label="地図の真北から時計回りの角度" keyboardType="decimal-pad" value={angle} onChangeText={edit}/>
    <Action disabled={busy||!rows||rows.length>=10||value.angle==null} onPress={()=>save(false)}>今の向きと差を記録</Action>
    {!!error&&<Text accessibilityRole="alert">{error}</Text>}
    {!busy&&!rows&&<Action onPress={reload}>記録を読み直す</Action>}
    {rows?.map((r,i)=><Text key={i}>{r.name}　端末 {degrees(r.angle)}　地図 {degrees(r.map)}　差 {Math.round(r.diff*10)/10}°　{r.mode}・精度{r.accuracy}</Text>)}
    <Action disabled={busy} onPress={()=>save(true)}>試験の記録を全件消す</Action>
  </View>;
}
export function Compass({onFallback}){
  const [value,set]=useState({reason:'測定を開始すると、位置情報の許可を確認します。'});
  const end=useRef(null);
  function stop(){
    end.current?.();end.current=null;
    set({reason:'測定を停止しました。'});
  }
  useEffect(()=>{
    const sub=AppState.addEventListener('change',s=>{if(s==='background')stop()});
    return ()=>{sub.remove();end.current?.()};
  },[]);
  function start(){
    end.current?.();
    if(Platform.OS==='web')return set({reason:'磁石はiPhone・Androidのアプリでご利用ください。'});
    set({reason:'方位を確認中です。'});
    end.current=watch(Location,set);
  }
  return <View style={gap}>
    <Text accessibilityRole="header">方位磁石</Text>
    <Text>縦向きの端末を水平に持ち、上端を調べたい方向へ向けます。「磁石で測る」を押すと、真北の補正のため位置情報の許可を確認します。位置を保存・送信しません。</Text>
    <Text>方位センサーがない端末や、許可しない場合は「地図・文字で見る」で今日の方位に戻り、「町名地図を開く」を押してください。地図の上が北です。</Text>
    {value.angle!=null?<Text style={{fontSize:22}}>{value.direction}　{degrees(value.angle)}　{value.mode}</Text>:<Text>{value.reason}</Text>}
    <Text>精度　{value.accuracy||'未測定'}</Text>
    <Action onPress={start}>磁石で測る</Action>
    <Action onPress={stop}>測定を止める</Action>
    <Action onPress={()=>{stop();onFallback()}}>地図・文字で見る</Action>
    {trial&&<Log value={value}/>}
  </View>;
}
