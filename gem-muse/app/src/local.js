import storage from '@react-native-async-storage/async-storage';
import {reserve,simulate} from './domain.mjs';

// No network client or live credentials in this build.
const quota='gem-demo-count-v1';
export async function trial({consent,image},mode){
 if(!image||consent!==true)throw Error('consent');
 const previous=JSON.parse(await storage.getItem(quota));
 const next=reserve(previous,false,new Date().toISOString().slice(0,10));
 await storage.setItem(quota,JSON.stringify(next));
 return simulate(mode);
}
export async function report(){
 const key='gem-demo-reports-v1';
 const count=Number(await storage.getItem(key));
 await storage.setItem(key,String(count+1));
}
