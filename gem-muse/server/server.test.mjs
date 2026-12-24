import test from 'node:test';
import assert from 'node:assert/strict';
import worker,{Ledger} from './worker.mjs';
import {simulate,clean,limits,reserve} from '../app/src/domain.mjs';
import {strip} from '../app/src/jpeg.mjs';
import jpeg from 'jpeg-js';
const img=Buffer.from(strip(jpeg.encode({width:3,height:3,data:Buffer.alloc(36)}).data)).toString('base64');
const body={consent:true,image:img,device:'abcdefgh1234567890'};
const req=(b=body)=>new Request('https://example.invalid/read',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});
function env(extra={}){
 const map=new Map();
 const storage={async transaction(fn){return fn({get:k=>map.get(k),put:(k,v)=>map.set(k,v)})}};
 const e={...extra},ledger=new Ledger({storage},e);
 let queue=Promise.resolve();
 e.LEDGER={idFromName:v=>v,get:()=>({fetch:r=>queue=queue.then(()=>ledger.fetch(r))})};
 return {e,map};
}
test('no image, raw id, free text or client entitlement in storage',async()=>{
 const {e,map}=env();
 for(let i=0;i<4;i++){
  const r=await worker.fetch(req({...body,paid:true}),e);
  assert.equal(r.status,i<3?200:429);
  assert.match(r.headers.get('Cache-Control'),/no-store/);
  if(!i)assert.deepEqual(await r.json(),simulate());
 }
 assert(!JSON.stringify([...map]).includes(img));assert(!JSON.stringify([...map]).includes(body.device));
});
test('invalid input, missing consent, metadata and store failure',async()=>{
 const {e,map}=env();
 for(const b of [{...body,consent:false},{...body,device:''},{...body,image:'bad'},{...body,image:img+'YWJj'}])
  assert.equal((await worker.fetch(req(b),e)).status,400);
 assert.equal(map.size,0);
 assert.equal((await worker.fetch(req(),{})).status,503);
});
test('daily global and cost independently, invalid settings stop',async()=>{
 for(const [opts,count] of [[{GLOBAL_DAILY:'2'},2],[{DAY_BUDGET:'29',UNIT_COST:'10'},2],[{DAY_BUDGET:'0'},0],[{UNIT_COST:'NaN'},0]]){
  const {e}=env(opts);
  const calls=await Promise.all(Array.from({length:20},(_,i)=>worker.fetch(req({...body,device:body.device+i}),e)));
  assert.equal(calls.filter(r=>r.ok).length,count);
 }
});
test('member 30/day and 300/month, calendar rollovers',()=>{
 let s;
 for(let d=10;d<20;d++){
  const day='2026-12-'+d;
  for(let i=0;i<30;i++)s=reserve(s,true,day,limits);
  assert.throws(()=>reserve(s,true,day,limits));
 }
 assert.throws(()=>reserve(s,true,'2026-12-20',limits));
 assert.equal(reserve(s,true,'2027-01-01',limits).monthly,1);
});
test('unknown, non-stone and low confidence',()=>{
 for(const a of [null,{}, {stone:false,candidates:simulate().candidates},{stone:true,candidates:[{id:999,near:'close'}]},{stone:true,candidates:[{id:1,near:'uncertain'}]}])
  assert.deepEqual(clean(a).candidates,[]);
 assert.equal(clean({stone:false}).stone,false);
});
test('raw metadata rejected and 30 calls require trusted membership',async()=>{
 const {e}=env({MEMBERS:{get:async()=> 'active'},MOCK_CASE:'other'});
 const image=jpeg.encode({width:3,height:3,data:Buffer.alloc(36)}).data.toString('base64');
 assert.equal((await worker.fetch(req({...body,image}),e)).status,400);
 for(let n=0;n<=30;n++){
  const r=await worker.fetch(req(),e);
  assert.equal(r.status,n===30?429:200);
  if(r.ok)assert.deepEqual(await r.json(),{stone:false,candidates:[]});
 }
});
