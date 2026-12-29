import jpeg from 'jpeg-js';
import {readFileSync,statSync,lstatSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import catalog from '../app/src/catalog.mjs';
const valid=new Set(catalog.map(s=>s.id));
export function score(rows){
 if(!rows.length || rows.length>100)throw Error('1–100 rows required');
 const byId=new Map(), seen=new Set();
 let hits=0;
 for(const {file,id,top} of rows){
  if(!valid.has(id)||!file||seen.has(file)||top.length>3||new Set(top).size!==top.length||top.some(x=>!valid.has(x)))throw Error('Check ids, file and candidate duplicates');
  seen.add(file);
  const stats=byId.get(id)??{id,name:catalog.find(c=>c.id===id).stone,count:0,hits:0};
  stats.count++;
  if(top.includes(id)){stats.hits++;hits++}
  stats.percent=100*stats.hits/stats.count;
  byId.set(id,stats);
 }
 return {count:rows.length,hits,percent:100*hits/rows.length,stones:[...byId.values()]};
}
// One record per line. Quoted filenames may contain commas and doubled quotes.
function cells(line){
 const out=[];let pos=0;
 for(;;){
  const m=/^(?:"((?:[^"]|"")*)"|([^",]*))(,|$)/.exec(line.slice(pos));
  if(!m)throw Error('CSV syntax');
  out.push((m[1]??m[2]).replaceAll('""','"').trim());
  if(!m[3])return out;
  pos+=m[0].length;
 }
}
export function readCases(dir,csv){
 const [head,...lines]=csv.replace(/^\uFEFF/,'').trimEnd().split(/\r?\n/);
 if(head!=='file,id,first,second,third'||lines.length>100)throw Error('CSV header or length');
 const rows=lines.map(line=>{
  const [file,id,...answers]=cells(line);
  if(answers.length!==3||!/^[^/\\]+\.jpe?g$/i.test(file)||answers.some((v,i)=>v&&i&&!answers[i-1]))throw Error('JPEG filename or columns');
  const path=join(dir,file);
  if(!lstatSync(path).isFile()||statSync(path).size>1572864)throw Error('Photo missing or too large');
  const data=readFileSync(path);
  if(data[0]!==255||data[1]!==216||data[2]!==255)throw Error('JPEG required');
  const image=jpeg.decode(data,{maxResolutionInMP:2,maxMemoryUsageInMB:64,tolerantDecoding:false});
  if(Math.max(image.width,image.height)>1092)throw Error("Long edge exceeds 1092");
  return {file,id:Number(id),top:answers.filter(Boolean).map(Number)};
 });
 score(rows);
 return rows;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const args=process.argv.slice(2);
 if(args.length!==1||args[0].startsWith('-'))throw Error('Live evaluation disabled. Usage: node score.mjs private');
 const result=score(readCases(args[0],readFileSync(join(args[0],'cases.csv'),'utf8')));
 console.log(JSON.stringify(result,null,2));
}
