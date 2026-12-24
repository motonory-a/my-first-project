import {reserve,simulate,limits} from '../app/src/domain.mjs';
import {strip} from '../app/src/jpeg.mjs';

const json=(obj,status=200)=>Response.json(obj,{status,headers:{'cache-control':'no-store'}});
function value(raw,fallback){
 const n=Number(raw??fallback);
 if(!Number.isSafeInteger(n)||n<0)throw Error('configuration');
 return n;
}
// One object for all counters. Store only this month's pseudonymous usage
// and aggregate daily reservations. Never forward a photo into this object.
export class Ledger{
 constructor(state,env){this.db=state.storage;this.env=env}
 async fetch(request){
  const {id,member}=await request.json();
  const now=new Date(),day=now.toISOString().slice(0,10),month=day.slice(0,7);
  const user='u:'+month+':'+id;
  const max=value(this.env.GLOBAL_DAILY,1000);
  const budget=value(this.env.DAY_BUDGET,1000000);
  const unit=value(this.env.UNIT_COST,2000);
  if(!unit)throw Error('configuration');
  const accepted=await this.db.transaction(async tx=>{
   const total=await tx.get('all');
   const prev=total?.day===day?total:{count:0,cost:0};
   if(prev.count>=max||prev.cost>budget-unit)return false;
   const prior=await tx.get(user);
   let next;
   try{next=reserve(prior,member===true,day,limits)}
   catch(e){if(e.message==='limit')return false;throw e}
   await tx.put(user,next);
   await tx.put('all',{day,count:prev.count+1,cost:prev.cost+unit});
   if(tx.getAlarm&&await tx.getAlarm()===null)
    await tx.setAlarm(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()+1,1));
   return true;
  });
  return json({accepted});
 }
 async alarm(){
  const cutoff='u:'+new Date().toISOString().slice(0,7)+':';
  const old=await this.db.list({prefix:'u:',end:cutoff,limit:128});
  if(old.size)await this.db.delete([...old.keys()]);
  const now=new Date();
  await this.db.setAlarm(old.size===128?Date.now()+1000:Date.UTC(now.getUTCFullYear(),now.getUTCMonth()+1,1));
 }
}
async function parse(request){
 if(!request.headers.get('content-type')?.toLowerCase().startsWith('application/json'))throw Error();
 const reader=request.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});
 let size=0,txt='';
 while(true){
  const {value,done}=await reader.read();
  if(done)break;
  if((size+=value.length)>2100000){await reader.cancel();throw Error()}
  txt+=decoder.decode(value,{stream:true});
 }
 const {consent,image,device}=JSON.parse(txt+decoder.decode());
 if(consent!==true||typeof device!=='string'||!/^[-_a-zA-Z0-9]{16,64}$/.test(device)||typeof image!=='string')throw Error();
 const binary=atob(image);
 if(binary.length>1572864||btoa(binary)!==image)throw Error();
 const bytes=Uint8Array.from(binary,c=>c.charCodeAt(0));
 if(strip(bytes).length!==bytes.length)throw Error();
 return device;
}
export default {
 async fetch(request,env){
  if(request.method!=='POST'||new URL(request.url).pathname!=='/read')return json({error:'route'},404);
  let device;
  try{device=await parse(request)}catch{return json({error:'input'},400)}
  try{
   const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(device));
   const id=Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('');
   // No purchases in the prototype. Only a trusted server binding can supply membership.
   const member=env.MEMBERS?await env.MEMBERS.get(id)==='active':false;
   const ledger=env.LEDGER.get(env.LEDGER.idFromName('global'));
   const r=await ledger.fetch(new Request('https://counter.invalid/reserve',{method:'POST',body:JSON.stringify({id,member})}));
   if(!r.ok)throw Error();
   if((await r.json()).accepted!==true)return json({error:'limit'},429);
   return json(simulate(env.MOCK_CASE));
  }catch{return json({error:'unavailable'},503)}
 }
};
