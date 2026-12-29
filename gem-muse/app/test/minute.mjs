// After Expo web export. Separate sessions, no backend, no consent or images.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {ja,en} from '../src/strings.mjs';
import {clues} from '../src/quiz.mjs';
import catalog from '../src/catalog.mjs';
const b=await chromium.launch({executablePath:process.env.CHROMIUM});
try{
 for(const [lang,width,scale,target] of [['ja',320,1.5,3],['en',360,1.3,0],['ja',375,1,1],['en',393,1.5,2],['ja',412,1.3,3]]){
  const p=await b.newPage({viewport:{width,height:640},locale:lang==='ja'?'ja-JP':'en-US',hasTouch:true});
  const t=lang==='ja'?ja:en,bad=[];
  p.setDefaultTimeout(4000);
  p.on('pageerror',e=>bad.push(e.message));
  await p.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.origin==='https://test.invalid'&&(u.pathname==='/'||/^\/_expo\/static\/js\/web\/index-[\w]+\.js$/.test(u.pathname)))
    return r.fulfill({path:'dist'+(u.pathname==='/'?'/index.html':u.pathname)});
   if(!['image','font'].includes(r.request().resourceType()))bad.push(u.origin);
   return r.abort();
  });
  await p.goto('https://test.invalid/');
  await p.getByText(t.start,{exact:true}).waitFor();
  await p.addStyleTag({content:'[dir=auto]{font-size:'+Math.round(16*scale)+'px!important;line-height:1.35!important}'});
  await p.context().setOffline(true);
  const answered=new Set();
  const start=Date.now();
  let steps=0;
  const tap=async label=>{
   const el=p.getByRole('button',{name:label,exact:true});
   await el.waitFor();
   const box=await el.boundingBox();
   assert(box.x>=0&&box.x+box.width<=width+1&&box.height>=48);
   if(steps===0)assert(box.y+box.height<=640);
   await el.tap();steps++;
  };
  await tap(t.start);
  for(let i=0;i<3;i++){
   await p.getByText((i+1)+' / 3',{exact:true}).waitFor();
   const body=await p.locator('body').innerText();
   const clue=clues.find(row=>body.includes(row[lang==='ja'?3:4]));
   answered.add(clue[0]);
   const id=clue[i<target?0:1];
   const stone=catalog.find(x=>x.id===id);
   await tap(lang==='ja'?stone.stone:stone.en);
   await tap(i<2?t.next:t.results);
  }
  await p.getByText(target+' / 3 '+t.points,{exact:true}).waitFor();
  const elapsed=Date.now()-start;
  assert(elapsed<60000&&steps===7);
  await tap(t.replay);await p.getByText('1 / 3',{exact:true}).waitFor();
  for(let i=0;i<3;i++){
   await p.getByText((i+1)+' / 3',{exact:true}).waitFor();
   const body=await p.locator('body').innerText();
   const clue=clues.find(row=>body.includes(row[lang==='ja'?3:4]));
   assert(!answered.has(clue[0]));
   answered.add(clue[0]);
   const stone=catalog.find(x=>x.id===clue[0]);
   await tap(lang==='ja'?stone.stone:stone.en);
   await tap(i<2?t.next:t.results);
  }
  await p.getByText('3 / 3 '+t.points,{exact:true}).waitFor();
  assert.equal(answered.size,6);
  assert.equal(steps,14);
  await tap(t.replay);
  await tap(t.exit);await p.getByText(t.start,{exact:true}).waitFor();
  assert.deepEqual(bad,[]);
  console.log('PASS',lang,width,scale,target,elapsed);
  await p.close();
 }
}finally{await b.close()}
