import React,{useEffect,useRef,useState,useMemo} from 'react';
import {Pressable,Text,View,useWindowDimensions} from 'react-native';
import * as Location from 'expo-location';
import {Action,Field,gap} from './controls';
const {lookup,move,nearby,locate}=require('./places');

function LocalMap({point,choose}){
  const [radius,zoom]=useState(2);
  const [side,size]=useState(0);
  const {fontScale}=useWindowDimensions();
  const towns=useMemo(()=>nearby(point,radius),[point,radius]);
  const labels=[];
  for(const town of towns){
    const x=side*(town.x+1)/2,y=side*(town.y+1)/2;
    const width=(town.name.length+1)*14*fontScale;
    const short=width>side*0.55;
    const w=short?42*fontScale:Math.max(60,width);
    if(x<w/2||x>side-w/2||y<16*fontScale||y>side-28*fontScale||(Math.abs(x-side/2)<w/2+14*fontScale&&Math.abs(y-side/2)<30*fontScale))continue;
    if(labels.some(l=>Math.abs(l.x-x)<(l.w+w)/2&&Math.abs(l.y-y)<40*fontScale))continue;
    labels.push({...town,x,y,w,short});if(labels.length===12)break;
  }
  return <>
    <Text>町名地図　上が北／一辺 約{radius*2}km</Text>
    <Text>町の代表点を表示します。地図を押すと、その地点が中央の＋に移ります。</Text>
    <Pressable accessibilityRole="button" accessibilityLabel="町名地図の中心を移す"
      onLayout={e=>size(e.nativeEvent.layout.width)}
      onPress={e=>{
        if(!side)return;
        const locationX=e.nativeEvent.locationX??e.nativeEvent.offsetX;
        const locationY=e.nativeEvent.locationY??e.nativeEvent.offsetY;
        if(Number.isFinite(locationX)&&Number.isFinite(locationY))
          choose(move(point,2*locationX/side-1,1-2*locationY/side,radius));
      }} style={{width:'100%',aspectRatio:1,borderWidth:1,borderColor:'#2f4a7a',overflow:'hidden'}}>
      <View pointerEvents="none" style={{position:'absolute',inset:0,justifyContent:'center',alignItems:'center'}}>
        {labels.map((l,i)=><Text key={i} accessibilityLabel={l.name} style={{position:'absolute',left:l.x-l.w/2,
          top:l.y-12*fontScale,width:l.w,textAlign:'center',fontSize:13}}>{l.short?String(i+1):l.name}</Text>)}
        <Text style={{fontSize:24}}>＋</Text>
      </View>
    </Pressable>
    {labels.map((l,i)=>l.short&&<Text key={i}>{i+1}　{l.name}</Text>)}
    <Text>中央　{point.lat.toFixed(5)}, {point.lon.toFixed(5)}</Text>
    {!labels.length&&<Text>近くに表示できる町名がありません。縮小するか、別の住所を検索してください。</Text>}
    <View style={{flexDirection:'row',gap:4,flexWrap:'wrap'}}>
      {[[0,1,'北へ'],[0,-1,'南へ'],[-1,0,'西へ'],[1,0,'東へ']].map(([x,y,label])=>
        <Action key={label} onPress={()=>choose(move(point,x/4,y/4,radius))}>{label}</Action>)}
      <Action disabled={radius<=0.125} onPress={()=>zoom(radius/2)}>拡大</Action>
      <Action disabled={radius>=64} onPress={()=>zoom(radius*2)}>縮小</Action>
    </View>
  </>;
}

export function Home({home,commit,loadError}){
  const [value,edit]=useState(''),[matches,show]=useState([]);
  const [limit,setLimit]=useState(12);
  const [point,setPoint]=useState(home),[note,tell]=useState('');
  const [busy,save]=useState(false),[waiting,wait]=useState(false);
  const [confirming,askDelete]=useState(false);
  const seq=useRef(0);
  useEffect(()=>()=>{seq.current++},[]);
  function choose(p,message=''){
    askDelete(false);seq.current++;wait(false);setPoint(p);show([]);edit('');tell(message);
  }
  async function current(){
    const request=++seq.current;
    askDelete(false);wait(true);tell('現在地を確認中です。住所でも選べます。');
    const timer=setTimeout(()=>{
      if(request===seq.current){seq.current++;wait(false);tell('現在地を確認できません。住所か地図で選べます。')}
    },15000);
    const r=await locate(Location);
    clearTimeout(timer);
    if(request!==seq.current)return;
    wait(false);
    if(r.point)choose(r.point,Number.isFinite(r.accuracy)?'位置の誤差の目安 約'+Math.round(r.accuracy)+'m':'位置の精度は不明です。');
    else tell(r.reason);
  }
  async function apply(p){
    if(busy)return;
    askDelete(false);save(true);
    try{
      await commit(p);
      choose(p,p?'自宅をこの端末に登録しました。':'自宅の登録を消しました。');
    }catch{tell('端末の保存領域を確認してください。')}
    finally{save(false)}
  }
  return <View style={gap}>
    <Text accessibilityRole="header">自宅を選ぶ</Text>
    <Text>登録は任意です。町名だけ、市区町村と町名、または緯度,経度で検索できます。番地や建物名は不要です。</Text>
    <Field label="住所または座標" value={value} maxLength={100} placeholder="例 千代田区丸の内一丁目"
      onChangeText={v=>{askDelete(false);seq.current++;wait(false);edit(v);show([]);tell('')}}/>
    <Action disabled={!value.trim()} onPress={()=>{
      const hits=lookup(value);setLimit(12);show(hits);setPoint(null);tell(hits.length>1?'都道府県と市区町村を確認して町を選んでください。':hits.length?'町を選んでください。':'町が見つかりません。市区町村から入力してください。');
    }}>住所を検索</Action>
    <Text>現在地を選ぶと、候補の表示に一度だけ位置を使います。登録を押すまで保存しません。許可しない場合は町名で探せます。</Text>
    <Action disabled={busy||waiting} onPress={current}>現在地から選ぶ（任意）</Action>
    {!point&&<Action onPress={()=>choose(home||lookup('千代田区丸の内一丁目')[0])}>
      {home?'登録した地点の地図を開く':'東京駅付近から地図を開く'}</Action>}
    <Text accessibilityLiveRegion="polite">{note}</Text>
    {matches.slice(0,limit).map((m,i)=><Action key={i} onPress={()=>choose(m)}>{m.label}</Action>)}
    {matches.length>limit&&<Action onPress={()=>setLimit(limit+12)}>次の候補を表示（残り{matches.length-limit}件）</Action>}
    {point&&<>
      <Text>候補　{point.label}</Text>
      <Action disabled={busy||waiting} onPress={()=>apply(point)}>この地点を自宅に登録</Action>
      <LocalMap point={point} choose={choose}/>
    </>}
    {!home&&!loadError ? <Text>登録した自宅はありません。消去する必要はありません。</Text> : confirming ? <View style={gap}>
      <Text accessibilityRole="alert">端末に保存した自宅の登録を削除しますか？削除すると元に戻せません。</Text>
      <Action onPress={()=>askDelete(false)}>キャンセル</Action>
      <Action disabled={busy} onPress={()=>apply(null)}>登録を削除する</Action>
    </View> : <Action disabled={busy||waiting} onPress={()=>askDelete(true)}>自宅の登録を消す</Action>}
    <Text>登録した地点は端末の保護領域に保存します。地図は町名と座標の目安で、道路や建物の表示はありません。</Text>
    <Text>町丁目の位置　Geolonia 住所データ（CC BY 4.0）を開運の町から抽出して加工。https://creativecommons.org/licenses/by/4.0/</Text>
  </View>;
}
