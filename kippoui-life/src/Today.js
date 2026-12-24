import React,{useState,useEffect} from 'react';
import {AppState,Text,View} from 'react-native';
import {Action,Field,gap} from './controls';
const c=require('./core');
const {todayJ,parseBirth,details}=require('./calendar');
const names=dirs=>dirs.map(p=>c.PJ[p]).join('・')||'該当なし';
const {outings}=require('./places');
export function Today({home,onMap}){
  const [j,day]=useState(todayJ);
  const [input,edit]=useState('');
  const [birth,setBirth]=useState('');
  const [error,warn]=useState(false);
  useEffect(()=>{
    const tick=()=>day(todayJ());
    const timer=setInterval(tick,15000);
    const sub=AppState.addEventListener('change',tick);
    return ()=>{clearInterval(timer);sub.remove()};
  },[]);
  const profile=parseBirth(birth,j);
  const result=profile&&details(profile,j);
  const examples=result?outings(home,result.daily):[];
  return <View style={gap}>
    <Text accessibilityRole="header">今日の方位　{c.fmt(j,true,true)}（日本時間）</Text>
    <Field label="生年月日（西暦8桁）" placeholder="例 19900415" keyboardType="number-pad"
      value={input} maxLength={10} onChangeText={v=>{edit(v);warn(false);setBirth('')}} />
    <Action onPress={()=>{const ok=parseBirth(input,j);warn(!ok);if(ok)setBirth(input)}}>今日の方位を見る</Action>
    {error&&<Text accessibilityRole="alert">1900年から今日までの実在する日を8桁で入力してください。</Text>}
    {result&&<>
      <Text>本命星　{c.STAR[profile.H]}　月命星　{c.STAR[profile.G]}</Text>
      <Text style={{fontSize:20}}>日盤の吉方位</Text>
      <View accessibilityLiveRegion="polite" style={{flexDirection:'row',flexWrap:'wrap',gap:12}}>
        {result.daily.map(p=><Text key={p} style={{fontSize:20}}>{c.PJ[p]} {c.CENTER[p]}°</Text>)}
        {!result.daily.length&&<Text>該当なし。今日は方位を絞らずにお過ごしください。</Text>}
      </View>
      <Text>年・月・日で重なる方位</Text>
      <Text>{names(result.all)}</Text>
      <Text>真北を0°に、時計回りの中心角を示します。九星気学に基づくお出かけの目安です。</Text>
      {home&&<Text>自宅から約8km以内の町の例（直線距離）</Text>}
      {examples.map(x=><Text key={x.dir}>{c.PJ[x.dir]}　{x.label}　約{x.distance.toFixed(1)}km</Text>)}
      {home&&!examples.length&&<Text>該当する町の例はありません。</Text>}
      <Action onPress={()=>{edit('');setBirth('')}}>生年月日を消す</Action>
    </>}
    <Text>生年月日はアプリを開いている間の計算だけに使い、送信・保存しません。</Text>
    <Text>自宅　{home?.label||'未登録'}　位置情報と磁石がなくても方位を確認できます。</Text>
    <Action onPress={onMap}>町名地図を開く</Action>
  </View>;
}
