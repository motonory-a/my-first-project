import React,{useRef,useState} from 'react';
import {View,Text,ScrollView,Image,BackHandler} from 'react-native';
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context';
import {uuid} from 'expo';
import {getLocales} from 'expo-localization';
import * as Picker from 'expo-image-picker';
import {manipulateAsync} from 'expo-image-manipulator';
import {APP_NAME} from './name';
import {ja,en} from './src/strings.mjs';
import {Btn,s} from './src/ui';
import {catalog,submit,simulate} from './src/domain.mjs';
import {photo} from './src/photo.mjs';
import {trial,report} from './src/local';
import {deal} from './src/quiz.mjs';
import {discard} from './src/discard';

import {Book,useDay,copy} from './src/Book';

export default function App(){
 const today=useDay();
 const [query,setQuery]=useState('');
 const [lang,setLang]=useState(()=>getLocales()[0]?.languageCode==='ja'?'ja':'en');
 const [rounds,setRounds]=useState([]);
 const [picks,setPicks]=useState([]);
 const [step,setStep]=useState(0);
 const q=rounds[step];
 const chosen=picks[step];
 const score=picks.filter((id,i)=>rounds[i].id===id).length;
 const nameOf=id=>stone(catalog.find(x=>x.id===id));
 const startQuiz=()=>{setRounds(deal(rounds));setPicks([]);setStep(0);navigate('quiz')};
 const operation=useRef(null);
 const t=lang==='ja'?ja:en;
 const [page,setPage]=useState('intro'),[message,setMessage]=useState('');
 const [image,setImage]=useState(null),[result,setResult]=useState(null);
 const [busy,setBusy]=useState(false),[reported,setReported]=useState(false);
 // Consent is session-only. A restart always requires a new decision.
 const consent=useRef(false),lock=useRef(false);
 const stone=x=>lang==='ja'?x.stone:x.en;
 const navigate=next=>{
  if(lock.current)return;
  operation.current=null;setImage(null);setResult(null);setMessage('');setReported(false);setPage(next);
 };
 function home(){navigate(consent.current?'choose':'intro')}
 React.useEffect(()=>{
  const listener=BackHandler.addEventListener('hardwareBackPress',()=>{
   if(lock.current)return true;
   if(['choose','intro'].includes(page))return false;
   home();return true;
  });
  return ()=>listener.remove();
 },[page]);
 async function run(fn){
  if(lock.current)return;
  lock.current=true;setBusy(true);setMessage('');
  try{await fn()}catch(e){setMessage(e.message==='limit'?'limit':'error')}
  finally{lock.current=false;setBusy(false)}
 }
 function pick(camera){
  if(!consent.current)return;
  run(async()=>{
   if(camera&&!(await Picker.requestCameraPermissionsAsync()).granted){setMessage('permission');return}
   const launch=camera?Picker.launchCameraAsync:Picker.launchImageLibraryAsync;
   const r=await launch({mediaTypes:['images'],allowsEditing:false,exif:false,quality:1});
   if(r.canceled)return;
   const data=await photo(r.assets[0],manipulateAsync,discard);
   if(consent.current){operation.current=uuid.v4();setImage(data);setPage('confirm')}
  });
 }
 function check(){
  run(async()=>{
   try{
    const value=await submit(consent.current,image,trial,operation.current);
    operation.current=null;setImage(null);setResult(value);setPage('result');
   }catch(e){
    // A retry on this screen keeps the original operation, even after an ambiguous write.
    if(e.message==='limit'){operation.current=null;setImage(null);setPage('choose')}
    throw e;
   }
  });
 }
 const button=(label,onPress,main=false,disabled=false)=>
  <Btn label={label} onPress={onPress} kind={main?'main':'sub'} disabled={busy||disabled}/>;
 function card(x,near){
  return <View key={x.id} style={s.card}>
   <Text style={s.h2}>{stone(x)}</Text>
   {near&&<Text style={s.h3}>{t[near]}</Text>}
   <Text style={s.body}>{t.character} · {x.name}</Text>
  </View>;
 }
 return <SafeAreaProvider><SafeAreaView style={s.root}>
  <ScrollView key={page==='quiz' ? 'quiz'+step+':'+picks.length : page} contentContainerStyle={s.page}>
   <Text style={s.title}>{APP_NAME}</Text>
   {page==='intro'&&<>
    <Text style={s.h1}>{t.play}</Text>
    <Text style={s.body}>{t.offline}</Text>
     {button(t.start,startQuiz,true)}
    {button(copy[lang].today+' · '+stone(today),()=>{setQuery(today.en);navigate('guideTitle')})}
    {button(t.guide,()=>{setQuery('');navigate('guideTitle')})}
   </>}
   {!['quiz','finish'].includes(page)&&<Text style={s.note}>{t.demo}</Text>}
   <Text style={s.h1} accessibilityRole="header">{t[page]}</Text>
   {page==='quiz'&&<>
    <Text style={s.h3}>{step+1} / {rounds.length}</Text>
    <Text style={s.body}>{q[lang]}</Text>
    {chosen==null ? q.choices.map(id=><Btn key={id} kind="sub" label={nameOf(id)}
      onPress={()=>setPicks(prev=>prev.length===step?[...prev,id]:prev)}/>) : <>
      <Text accessibilityLiveRegion="polite" style={s.h2}>{chosen===q.id?t.correct:t.answer} {nameOf(q.id)}</Text>
      {chosen!==q.id&&<Text style={s.body}>{t.yours} {nameOf(chosen)}</Text>}
      {button(step===2?t.results:t.next,()=>step===2?navigate('finish'):setStep(step+1),true)}
    </>}
   </>}
   {page==='finish'&&<>
    <Text style={s.h2}>{score} / {rounds.length} {t.points}</Text>
    {button(t.replay,startQuiz,true)}
    {rounds.map((r,i)=><View style={s.card} key={r.id}>
      <Text style={s.h3}>{i+1}. {nameOf(r.id)}</Text>
      <Text style={s.body}>{r[lang]}</Text>
      <Text style={s.note}>{picks[i]===r.id?t.correct:t.yours+' '+nameOf(picks[i])}</Text>
    </View>)}
   </>}
   {['quiz','finish'].includes(page)&&button(t.exit,home)}
   {page==='intro'&&<>
    <Text style={s.body}>{t.purpose}</Text>
    {button(t.agree,()=>{consent.current=true;navigate('choose')},true)}
   </>}
   {page==='choose'&&<>
    {button(t.camera,()=>pick(true),true)}
    {button(t.library,()=>pick(false))}
   </>}
   {page==='confirm'&&<>
    <Image source={{uri:'data:image/jpeg;base64,'+image}} style={{height:200}} resizeMode="contain" accessible accessibilityLabel={t.confirm}/>
    <Text style={s.body}>{t.purpose}</Text>
    {button(t.send,check,true,!image||!consent.current)}
    {button(t.back,home)}
   </>}
   {page==='result'&&<>
    <View style={s.notice}><Text style={s.body}>{t.caution}</Text></View>
    {result.candidates.length?result.candidates.map(c=>card(catalog.find(x=>x.id===c.id),c.near)):<Text style={s.body}>{t.unknown}</Text>}
    {button(t.report,()=>run(async()=>{await report();setReported(true);setMessage('reported')}),false,reported)}
   </>}
   {page==='sample'&&<>
    <Text style={s.body}>{t.caution}</Text>
    {simulate('demo').candidates.map(c=>card(catalog.find(x=>x.id===c.id),c.near))}
   </>}
   {page==='settings'&&<>
    <Text style={s.body}>{t.purpose}</Text>
    {button(t.examples,()=>navigate('sample'))}
    {consent.current&&button(t.revoke,()=>{consent.current=false;navigate('intro');setMessage('reset')},true)}
   </>}
   {busy&&<Text accessibilityLiveRegion="polite" style={s.body}>{t.wait}</Text>}
   {!!message&&<Text accessibilityLiveRegion="polite" style={s.body}>{t[message]}</Text>}
   {!['choose','intro','quiz','finish'].includes(page)&&page!=='confirm'&&button(t.home,home)}
   {!['intro','guideTitle','quiz'].includes(page)&&button(t.guide,()=>{setQuery('');navigate('guideTitle')})}
   {!['settings','quiz'].includes(page)&&button(t.settings,()=>navigate('settings'))}
   {button(t.language,()=>setLang(lang==='ja'?'en':'ja'))}
   {page==='guideTitle'&&<Book lang={lang} initial={query}/>}
  </ScrollView>
 </SafeAreaView></SafeAreaProvider>;
}
