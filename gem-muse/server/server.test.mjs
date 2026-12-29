import test from 'node:test';
import assert from 'node:assert/strict';
import worker,{Ledger} from './worker.mjs';
import {simulate,clean,limits,reserve} from '../app/src/domain.mjs';
import {strip} from '../app/src/jpeg.mjs';
import jpeg from 'jpeg-js';
const img=Buffer.from(strip(jpeg.encode({width:3,height:3,data:Buffer.alloc(36)}).data)).toString('base64');
const body={consent:true,image:img,device:'abcdefgh1234567890'};
const req=(b=body,auth='mock')=>new Request('https://example.invalid/read',{method:'POST',headers:{authorization:auth,'Content-Type':'application/json'},body:JSON.stringify({operation:crypto.randomUUID(),...b})});
const identity={fetch:async r=>{
 assert.equal(r.body,null);
 return Response.json({subject:'account-'+r.headers.get('authorization')});
}};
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
  const {e}=env({...opts,IDENTITY:identity});
  const calls=await Promise.all(Array.from({length:20},(_,i)=>worker.fetch(req({...body,device:body.device+i},'mock'+i),e)));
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
 for(const a of [null,{}, {stone:false,candidates:simulate('demo').candidates},{stone:true,candidates:[{id:999,near:'close'}]},{stone:true,candidates:[{id:1,near:'uncertain'}]}])
  assert.deepEqual(clean(a).candidates,[]);
 assert.equal(clean({stone:false}).stone,false);
});
test('raw metadata rejected and 30 calls require trusted membership',async()=>{
 const {e}=env({IDENTITY:identity,MEMBERS:{get:async()=> 'active'},MOCK_CASE:'other'});
 const image=jpeg.encode({width:3,height:3,data:Buffer.alloc(36)}).data.toString('base64');
 assert.equal((await worker.fetch(req({...body,image}),e)).status,400);
 for(let n=0;n<=30;n++){
  const r=await worker.fetch(req(),e);
  assert.equal(r.status,n===30?429:200);
  if(r.ok)assert.deepEqual(await r.json(),{stone:false,candidates:[]});
 }
});
test('device rotation cannot reset free usage or make the client a member',async()=>{
 for(const IDENTITY of [undefined,identity]){
  const {e,map}=env({IDENTITY,MEMBERS:{get:async()=>IDENTITY?'expired':'active'}});
  for(let i=0;i<8;i++){
   const r=await worker.fetch(req({...body,device:body.device+i,subject:'fake'+i,member:true}),e);
   assert.equal(r.status,i<3?200:429);
  }
  assert.equal(map.get('all').count,3);
  assert.equal(map.get('all').cost,6000);
 }
});
test('lost reply, concurrent replays, and another account using the same operation',async()=>{
 const {e,map}=env({IDENTITY:identity,GLOBAL_DAILY:2,DAY_BUDGET:4000,MOCK_CASE:'demo'});
 const operation=crypto.randomUUID(),data={...body,operation};
 await worker.fetch(req(data),e); // drop the first reply
 const replies=await Promise.all(Array.from({length:20},()=>worker.fetch(req(data),e)));
 for(const r of replies){assert.equal(r.status,200);assert.deepEqual((await r.json()).candidates,[])}
 assert.equal(map.get('all').cost,2000);
 assert.equal([...map].find(([key])=>key.startsWith('u:'))[1].daily,1);
 assert.equal((await worker.fetch(req(data,'second'),e)).status,200);
 assert.equal((await worker.fetch(req(data),e)).status,200);
 assert.equal((await worker.fetch(req(),e)).status,429);
 assert.equal(map.get('all').count,2);
 for(const v of [operation,img,body.device,'account-mock'])assert(!JSON.stringify([...map]).includes(v));
});
test('no fallback on verifier failure, no receipt for malformed requests',async()=>{
 const {e,map}=env({IDENTITY:identity});
 for(const operation of [null,undefined,1,'bad'])assert.equal((await worker.fetch(req({...body,operation}),e)).status,400);
 assert.equal((await worker.fetch(req(body,''),e)).status,401);
 for(const [status,expected] of [[403,401],[500,503],[200,503]]){
  e.IDENTITY={fetch:()=>Response.json({},{status})};
  assert.equal((await worker.fetch(req(),e)).status,expected);
 }
 assert.equal(map.size,0);
});
test('501 distinct verified users stop at 500 units of work',async()=>{
 const {e,map}=env({IDENTITY:identity});
 for(let i=0;i<=500;i++)assert.equal((await worker.fetch(req(body,'mock'+i),e)).status,i<500?200:429);
 assert.equal(map.get('all').cost,1000000);
});
test('UTC month boundary keeps yesterday’s receipt, sweeps older entries',async t=>{
 t.mock.timers.enable({apis:['Date'],now:Date.parse('2026-12-31T23:59Z')});
 const {e,map}=env();
 const data={...body,operation:crypto.randomUUID()};
 assert.equal((await worker.fetch(req(data),e)).status,200);
 const prior=[...map.keys()].find(k=>k.startsWith('r:'));
 t.mock.timers.tick(120000);
 assert.equal((await worker.fetch(req(),e)).status,200);
 assert.equal((await worker.fetch(req(data),e)).status,200);
 assert.deepEqual(map.get('all'),{day:'2027-01-01',count:1,cost:2000});
 const db={
  list:({prefix,end,limit})=>new Map([...map].filter(([k])=>k.startsWith(prefix)&&k<end).slice(0,limit)),
  delete:keys=>keys.forEach(k=>map.delete(k)),setAlarm:at=>assert(at>Date.now())
 };
 const ledger=new Ledger({storage:db},{});
 await ledger.alarm();
 assert(map.has(prior));assert(![...map.keys()].some(k=>k.startsWith('u:2026-12')));
 t.mock.timers.tick(86400000);
 await ledger.alarm();
 assert(!map.has(prior));assert.equal(map.size,3);
});
