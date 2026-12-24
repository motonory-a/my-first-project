import {File,Paths} from 'expo-file-system';
// Delete only app-cache copies, never a user's library asset.
export function discard(uri){
 const cache=Paths.cache.uri.replace(/\/$/,'')+'/';
 if(!uri?.startsWith(cache))return;
 const file=new File(uri);
 if(file.uri.startsWith(cache)&&file.exists)file.delete();
}
