import {reserve,simulate,validOperation} from './domain.mjs';

const quota='gem-demo-count-v1';
// One writer for the app. Keep yesterday's receipts for retries across UTC midnight.
// The offline prototype never grants server rights or contacts a recognition service.
export function createTrial(storage,clock=()=>new Date()){
 let queue=Promise.resolve();
 async function attempt({consent,image,operation}){
  if(!image||consent!==true)throw Error('consent');
  if(!validOperation(operation))throw Error('operation');
  const now=clock(),day=now.toISOString().slice(0,10);
  const yesterday=new Date(+now-86400000).toISOString().slice(0,10);
  const raw=await storage.getItem(quota);
  const previous=raw===null?null:JSON.parse(raw);
  if(raw!==null&&!previous)throw Error('storage');
  const today=previous?.day===day?previous.ids??[]:[];
  const prior=previous?.day===yesterday?previous.ids:previous?.day===day?previous.prior:null;
  for(const ids of [today,prior??[]]){
   if(!Array.isArray(ids)||!ids.every(validOperation))throw Error('storage');
   if(ids.includes(operation))return simulate();
  }
  const next=reserve(previous,false,day);
  next.ids=[...today,operation];
  if(prior?.length)next.prior=prior;
  await storage.setItem(quota,JSON.stringify(next));
  return simulate();
 }
 return payload=>{
  const result=queue.then(()=>attempt(payload));
  queue=result.catch(()=>{});
  return result;
 };
}
