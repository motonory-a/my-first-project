import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {strip} from '../app/src/jpeg.mjs';
import {submit} from '../app/src/domain.mjs';
import jpeg from 'jpeg-js';
const {Miniflare,convertV4MiniflareOptions}=createRequire(import.meta.url)('miniflare');
const image=Buffer.from(strip(jpeg.encode({width:3,height:3,data:Buffer.alloc(36)}).data)).toString('base64');
for(const mode of ['daily','money','user','anonymous','retry']){
 const mf=new Miniflare(convertV4MiniflareOptions({
  modulesRoot:resolve('..'),
  modules:['worker.mjs','../app/src/domain.mjs','../app/src/jpeg.mjs','../app/src/catalog.mjs']
    .map(file=>({type:'ESModule',path:resolve(file),contents:readFileSync(file,'utf8')})),
  compatibilityDate:'2026-06-01',
  durableObjects:{LEDGER:{className:'Ledger',useSQLite:true}},
  serviceBindings:mode==='anonymous'?{}:{IDENTITY:async r=>Response.json({subject:r.headers.get('authorization')})},
  bindings:{GLOBAL_DAILY:mode==='daily'?'3':mode==='retry'?'1':'100',UNIT_COST:'2000',DAY_BUDGET:mode==='money'?'6999':'1000000'},
  outboundService:async()=>{throw Error('external request')}
 }));
 try{
  const count={},operation=crypto.randomUUID();
  await Promise.all(Array.from({length:20},(_,i)=>submit(true,image,async payload=>{
   const r=await mf.dispatchFetch('http://localhost/read',{method:'POST',headers:{authorization:'test-'+(['user','retry'].includes(mode)?0:i),'content-type':'application/json'},
    body:JSON.stringify({...payload,device:'mock-user-000000'+i})});
   count[r.status]=(count[r.status]||0)+1;
   const body=await r.json();
   if(r.ok)assert.equal(body.candidates.length,0);
   return body;
  },mode==='retry'?operation:crypto.randomUUID())));
  console.log(mode,count);assert.deepEqual(count,mode==='retry'?{200:20}:{200:3,429:17});
  if(mode==='retry'){
   const r=await mf.dispatchFetch('http://localhost/read',{method:'POST',headers:{authorization:'test-0','content-type':'application/json'},
    body:JSON.stringify({consent:true,image,device:'mock-user-0000000',operation:crypto.randomUUID()})});
   assert.equal(r.status,429);
  }
 }finally{await mf.dispose()}
}
