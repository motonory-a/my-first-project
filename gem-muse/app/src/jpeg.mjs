// Keep JPEG coding segments and entropy only. Drop every APPn and COM,
// even between progressive scans. Stop at the first end-of-image marker.
export function strip(bytes){
 const bad=()=>{throw Error('jpeg')};
 if(bytes.length>1572864||bytes[0]!==255||bytes[1]!==216)bad();
 const out=new Uint8Array(bytes.length);
 out.set([255,216]);let used=2,i=2,frame=false,scan=false;
 function keep(a,b){out.set(bytes.subarray(a,b),used);used+=b-a}
 while(i<bytes.length){
  if(bytes[i++]!==255)bad();
  while(bytes[i]===255)i++;
  const marker=bytes[i++],start=i-2;
  if(marker===217){
   if(!frame||!scan)bad();
   keep(start,i);return out.slice(0,used);
  }
  const length=bytes[i]*256+bytes[i+1],end=i+length;
  if(!Number.isInteger(length)||length<2||end>bytes.length)bad();
  if(marker===254||(marker>=224&&marker<=239)){i=end;continue}
  if(![192,193,194,196,219,221,218].includes(marker))bad();
  if([192,193,194].includes(marker)){
   if(frame||length<11)bad();
   const h=bytes[i+3]*256+bytes[i+4],w=bytes[i+5]*256+bytes[i+6];
   if(!h||!w||Math.max(h,w)>1092)bad();
   frame=true;
  }
  keep(start,end);i=end;
  if(marker!==218)continue;
  if(!frame||length<8)bad();
  scan=true;
  const data=i;
  while(i<bytes.length){
   if(bytes[i]!==255){i++;continue}
   if(bytes[i+1]===0||(bytes[i+1]>=208&&bytes[i+1]<=215)){i+=2;continue}
   break;
  }
  if(i===data)bad();
  keep(data,i);
 }
 bad();
}
