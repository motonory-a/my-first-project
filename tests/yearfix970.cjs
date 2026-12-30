// Run from repository root with Playwright and CHROMIUM. Serve only this checkout.
const {chromium}=require('playwright'), assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const url='https://local.invalid/index.html';
const zones=['Asia/Tokyo','Pacific/Honolulu'];
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM});
 try {
  for(const [i,timezoneId] of zones.entries()){
   const p=await b.newPage({viewport:{width:i?393:360,height:800},timezoneId,serviceWorkers:'block',hasTouch:true});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message.slice(0,150)));
   await p.route('**/*',r=>{
    const u=new URL(r.request().url()), f=path.resolve('.'+u.pathname);
    return u.hostname==='local.invalid' && f.startsWith(process.cwd()+'/') && fs.existsSync(f) && fs.statSync(f).isFile()
      ? r.fulfill({path:f}) : r.abort();
   });
   const offset=i?'-10:00':'+09:00';
   const cases=['2026-12-31T23:50:00+09:00','2027-01-01T00:00:00+09:00','2027-01-01T09:00:00+09:00',
     '2027-01-04T00:00:00+09:00','2027-01-07T00:00:00+09:00','2027-01-08T00:00:00+09:00',
     '2027-02-03T23:59:59'+offset,'2027-02-04T00:00:00'+offset,'2027-02-04T20:00:00+09:00'];
   const results=[];
   for(const [j,instant] of cases.entries()){
    await p.clock.setFixedTime(new Date(instant));
    await p.goto(url);
    const result=await p.evaluate(()=>{
      Object.assign(S,{birth:'1992-02-29',theme:THEMES[0].id,budget:1,gift:true,gender:'f',note:''});
      S.step=flow().findIndex(s=>s.k==='result')-1; S.result=null;
      go(1);
      const tabs=document.querySelector('.yrtabs');
      tabs.closest('details').open=true;
      const years=[...tabs.querySelectorAll('button')].map(b=>b.textContent);
      const note=tabs.previousElementSibling.textContent;
      const current=document.querySelector('[data-yp="0"]'),next=document.querySelector('[data-yp="1"]');
      tabs.querySelector('[data-yr="1"]').click();
      const switched=current.hidden&&!next.hidden;
      tabs.querySelector('[data-yr="0"]').click();
      return {years,switched:switched&&!current.hidden&&next.hidden,
        label:note.includes('立春')&&note.includes('2月4日'),
        fits:tabs.scrollWidth<=tabs.clientWidth+1 && document.documentElement.scrollWidth<=innerWidth+1};
    });
    assert.deepEqual(result.years,j<7?['今年2026年','来年2027年']:['今年2027年','来年2028年']);
    assert(result.switched && result.fits);
    results.push(result.label);
   }
   console.log(timezoneId,'year pairs',results.length,'with explanation',results.filter(Boolean).length);
   assert(results.every(Boolean));
   assert.deepEqual(errors,[]);
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
