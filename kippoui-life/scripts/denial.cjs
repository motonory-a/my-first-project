// Local React Native Web layout checks only. Includes synthetic boundary readings after an explicit retry.
const {build}=require('esbuild');
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const root=process.cwd();

async function bundle(){
  return (await build({stdin:{contents:`
    import {createRoot} from 'react-dom/client';
    import App from './App';
    const app=createRoot(document.getElementById('root'));
    let version=0;
    window.restart=()=>app.render(<App key={++version}/>);
    window.restart();`,resolveDir:root,loader:'jsx'},
    loader:{'.js':'jsx'},jsx:'automatic',bundle:true,write:false,platform:'browser',
    define:{__DEV__:'false','process.env.NODE_ENV':'"production"','process.env.EXPO_PUBLIC_COMPASS_TRIAL':'"1"',global:'globalThis'},
    resolveExtensions:['.web.js','.js','.json'],plugins:[{name:'fixtures',setup(b){
      b.onResolve({filter:/^(react-native|react-native-safe-area-context|expo-location|expo-secure-store)$/},a=>({path:a.path,namespace:'mock'}));
      b.onLoad({filter:/.*/,namespace:'mock'},a=>({resolveDir:root,loader:'jsx',contents:{
        'react-native':`import * as RN from 'react-native-web'; export * from 'react-native-web';
          export const Platform={OS:'android'};
          const scale=({style,...props},Component)=><Component {...props} style={[style,{fontSize:(RN.StyleSheet.flatten(style)?.fontSize||14)*window.factor}]}/>;
          export const Text=p=>scale(p,RN.Text), TextInput=p=>scale(p,RN.TextInput);
          export const useWindowDimensions=()=>({...RN.useWindowDimensions(),fontScale:window.factor});`,
        'react-native-safe-area-context':`import {View} from 'react-native-web';
          export const SafeAreaProvider=({children})=><View style={{flex:1}}>{children}</View>;
          export const SafeAreaView=({children,style})=><View style={[style,{paddingTop:24,paddingBottom:24}]}>{children}</View>;`,
        'expo-location':`export const Accuracy={Balanced:3},requestForegroundPermissionsAsync=async()=>({granted:!!window.allow}),hasServicesEnabledAsync=async()=>{if(!window.allow)window.unexpected++;return true};
          export const getCurrentPositionAsync=async()=>{window.unexpected++},watchHeadingAsync=async (cb,fail)=>{if(window.noSensor){fail();return {remove(){}}}window.heading=cb;return {remove(){delete window.heading}}};`,
        'expo-secure-store':`const data=window.db=new Map();export const getItemAsync=async k=>data.get(k),setItemAsync=async(k,v)=>data.set(k,v),deleteItemAsync=async k=>{window.deletes++;if(window.failDelete)throw Error("test");data.delete(k)},WHEN_UNLOCKED_THIS_DEVICE_ONLY=1;`
      }[a.path]}));
    }}]})).outputFiles[0].text;
}
(async()=>{
  const js=await bundle();
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||(require('node:fs').existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)});
  try{
    for(const [width,height] of [[360,640],[393,852]])for(const scale of [1,1.3]){
      const p=await b.newPage({viewport:{width,height},hasTouch:true,locale:'ja-JP',timezoneId:'Asia/Tokyo'});
      const errors=[];
      p.setDefaultTimeout(5000);
      p.on('pageerror',e=>errors.push(e.message));
      await p.route('**/*',r=>{errors.push('network');return r.abort()});
      await p.setContent('<!DOCTYPE html><html lang="ja"><meta charset="utf-8"><style>body,html,#root{height:100%;margin:0}#root{display:flex;flex-direction:column}</style><div id="root"></div></html>');
      await p.evaluate(v=>{window.factor=v;window.unexpected=0},scale);
      await p.addScriptTag({content:js});
      const action=name=>p.getByRole('button',{name,exact:true});
      const tap=name=>action(name).first().click();
      try{
        await p.getByPlaceholder('例 19900415').fill('19900415');
        await tap('今日の方位を見る');await p.getByText(/^日盤の吉方位/).waitFor();
        const before=await p.locator('body').innerText();
        await tap('利用規約・個人情報 / English');
        await p.getByText('Privacy (draft)',{exact:true}).waitFor();
        await tap('今日の方位へ戻る');
        assert.equal(await p.locator('body').innerText(),before);
        await tap('方位磁石');await tap('磁石で測る');
        await p.getByText(/許可されていません/).waitFor();
        assert.equal(await p.getByText(/°\s+真北|°\s+磁北/).count(),0);
        await tap('地図・文字で見る');
        await p.getByText(/^日盤の吉方位/).waitFor();
        assert.equal(await p.getByPlaceholder('例 19900415').inputValue(),'19900415');
        assert.equal(await p.locator('body').innerText(),before);
        assert.equal(await p.evaluate(()=>window.unexpected),0);assert.deepEqual(errors,[]);
        await p.evaluate(()=>{window.allow=true;window.noSensor=true});
        await tap('方位磁石');
        await p.getByText(/方位センサーがない端末/).waitFor();
        await tap('磁石で測る');
        await p.getByText('方位センサーを利用できません。',{exact:true}).waitFor();
        assert.equal(await p.getByText(/°\s+真北|°\s+磁北/).count(),0);
        await tap('地図・文字で見る');
        assert.equal(await p.locator('body').innerText(),before);
        await tap('町名地図を開く');
        await p.getByText(/候補の表示に一度/).waitFor();
        assert.equal(await p.evaluate(()=>window.unexpected),0);
        await p.evaluate(()=>{window.deletes=0});
        await tap('東京駅付近から地図を開く');
        await tap('この地点を自宅に登録');
        await p.getByText('自宅をこの端末に登録しました。').waitFor();
        const saved=await p.evaluate(()=>[...window.db]);
        assert.equal(saved.length,1);
        const reopen=async()=>{
          await p.evaluate(()=>window.restart());
          await p.getByPlaceholder('例 19900415').waitFor();
          await tap('自宅・地図');
          await p.getByText('自宅を選ぶ',{exact:true}).waitFor();
        };
        await tap('自宅の登録を消す');
        assert.equal(await p.evaluate(()=>window.deletes),0,'確認前に削除された');
        await tap('キャンセル');
        await reopen();
        await action('この地点を自宅に登録').waitFor();
        assert.deepEqual(await p.evaluate(()=>[...window.db]),saved);
        await p.evaluate(()=>{window.failDelete=true});
        await tap('自宅の登録を消す');await tap('登録を削除する');
        await p.getByText('端末の保存領域を確認してください。').waitFor();
        assert.deepEqual(await p.evaluate(()=>[...window.db]),saved);
        await reopen();
        await action('この地点を自宅に登録').waitFor();
        await p.evaluate(()=>{window.failDelete=false});
        await tap('自宅の登録を消す');await tap('登録を削除する');
        await p.getByText('自宅の登録を消しました。').waitFor();
        await reopen();await action('東京駅付近から地図を開く').waitFor();
        assert.deepEqual(await p.evaluate(()=>[window.deletes,window.db.size]),[2,0]);
        await p.evaluate(()=>{window.noSensor=false});
        await tap('方位磁石');await tap('磁石で測る');
        await p.waitForFunction(()=>typeof window.heading==="function");
        for(const [angle,expected] of [[14.99,'北　14.9°'],[15,'北東　15°'],[344.99,'北西　344.9°'],[345,'北　345°'],[359.99,'北　359.9°'],[0,'北　0°']]){
          await p.evaluate(trueHeading=>window.heading({trueHeading,accuracy:3}),angle);
          await p.getByText(expected+'　真北',{exact:true}).waitFor();
        }
        assert.deepEqual(errors,[]);
        console.log('PASS',width,height,scale);
      }finally{await p.close()}
    }
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
