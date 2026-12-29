// node tests/line-privacy.cjs (Playwright, no network)
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const html=require('node:fs').readFileSync(path.join(__dirname,'../index.html'),'utf8');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
 const failures=[];
 try{
  for(const width of [360,393])for(const scale of [1,1.3]){
   const page=await browser.newPage({viewport:{width,height:800}});
   await page.route('**/*',r=>r.request().url()==='https://test.invalid/'?r.fulfill({body:html,contentType:'text/html'}):r.abort());
   await page.goto('https://test.invalid/');
   for(const gift of [false,true]){
    const output=await page.evaluate(({gift,scale})=>{
     Object.assign(S,{birth:'1987-04-15',theme:THEMES[0].id,budget:1,gift,gender:'f',note:'青の希望'});
     S.step=flow().length-1;S.result=makeDesigns();render();
     const a=document.querySelector('#send');
     pcLineDialog('msg',decodeURIComponent(a.href.split('?')[1]));
     const texts=[document.querySelector('#out').textContent,decodeURIComponent(a.href),decodeURIComponent(document.querySelector('.pclapp').href),document.querySelector('.pclmsg').value];
     document.querySelector('#pcline').close();
     if(scale>1)[...document.querySelectorAll('#app *')].map(e=>[e,parseFloat(getComputedStyle(e).fontSize)]).forEach(([e,s])=>e.style.fontSize=s*scale+'px');
     a.scrollIntoView({block:'center'});
     return texts;
    },{gift,scale});
    for(const [index,t] of output.entries()){
     if(gift){
      assert(t.includes('プレゼント用')&&!t.includes('■完成図'));
      assert.equal(t.includes('青の希望'),index===0); // only the local copy preview
      if(index>0)assert(!/性別|価格帯|テーマ|デザイン/.test(t));
     }else assert(t.includes('青の希望')&&t.includes('■完成図')&&!t.includes('プレゼント用'));
     if(/1987|生年月日|ライフパス/.test(t))failures.push({width,scale,gift});
    }
    if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,'line-'+width+'-'+scale+'-'+gift+'.png')});
   }
   await page.close();
  }
  console.log('32 outputs, birthday leaks:',failures.length);
  assert.equal(failures.length,0);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
