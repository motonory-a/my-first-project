// Run with Playwright after a web export. No external connections.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const dir=path.resolve(process.argv[2]||'dist'),b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  for(const width of [360,393]){
   const p=await b.newPage({viewport:{width,height:800},offline:true});
   p.setDefaultTimeout(4500);
   await p.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.origin!=='https://local.test')return r.abort();
    return r.fulfill({path:path.join(dir,u.pathname==='/'?'index.html':decodeURIComponent(u.pathname))});
   });
   const {suggest,recipe}=await import('../src/bracelet.js');
   const item=recipe(suggest('1988-03-02','x')[0]);
   assert.ok(item);
   const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('tamashii.v1')));
   await p.addInitScript(item=>{
    if(sessionStorage.fixture)return;
    sessionStorage.fixture='done';
    localStorage.setItem('tamashii.v1',JSON.stringify({birth:'1992-02-29',gender:'m',bracelets:[item],prefs:{morning:false},consent:{v:1},friends:[{name:'桜',birth:'1990-03-04'}]}));
   },item);
   await p.goto('https://local.test/');
   const tap=t=>p.getByText(t,{exact:true}).last().click();
   const answer=async(label,ok)=>{
    const dialog=p.waitForEvent('dialog');
    const clicked=tap(label);
    const d=await dialog;
    try {
    assert.equal(d.type(),'confirm');
    if(label==='入力を全部消す'){
     assert.match(d.message(),/保存した石の組み合わせ/);
     assert.match(d.message(),/定期購入は解約されません/);
    }
    } catch(error) { await d.dismiss(); await clicked; throw error; }
    if(ok)await d.accept();else await d.dismiss();
    await clicked;
   };
   await tap('相性');await answer('登録を消す',false);await p.reload();await tap('相性');
   await answer('登録を消す',true);
   await p.waitForFunction(()=>JSON.parse(localStorage.getItem('tamashii.v1')).friends.length===0);
   await p.reload();await tap('相性');assert.equal(await p.getByText('登録を消す').count(),0);
   await tap('設定');
   for(const label of ['アプリ利用規約','個人情報の取り扱い']){
    await tap(label+' / English');await tap('閉じる / Close');
   }
   await answer('入力を全部消す',false);
   await p.reload();await tap('設定');
   assert.deepEqual((await state()).bracelets,[item]);
   await answer('入力を全部消す',true);
   await p.waitForFunction(()=>!JSON.parse(localStorage.getItem('tamashii.v1'))?.birth);
   await p.reload();await p.waitForFunction(()=>document.body.innerText.trim().length>0);
   assert.equal((await state())?.bracelets?.length??0,0);
   assert.ok(!(await state())?.birth);
   console.log('PASS',width,'individual and full deletion, cancel, reload, legal');
   await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
