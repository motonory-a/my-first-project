import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {strip} from '../app/src/jpeg.mjs';
import {submit} from '../app/src/domain.mjs';
import jpeg from 'jpeg-js';
const {Miniflare,convertV4MiniflareOptions}=createRequire(import.meta.url)('miniflare');
const image=Buffer.from(strip(jpeg.encode({width:3,height:3,data:Buffer.alloc(36)}).data)).toString('base64');
for(const mode of ['daily','money','user']){
 const mf=new Miniflare(convertV4MiniflareOptions({
  modulesRoot:resolve('..'),
  modules:['worker.mjs','../app/src/domain.mjs','../app/src/jpeg.mjs','../app/src/catalog.mjs']
    .map(file=>({type:'ESModule',path:resolve(file),contents:readFileSync(file,'utf8')})),
  compatibilityDate:'2026-06-01',
  durableObjects:{LEDGER:{className:'Ledger',useSQLite:true}},
  bindings:{GLOBAL_DAILY:mode==='daily'?'3':'100',UNIT_COST:'2000',DAY_BUDGET:mode==='money'?'6999':'1000000'},
  outboundService:async()=>{throw Error('external request')}
 }));
 try{
  const count={};
  await Promise.all(Array.from({length:20},(_,i)=>submit(true,image,async payload=>{
   const r=await mf.dispatchFetch('http://localhost/read',{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({...payload,device:'mock-user-000000'+(mode==='user'?0:i)})});
   count[r.status]=(count[r.status]||0)+1;
   const body=await r.json();
   if(r.ok)assert.equal(body.candidates.length,3);
   return body;
  })));
  console.log(mode,count);assert.deepEqual(count,{200:3,429:17});
 }finally{await mf.dispose()}
}
