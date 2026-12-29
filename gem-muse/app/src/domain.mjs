import catalog from './catalog.mjs';
export {catalog};
const ids=new Set(catalog.map(x=>x.id));
export const limits={free:3,member:30,month:300};
export function validOperation(id){
 return typeof id==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id);
}
export function clean(raw){
 const stone=typeof raw?.stone==='boolean'?raw.stone:null;
 const candidates=[];
 if(stone===true && (!('confidence' in raw)||raw.confidence==='high') && Array.isArray(raw.candidates) && raw.candidates.length<=3){
  for(const item of raw.candidates.slice(0,3)){
   if(!ids.has(item?.id)||!['close','possible'].includes(item.near)||candidates.some(x=>x.id===item.id))
    return {stone,candidates:[]};
   candidates.push({id:item.id,near:item.near});
  }
 }
 return {stone,candidates:candidates.some(x=>x.near==='close')?candidates:[]};
}
export function simulate(mode='unknown'){
 if(mode!=='demo')return {stone:mode==='other'?false:null,candidates:[]};
 return clean({stone:true,candidates:catalog.slice(0,3).map(({id},i)=>({id,near:i?'possible':'close'}))});
}
export async function submit(consent,image,send,operation){
 if(consent!==true||typeof image!=='string'||!image)throw Error('consent');
 if(!validOperation(operation))throw Error('operation');
 return clean(await send({consent:true,image,operation}));
}
export function reserve(previous,member,day,config=limits){
 const month=day.slice(0,7);
 if(previous&&(![previous.daily,previous.monthly].every(x=>Number.isSafeInteger(x)&&x>=0)||!/^\d{4}-\d{2}-\d{2}$/.test(previous.day)||previous.day>day))throw Error('storage');
 const daily=previous?.day===day?previous.daily:0;
 const monthly=previous?.day?.slice(0,7)===month?previous.monthly:0;
 if(daily>=(member?config.member:config.free)||(member&&monthly>=config.month))throw Error('limit');
 return {day,daily:daily+1,monthly:monthly+1};
}
