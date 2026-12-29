// Local React Native Web layout checks only. Includes synthetic boundary readings after an explicit retry.
const {build}=require('esbuild');
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const root=process.cwd();

async function bundle(){
  return (await build({stdin:{contents:`
    import {createRoot} from 'react-dom/client';
    import App from './App';
    createRoot(document.getElementById('root')).render(<App/>);`,resolveDir:root,loader:'jsx'},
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
          export const getCurrentPositionAsync=async()=>{window.unexpected++},watchHeadingAsync=async cb=>{window.heading=cb;return {remove(){delete window.heading}}};`,
        'expo-secure-store':`const data=window.store=new Map();export const getItemAsync=async k=>{if(window.unreadable)throw Error();return data.get(k)},setItemAsync=async(k,v)=>{if(window.full)throw Error();data.set(k,v)},deleteItemAsync=async k=>{if(window.delay&&k.endsWith(".0"))await new Promise(resolve=>window.finish=resolve);if(window.partial&&k.endsWith(".1"))throw Error();data.delete(k)},WHEN_UNLOCKED_THIS_DEVICE_ONLY=1;`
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
        await tap('方位磁石');await tap('磁石で測る');
        await p.getByText(/許可されていません/).waitFor();
        assert.equal(await p.getByText(/°\s+真北|°\s+磁北/).count(),0);
        await tap('地図・文字で見る');
        await p.getByText(/^日盤の吉方位/).waitFor();
        assert.equal(await p.getByPlaceholder('例 19900415').inputValue(),'19900415');
        assert.equal(await p.locator('body').innerText(),before);
        assert.equal(await p.evaluate(()=>window.unexpected),0);assert.deepEqual(errors,[]);
        await p.evaluate(()=>{window.allow=true});
        await tap('方位磁石');await tap('磁石で測る');
        await p.waitForFunction(()=>typeof window.heading==="function");
        for(const [angle,expected] of [[14.99,'北　14.9°'],[15,'北東　15°'],[344.99,'北西　344.9°'],[345,'北　345°'],[359.99,'北　359.9°'],[0,'北　0°']]){
          await p.evaluate(trueHeading=>window.heading({trueHeading,accuracy:3}),angle);
          await p.getByText(expected+'　真北',{exact:true}).waitFor();
        }
        assert.deepEqual(errors,[]);
        const count=n=>p.getByText('試験用の記録 '+n+'/10',{exact:false}).waitFor();
        const fill=async(i)=>{
          await p.getByLabel('場所の呼び名（例 屋外1）').fill('試験'+i);
          await p.getByLabel('地図の真北から時計回りの角度').fill('359');
          await tap('今の向きと差を記録');
        };
        const reopen=async()=>{
          await tap('測定を止める');await tap('今日の方位');await tap('方位磁石');
          await tap('磁石で測る');
          await p.waitForFunction(()=>typeof window.heading==='function');
          await p.evaluate(()=>window.heading({trueHeading:1,accuracy:3}));
        };
        await count(0);
        await p.evaluate(()=>window.full=true);
        await fill(0);
        await p.getByText('端末の記録を更新できませんでした。').waitFor();
        await count(0);
        await p.evaluate(()=>window.full=false);
        for(let i=1;i<=10;i++){await fill(i);await count(i)}
        assert.equal(await p.evaluate(()=>window.store.size),10);
        await reopen();await count(10);
        await tap('試験の記録を全件消す');await count(0);
        await reopen();await count(0);
        assert.equal(await p.evaluate(()=>window.store.size),0);
        for(let i=1;i<=3;i++){await fill(i);await count(i)}
        await p.evaluate(()=>window.partial=true);
        await tap('試験の記録を全件消す');
        await p.getByText('端末の記録を更新できませんでした。').waitFor();
        await reopen();await count(1);await fill(4);await count(2);
        const values=await p.evaluate(()=>[...window.store.values()].map(x=>JSON.parse(x).name));
        console.log('After partial deletion, 2 on screen. Stored names:',values);
        assert.deepEqual([...values].sort(),['試験2','試験4']);
        await reopen();await count(2);
        console.log('reopened:',values.length);
        // Do not show a false empty list or write anything if a read fails.
        await p.evaluate(()=>{window.unreadable=true});
        await reopen();
        await p.getByText('記録を読み込めません。').waitFor();
        assert(await action('今の向きと差を記録').isDisabled());
        await p.evaluate(()=>{window.unreadable=false});
        await tap('記録を読み直す');await count(2);
        const original=await p.evaluate(()=>window.store.get('kippoui.test.1'));
        await p.evaluate(()=>window.store.set('kippoui.test.1','{'));
        await fill(5);
        await action('記録を読み直す').waitFor();
        assert(await action('今の向きと差を記録').isDisabled());
        assert.equal(await p.evaluate(()=>window.store.get('kippoui.test.1')),'{');
        await p.evaluate(v=>window.store.set('kippoui.test.1',v),original);
        await tap('記録を読み直す');await count(2);
        // Leave the page with one delayed deletion and one failed deletion.
        await p.evaluate(()=>{window.delay=true});
        await tap('試験の記録を全件消す');
        await p.waitForFunction(()=>typeof window.finish==='function');
        await reopen();
        assert(await action('今の向きと差を記録').isDisabled());
        await p.evaluate(()=>window.finish());
        await count(1);
        await fill(6);await count(2);
        assert.equal(await p.evaluate(()=>window.store.get('kippoui.test.1')),original);
        await p.evaluate(()=>{window.delay=false;window.partial=false});
        await tap('試験の記録を全件消す');await count(0);
        assert.equal(await p.evaluate(()=>window.store.size),0);
        assert.deepEqual(errors,[]);
        console.log('PASS',width,height,scale);
      }finally{await p.close()}
    }
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
