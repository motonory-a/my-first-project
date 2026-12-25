import {reserve,simulate,limits,validOperation} from '../app/src/domain.mjs';
import {strip} from '../app/src/jpeg.mjs';

const json=(obj,status=200)=>Response.json(obj,{status,headers:{'cache-control':'no-store'}});
function value(raw,fallback){
 const n=Number(raw??fallback);
 if(!Number.isSafeInteger(n)||n<0)throw Error('configuration');
 return n;
}
const utcDay=now=>now.toISOString().slice(0,10);
const yesterday=now=>utcDay(new Date(+now-86400000));
const tomorrow=now=>Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate()+1);
// One transaction for global cost, quota and receipt. No photos or client identifiers.
export class Ledger{
 constructor(state,env){this.db=state.storage;this.env=env}
 async fetch(request){
  const {id,member,receipt}=await request.json();
  const now=new Date(),day=utcDay(now),month=day.slice(0,7);
  const user='u:'+month+':'+id;
  const max=value(this.env.GLOBAL_DAILY,1000);
  const budget=value(this.env.DAY_BUDGET,1000000);
  const unit=value(this.env.UNIT_COST,2000);
  if(!unit)throw Error('configuration');
  const accepted=await this.db.transaction(async tx=>{
   const key='r:'+day+':'+receipt;
   // Check first, even after the allowance is exhausted or UTC midnight passed.
   if(await tx.get(key)||await tx.get('r:'+yesterday(now)+':'+receipt))return true;
   const total=await tx.get('all');
   const prev=total?.day===day?total:{count:0,cost:0};
   if(prev.count>=max||prev.cost>budget-unit)return false;
   const prior=await tx.get(user);
   let next;
   try{next=reserve(prior,member===true,day,limits)}
   catch(e){if(e.message==='limit')return false;throw e}
   await tx.put(key,true);
   await tx.put(user,next);
   await tx.put('all',{day,count:prev.count+1,cost:prev.cost+unit});
   if(tx.getAlarm&&await tx.getAlarm()===null)
    await tx.setAlarm(tomorrow(now));
   return true;
  });
  return json({accepted});
 }
 async alarm(){
  const now=new Date();
  const cutoffs={'u:':utcDay(now).slice(0,7),'r:':yesterday(now)};
  for(const [prefix,cutoff] of Object.entries(cutoffs)){
   const old=await this.db.list({prefix,end:prefix+cutoff+':',limit:128});
   if(old.size)await this.db.delete([...old.keys()]);
   if(old.size===128)return this.db.setAlarm(Date.now()+1000);
  }
  await this.db.setAlarm(tomorrow(now));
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
 const {consent,image,device,operation}=JSON.parse(txt+decoder.decode());
 if(!validOperation(operation)||consent!==true||typeof device!=='string'||!/^[-_a-zA-Z0-9]{16,64}$/.test(device)||typeof image!=='string')throw Error();
 const binary=atob(image);
 if(binary.length>1572864||btoa(binary)!==image)throw Error();
 const bytes=Uint8Array.from(binary,c=>c.charCodeAt(0));
 if(strip(bytes).length!==bytes.length)throw Error();
 return operation;
}
async function digest(value){
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
 return Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('');
}
async function account(request,env){
 // Without a verified subject, all devices share ONE free pool. No member lookup.
 if(!env.IDENTITY)return {id:'anonymous',member:false};
 const auth=request.headers.get('authorization');
 if(!auth)return null;
 const response=await env.IDENTITY.fetch(new Request('https://identity.invalid/me',{headers:{authorization:auth}}));
 if(response.status===401||response.status===403)return null;
 if(!response.ok)throw Error('unavailable');
 const {subject}=await response.json();
 if(typeof subject!=='string'||!subject.trim()||subject.length>256)throw Error('identity');
 const id=await digest('subject:'+subject);
 return {id,member:env.MEMBERS?await env.MEMBERS.get(id)==='active':false};
}
export default {
 async fetch(request,env){
  if(request.method!=='POST'||new URL(request.url).pathname!=='/read')return json({error:'route'},404);
  let operation;
  try{operation=await parse(request)}catch{return json({error:'input'},400)}
  try{
   const user=await account(request,env);
   if(!user)return json({error:'identity'},401);
   const receipt=await digest(user.id+':'+operation);
   const ledger=env.LEDGER.get(env.LEDGER.idFromName('global'));
   const r=await ledger.fetch(new Request('https://counter.invalid/reserve',{method:'POST',body:JSON.stringify({...user,receipt})}));
   if(!r.ok)throw Error();
   if((await r.json()).accepted!==true)return json({error:'limit'},429);
   // Samples are a separate screen, never a fallback classification for a photo.
   return json(simulate(env.MOCK_CASE==='other'?'other':'unknown'));
  }catch{return json({error:'unavailable'},503)}
 }
};
