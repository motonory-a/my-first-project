import React,{useEffect,useRef,useState} from 'react';
import {ScrollView,Text,View} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context';
import {Today} from './src/Today';
import {Compass} from './src/Compass';
import {Home} from './src/Home';
import {Action} from './src/controls';
const {loadHome,saveHome,removeHome}=require('./src/places');
// 承認後はこの1か所で日英一式を差し替える。
const legal = require('./src/legal.json');
export default function App(){
  const [tab,select]=useState('today'),[home,update]=useState(null);
  const [loaded,ready]=useState(false),[error,warn]=useState(false);
  const scroll=useRef(null);
  function go(name){select(name);scroll.current?.scrollTo({y:0,animated:false})}
  useEffect(()=>{
    let active=true;
    loadHome(SecureStore).then(h=>{if(active)update(h)}).catch(()=>{if(active)warn(true)})
      .finally(()=>{if(active)ready(true)});
    return ()=>{active=false};
  },[]);
  async function commit(p){
    if(p)await saveHome(SecureStore,p);else await removeHome(SecureStore);
    update(p);warn(false);
  }
  return <SafeAreaProvider><SafeAreaView style={{flex:1,backgroundColor:'white'}}>
    <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:16,gap:16}}>
      <Text accessibilityRole="header" style={{fontSize:22}}>開運！吉方位ライフ</Text>
      <View style={{flexDirection:'row',gap:6,flexWrap:'wrap'}}>
        <Action onPress={()=>go('today')}>今日の方位</Action>
        <Action onPress={()=>go('compass')}>方位磁石</Action>
        <Action onPress={()=>go('home')}>自宅・地図</Action>
      </View>
      {error&&<Text accessibilityRole="alert">登録地点を読み込めません。自宅・地図で削除または再登録できます。</Text>}
      <View style={{display:tab==='today'?'flex':'none'}}><Today home={home} onMap={()=>go('home')}/></View>
      {tab==='compass'&&<Compass onFallback={()=>go('today')}/>}
      {tab==='home'&&loaded&&<Home home={home} commit={commit} loadError={error}/>}
      {tab==='legal'
        ? <View style={{gap:12}}>
            {legal.map(line=><Text key={line}>{line}</Text>)}
            <Action onPress={()=>go('today')}>今日の方位へ戻る</Action>
          </View>
        : <Action onPress={()=>go('legal')}>利用規約・個人情報 / English</Action>}
    </ScrollView>
  </SafeAreaView></SafeAreaProvider>;
}
