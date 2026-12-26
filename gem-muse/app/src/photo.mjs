import base64 from 'base64-js';
import {strip} from './jpeg.mjs';
export {strip};
export async function photo({uri,width,height},manipulate,discard=()=>{}){
 try{
  if(![width,height].every(n=>Number.isInteger(n)&&n>0)||/^https?:/i.test(uri))throw Error('photo');
  const resize=width>=height?{width:1092}:{height:1092};
  const result=await manipulate(uri,Math.max(width,height)>1092?[{resize}]:[],{format:'jpeg',compress:0.72,base64:true});
  try{return base64.fromByteArray(strip(base64.toByteArray(result.base64)))}
  finally{if(result.uri&&result.uri!==uri)await discard(result.uri)}
 }finally{
  // discard ignores originals outside our private cache.
  await discard(uri);
 }
}
