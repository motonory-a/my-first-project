// From the repository root, run node tests/newyear1000.cjs with Playwright.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
 try{
  for(const [i,timezoneId] of ['Asia/Tokyo','Pacific/Honolulu'].entries()){
   const p=await browser.newPage({timezoneId,viewport:{width:i?390:320,height:800},serviceWorkers:'block'});
   p.setDefaultTimeout(4000);
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('**/*',r=>{
    const u=new URL(r.request().url()),f=path.resolve('.'+u.pathname);
    if(u.hostname!=='local.invalid'||!f.startsWith(process.cwd()+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.abort();
    return r.fulfill({path:f});
   });
   const url='https://local.invalid/index.html';
   async function wake(d){
    await p.clock.setFixedTime(new Date('2027-01-'+String(d).padStart(2,'0')+'T00:00:02'+offset));
    await p.evaluate(d=>{
     const ev=['visibilitychange','pageshow','focus'][d%3];
     (ev==='visibilitychange'?document:window).dispatchEvent(new Event(ev));
    },d);
   }
   const offset=i?'-10:00':'+09:00';
   await p.clock.install({time:new Date('2026-12-31T23:59:35'+offset)});
   await p.clock.pauseAt(new Date('2026-12-31T23:59:58'+offset));
   await p.goto(url);
   await p.clock.runFor(100);
   const before=await p.evaluate(()=>{
    Object.assign(S,{birth:'1992-02-29',theme:THEMES[0].id,budget:1,gift:true,gender:'f',note:''});
    S.step=flow().findIndex(s=>s.k==='result')-1; S.result=null;
    go(1);
    document.querySelector('.yrtabs').closest('details').open=true;
    document.querySelector('[data-yp="0"] .more').open=true;
    document.querySelector('[data-yr="1"]').click();
    document.querySelector('#pbd input').value='198';
    return JSON.stringify(S.result.designs.map(x=>x.d));
   });
   assert.match(await p.textContent('.lday'),/12\//);
   await p.clock.runFor(2300);
   assert.match(await p.textContent('.lday'),/：1\//);
   for(let d=1;d<=11;d++){
    await wake(d);
    assert.equal(await p.textContent('.month b'),d<6?'12月':'1月');
    assert.equal(await p.locator('.month:has(.lday) b').textContent(),'1月');
    assert.equal(await p.textContent('[data-yr="0"] b'),'2026年');
    assert.equal(await p.getAttribute('[data-yr="1"]','aria-selected'),'true');
    assert.equal(await p.evaluate(()=>document.querySelector('[data-yp="0"] .more').open),true);
    assert.equal(await p.inputValue('#pbd input'),'198');
    assert.equal(await p.evaluate(()=>JSON.stringify(S.result.designs.map(x=>x.d))),before);
    assert.equal(await p.evaluate(()=>S.result.F.year),2027);
   }
   assert.deepEqual(errors,[]);
   console.log(timezoneId,'PASS Dec 31 -> Jan 1 (timer), Jan 1-11 (wake), selections');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
