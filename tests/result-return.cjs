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
   const counts=await page.evaluate(scale=>{
     const events=[];
     window.gtag=(kind,name)=>events.push(name);
     Object.assign(S,{birth:'1992-02-29',theme:THEMES[0].id,budget:1,gift:true,gender:'f',note:'青い石'});
     S.step=flow().findIndex(s=>s.k==='result')-1;S.result=null;
     go(1);
     for(let i of [null,0,1,2]){
       if(scale>1) Array.from(document.querySelectorAll('#app *'),e=>[e,parseFloat(getComputedStyle(e).fontSize)])
         .forEach(([e,size])=>e.style.fontSize=size*scale+'px');
       if(document.documentElement.scrollWidth>innerWidth+1)throw Error("overflow "+innerWidth);
       if(i!==null)document.querySelectorAll(".tab")[i].click();
       document.querySelector(i!==null?"#toOrder":"#toGuard").click();
       if(/1992|生年月日|ライフパス/.test(document.querySelector('#out').textContent+decodeURIComponent(document.querySelector('#send').href)))throw Error('date');
       go(-1);
     }
     const total=()=>['kantei_complete','conversion'].map(k=>events.filter(e=>e===k).length);
     const first=total();
     S.result=null;S.step--;go(1);
     return [first,total()];
   },scale);
   assert.deepEqual(counts,[[1,1],[2,2]]);
   await page.close();
  }
  console.log('PASS guard and all three designs, 4 displays, return and new result');

 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
