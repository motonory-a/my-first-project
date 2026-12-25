// Local React Native Web layout checks only. No compass reading is simulated here.
const {build}=require('esbuild');
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=process.cwd(),out=path.resolve(process.argv[2]||'ai-reports/codex/screens');
fs.mkdirSync(out,{recursive:true});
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
        'expo-location':`export const Accuracy={Balanced:3},requestForegroundPermissionsAsync=async()=>({granted:false}),hasServicesEnabledAsync=async()=>false;
          export const getCurrentPositionAsync=async()=>{window.unexpected++},watchHeadingAsync=getCurrentPositionAsync;`,
        'expo-secure-store':`const data=new Map();export const getItemAsync=async k=>data.get(k),setItemAsync=async(k,v)=>data.set(k,v),deleteItemAsync=async k=>data.delete(k),WHEN_UNLOCKED_THIS_DEVICE_ONLY=1;`
      }[a.path]}));
    }}]})).outputFiles[0].text;
}
(async()=>{
  const js=await bundle();
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'});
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
      async function shot(key){
        await p.waitForTimeout(150);
        assert.deepEqual(errors,[]);
        const violations=await p.evaluate(()=>[...document.querySelectorAll('[role="button"],input')].filter(e=>{
          const r=e.getBoundingClientRect();return r.width&&(r.height<47.95||r.left<0||r.right>innerWidth+1);
        }).map(e=>e.innerText||e.outerHTML.slice(0,60)));
        assert.deepEqual(violations,[]);
        await p.screenshot({path:path.join(out,width+'-'+scale+'-'+key+'.png')});
      }
      try{
        await p.getByPlaceholder('例 19900415').fill('19900415');
        await tap('今日の方位を見る');await p.getByText(/^日盤の吉方位/).waitFor();await shot('today');
        assert.ok(await p.getByText(/^日盤の吉方位$/).count());
        await tap('方位磁石');await tap('磁石で測る');
        await p.getByText(/許可されていません/).waitFor();
        assert.equal(await p.getByText(/°\s+真北|°\s+磁北/).count(),0);
        await shot('denied');await tap('地図・文字で見る');
        await p.getByText(/^日盤の吉方位/).waitFor();
        await tap('自宅・地図');await tap('現在地から選ぶ（任意）');
        await p.getByText(/位置が許可されていません/).waitFor();
        assert.equal(await action('自宅の登録を消す').count(),0);
        await p.getByPlaceholder(/千代田区/).fill('幸町');await tap('住所を検索');
        while(!await action('埼玉県川越市幸町').count()) await p.getByRole('button',{name:/次の候補/}).click();
        await tap('埼玉県川越市幸町');await p.getByText(/候補.*川越市幸町/).waitFor();
        await p.getByPlaceholder(/千代田区/).fill('千代田区丸の内一丁目');
        await tap('住所を検索');await tap('東京都千代田区丸の内一丁目');
        await action('町名地図の中心を移す').evaluate(e=>e.scrollIntoView({block:"center"}));
        await shot('map');
        assert.deepEqual(await action('町名地図の中心を移す').evaluate(el=>[...el.querySelectorAll('[dir]')].filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.textContent)),[]);
        await action('町名地図の中心を移す').click({position:{x:125,y:90}});
        await p.getByText(/候補\s+地図で指定/).waitFor();
        await tap('この地点を自宅に登録');await p.getByText(/この端末に登録/).waitFor();
        await tap('今日の方位');await p.getByText(/自宅\s+地図で指定/).waitFor();
        await tap('自宅・地図');await tap('自宅の登録を消す');
        await tap('登録を削除する');await p.getByText(/消去する必要はありません/).waitFor();
        await tap('今日の方位');await p.getByText(/自宅\s+未登録/).waitFor();
        assert.equal(await p.evaluate(()=>window.unexpected),0);assert.deepEqual(errors,[]);
        console.log('PASS',width,height,scale);
      }catch(e){console.error(errors, (await p.locator('body').innerText()).slice(-270));throw e}
      finally{await p.close()}
    }
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
