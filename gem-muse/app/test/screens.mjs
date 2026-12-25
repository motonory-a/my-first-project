// After npm run export, node test/screens.mjs (Playwright Chromium).
import {chromium} from 'playwright';
import jpeg from 'jpeg-js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {strip} from '../src/jpeg.mjs';
import {ja,en} from '../src/strings.mjs';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
const dir=process.env.SHOTS||'dist/checks';
fs.mkdirSync(dir,{recursive:true});
const errors=[];
try{
 for(const lang of (process.env.TEST_LANG?[process.env.TEST_LANG]:['ja','en']))for(const width of [360,393])for(const scale of [1,1.3]){
  const t=lang==='ja'?ja:en;
  const p=await browser.newPage({viewport:{width,height:810},locale:lang==='ja'?'ja-JP':'en-US',isMobile:true,hasTouch:true});
  p.setDefaultTimeout(5000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>{
   const {origin,pathname}=new URL(r.request().url());
   if(origin!=='https://test.invalid'){errors.push(origin);return r.abort()}
   if(pathname==='/'||/^\/_expo\/static\/js\/web\/index-[\w]+\.js$/.test(pathname))
    return r.fulfill({path:(process.env.DIST||'dist')+(pathname==='/'?'/index.html':pathname)});
   return r.abort();
  });
  await p.goto('https://test.invalid/');
  const button=name=>p.getByRole('button',{name,exact:true});
  const tap=name=>button(name).tap();
  const snap=async name=>{
   await p.waitForTimeout(150);
   const sizes=await p.evaluate(n=>{
    if(n>1)for(const el of document.querySelectorAll('[dir="auto"]')){
     if(!el.dataset.adjusted){
      const cs=getComputedStyle(el);
      const h=parseFloat(cs.lineHeight);
      el.style.fontSize=parseFloat(cs.fontSize)*n+'px';
      if(h)el.style.lineHeight=h*n+'px';
      el.dataset.adjusted=1;
     }
    }
    return [...document.querySelectorAll('[role=button]')].map(b=>{
     const r=b.getBoundingClientRect();return [r.width,r.height,r.left,r.right,b.scrollWidth-b.clientWidth];
    });
   },scale);
   assert(sizes.length&&sizes.every(([w,h,x,y,d])=>w>=48&&h>=48&&x>=0&&y<=width&&d<=1),JSON.stringify(sizes));
   await p.evaluate(()=>{for(const el of document.querySelectorAll('div'))if(el.scrollTop)el.scrollTop=0});
   await p.screenshot({path:path.join(dir,['gem',lang,width,scale,name].join('-')+'.png')});
  };
  await button(t.agree).waitFor();
  assert.equal(await button(t.camera).count(),0);
  await snap('1-consent');
  await tap(t.guide);await p.getByText(t.guideTitle,{exact:true}).waitFor();await snap('5-guide');
  await tap(t.home);await tap(t.agree);await snap('2-photo');
  const fixture=jpeg.encode({width:1400,height:700,data:Buffer.alloc(1400*700*4,180),exifBuffer:Buffer.from('Exif\0\0GPSLatitude')}).data;
  assert(fixture.includes('GPSLatitude'));
  const choose=async camera=>{
   const next=p.waitForEvent('filechooser');
   await tap(camera?t.camera:t.library);
   await (await next).setFiles({name:'test.jpg',mimeType:'image/jpeg',buffer:fixture});
   await button(t.send).waitFor();
  };
  await choose(width===393);
  const uri=await p.locator('img').first().getAttribute('src');
  const data=Buffer.from(uri.split(',')[1],'base64');
  assert.equal(data.length,strip(data).length);assert(!data.includes('GPSLatitude'));
  const decoded=jpeg.decode(data);
  assert.equal(decoded.width,1092);assert.equal(decoded.height,546);
  await snap('3-confirm');
  await tap(t.send);await p.getByText(t.caution,{exact:true}).waitFor();await snap('4-result');
  await p.getByText(t.unknown,{exact:true}).waitFor();assert.equal(await p.getByText(t.close,{exact:true}).count(),0);
  await tap(t.report);await p.getByText(t.reported,{exact:true}).waitFor();
  await tap(t.home);await choose(false);await tap(t.settings);await tap(t.revoke);
  assert.equal(await button(t.send).count(),0);assert.equal(await button(t.library).count(),0);
  assert.equal(await p.locator('img').count(),0);
  await tap(t.settings);await tap(t.examples);await p.getByText(t.close,{exact:true}).waitFor();
  await tap(t.home);await tap(t.agree);
  for(let i=0;i<3;i++){
   await choose(false);await tap(t.send);
   if(i<2){await p.getByText(t.unknown,{exact:true}).waitFor();await tap(t.home)}
   else await p.getByText(t.limit,{exact:true}).waitFor();
  }
  const saved=await p.evaluate(()=>JSON.stringify(localStorage));
  assert(!/jpeg|base64|GPS|test.jpg/.test(saved));assert(saved.length<250);
  console.log(lang,width,scale,'PASS');await p.close();
 }
 assert.deepEqual(errors,[]);
} catch(e){
 for(const c of browser.contexts())for(const p of c.pages())console.log((await p.locator('body').innerText()).slice(0,230),errors.slice(0,2));
 throw e;
} finally{await browser.close()}
