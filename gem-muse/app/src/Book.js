import React,{useEffect,useRef,useState} from 'react';
import {View,Text,TextInput,AppState} from 'react-native';
import storage from '@react-native-async-storage/async-storage';
import {Btn,s} from './ui';
import facts from './observations.json';
import catalog from './catalog.mjs';
import {key,read,filter,daily} from './book.mjs';

export function useDay(){
 const [today,update]=useState(daily);
 useEffect(()=>{
  const tick=()=>update(daily());
  const timer=setInterval(tick,30000);
  const listener=AppState.addEventListener('change',tick);
  return ()=>{clearInterval(timer);listener.remove()};
 },[]);
 return today;
}
export const copy={
 ja:{today:'今日の石',find:'石の名前・担当で検索',saved:'記録した石',all:'50種すべて',save:'出会った石に記録',remove:'記録から外す',note:'記録するのはこの端末に石の番号だけです。',empty:'該当する石がありません。',fail:'記録を読み書きできません。図鑑はそのまま読めます。',family:'仲間全体の特徴',ref:'資料',guide:'担当',clear:'全記録を消す',yes:'削除する',no:'取り消す'},
 en:{today:'Stone of the day',find:'Search by stone or guide',saved:'Saved stones',all:'All 50 stones',save:'Save to my collection',remove:'Remove from collection',note:'Only stone numbers are stored on this device.',empty:'No stones to show.',fail:'Storage unavailable. You can still read the guide.',family:'Family traits',ref:'Source',guide:'Guide',clear:'Clear collection',yes:'Confirm removal',no:'Cancel'}
};
export function Book({lang,initial}){
 const t=copy[lang];
 const [query,setQuery]=useState(initial);
 const [seen,setSeen]=useState([]),[only,setOnly]=useState(false);
 const [status,setStatus]=useState('loading'),lock=useRef(false);
 const [confirm,setConfirm]=useState(false);
 const [error,setError]=useState(false);
 useEffect(()=>{
  let active=true;
  storage.getItem(key).then(raw=>{if(active){setSeen(read(raw));setStatus('ok')}})
   .catch(()=>{if(active)setStatus('failed')});
  return ()=>{active=false};
 },[]);
 async function change(next){
  if(lock.current||status==='loading')return;
  lock.current=true;
  setConfirm(false);
  try{
   if(next.length)await storage.setItem(key,JSON.stringify(next));
   else await storage.removeItem(key);
   setSeen(next);setStatus('ok');setError(false);
  }catch{setError(true)}
  finally{lock.current=false}
 }
 const rows=filter(query,seen,only);
 return <>
  <Text style={s.note}>{t.note}</Text>
  <TextInput style={[s.body,{borderWidth:1,padding:12,minHeight:48,borderRadius:8}]} placeholder={t.find}
    placeholderTextColor="#695c4e" accessibilityLabel={t.find} value={query} onChangeText={setQuery} autoCapitalize="none"/>
  <Btn label={only?t.all:t.saved+' · '+seen.length} kind="sub" onPress={()=>setOnly(!only)}/>
  {(status==='failed'||error)&&<Text accessibilityRole="alert" style={s.body}>{t.fail}</Text>}
  {(seen.length>0||status==='failed')&&(confirm?<View>
    <Btn label={t.yes} onPress={()=>change([])}/><Btn kind="sub" label={t.no} onPress={()=>setConfirm(false)}/>
  </View>:<Btn kind="sub" label={t.clear} onPress={()=>setConfirm(true)}/>)}
  {!rows.length&&<Text style={s.note}>{t.empty}</Text>}
  {rows.map(x=>{
   const f=facts[catalog.indexOf(x)],has=seen.includes(x.id);
   return <View style={s.card} key={x.id}>
    <Text style={s.h2}>{lang==='ja'?x.stone:x.en}</Text>
    <Text style={s.h3}>{t.guide} · {x.name}</Text>
    {f.group!==x.en&&<Text style={s.note}>{t.family} · {f.group}</Text>}
    <Text style={s.body}>{f[lang]}</Text>
    <Text selectable style={s.note}>{t.ref} · {f.source.replace(/\//g,'/\u200b')}</Text>
    <Btn label={has?t.remove:t.save} disabled={status!=='ok'} kind="sub"
     onPress={()=>change(has?seen.filter(id=>id!==x.id):[...seen,x.id])}/>
   </View>
  })}
 </>;
}
