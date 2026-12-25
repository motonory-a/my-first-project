import storage from '@react-native-async-storage/async-storage';
import {createTrial} from './trial.mjs';

export const trial=createTrial(storage);
export async function report(){
 const key='gem-demo-reports-v1';
 const count=Number(await storage.getItem(key));
 await storage.setItem(key,String(count+1));
}
