// Synthetic fields only. Never follow links, use actual location, or load remote assets.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const url='https://test.invalid/';
let ok=0,ng=0;
function check(name,pass){if(pass)ok++;else{ng++;console.error('FAIL',name)}}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
 try{
 for(const width of [360,390]){
  const p=await browser.newPage({viewport:{width,height:800},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const errors=[];p.on('pageerror',e=>errors.push(e.name));
  await p.route('**/*',r=>r.request().url()===url?r.fulfill({contentType:'text/html',body:html}):r.abort());
  await p.addInitScript(()=>{
   // Seed old data in the new document, after the previous page's pagehide.
   if(window.name==='legacy'||window.name==='expired'){
    sessionStorage.setItem('kstate',JSON.stringify({s:{step:1,birth:'1997-04-15',gift:true},
     t:Date.now()-(window.name==='expired'?4*3600e3:0)}));
    window.name='';
   }
   window.writes=[];const put=Storage.prototype.setItem;
   Storage.prototype.setItem=function(k,v){writes.push([k,v]);return put.call(this,k,v)};
  });
  await p.goto(url);
  const tap=s=>p.locator(s).first().tap({timeout:5000});
  const input=async(y,g)=>{
   await p.fill('#bd input',y);
   await p.selectOption('#bd [data-bp=m]','4');await p.selectOption('#bd [data-bp=d]','15');
   await tap('[data-g='+g+']');await tap('#next');
  };
  await tap('#start');await input('1981','m');await tap('#back');
  const mine=await p.evaluate(()=>localStorage.getItem(STORE));
  check('owner saved',mine?.includes('1981-04-15'));
  await tap('[data-gift="1"]');
  await p.evaluate(()=>{window.events=[];window.gtag=(...v)=>events.push(v);writes.length=0});
  await input('1997','f');
  for(let n=0;n<12;n++){
   const k=await p.evaluate(()=>flow()[S.step].k);
   if(k==='result')break;
   if(k==='free')await p.fill('#fr','gift-private-free');
   if(['theme','branch','budget'].includes(k)){
    const before=await p.evaluate(()=>S.step);
    await tap('.opt');await p.waitForFunction(i=>S.step!==i,before);
   }else await tap('#next');
  }
  check('no recipient share URL',await p.locator('[data-track=share_friend]').count()===0);
  await tap('#toGuard');await p.fill('#nt','gift-private-note');
  const v=await p.evaluate(()=>{
   document.dispatchEvent(new Event('visibilitychange'));saveSession();
   return {session:sessionStorage.getItem('kstate'),local:localStorage.getItem(STORE),
    writes,events,href:decodeURIComponent($('send').href),copy:$('out').textContent,
    state:JSON.stringify([history.state,location.href])};
  });
  check('no transient writes',!v.writes.length);
  check('no stored inputs',!(/1997|gift-private|"gift":true/.test(v.session))&&v.local===mine);
  check('no URL inputs',!/1997|gift-private|性別|価格帯|テーマ|完成図/.test(v.href+v.state));
  check('manual copy only',v.copy.includes('gift-private-note')&&!v.copy.includes('1997'));
  check('anonymous metrics',!/gender|soul|design"|budget"|1997|gift-private/.test(JSON.stringify(v.events.map(e=>e[2]))));
  await tap('#back');check('order back',await p.evaluate(()=>S.gift&&flow()[S.step].k==='result'));
  await tap('#toGuard');await p.reload();
  check('reload',await p.evaluate(()=>!S.gift&&S.birth==='1981-04-15'&&!S.note&&!S.free&&!$('send')));
  await p.evaluate(()=>{Object.assign(S,BLANK(),{step:1,birth:'1981-04-15',gender:'m'});render()});
  await tap('[data-gift="1"]');await input('1997','f');
  await p.evaluate(()=>{S.note='gift-private';S.ans.test=1;S.free='gift-private';S.budget=1});
  await tap('#back');await tap('[data-gift="0"]');
  check('owner isolated',await p.evaluate(()=>S.birth==='1981-04-15'&&S.gender==='m'&&!S.note&&!S.free&&!S.ans.test&&S.budget===null));
  await tap('[data-gift="1"]');await input('1997','f');await tap('#back');await tap('#back');
  check('birth back',await p.evaluate(()=>!S.gift&&S.step===0&&S.birth==='1981-04-15'));
  for(const age of [0,4*3600e3]){
   await p.evaluate(a=>{window.name=a?'expired':'legacy'},age);
   await p.reload();
   check('legacy rejected',await p.evaluate(()=>!S.gift&&S.birth==='1981-04-15'&&!sessionStorage.getItem('kstate')?.includes('1997')));
  }
  await p.evaluate(()=>{Object.assign(S,BLANK(),{gift:false,birth:'1981-04-15',step:2,free:'mine'});render()});
  await p.reload();
  check('self restore',await p.evaluate(()=>S.step===2&&S.free==='mine'&&!S.gift));
  await p.evaluate(()=>{S.step=1;render()});await tap('[data-gift="1"]');await input('1997','f');
  await p.evaluate(()=>{window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))});
  check('history restore',await p.evaluate(()=>!S.gift&&!JSON.stringify(S).includes('1997')));
  check('owner unchanged',mine===await p.evaluate(()=>localStorage.getItem(STORE)));
  check('no errors',!errors.length);
  await p.evaluate(()=>{Object.assign(S,BLANK(),{step:1,birth:'1981-04-15'});render()});
  await tap('[data-gift="1"]');await input('1997','f');
  await p.goto('about:blank');await p.goBack();
  check('browser Back',await p.evaluate(()=>!S.gift&&S.birth==='1981-04-15'&&!$('send')));
  await p.close();console.log(width,{ok,ng});
 }
 }finally{await browser.close()}
 if(ng)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
