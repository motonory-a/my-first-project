import assert from 'node:assert/strict';
import {pending,required} from '../scripts/readiness399.mjs';
const r={version:'1'};
for(const [i,fields] of required.entries())r[i+1]={build:'fixture',date:'2026-12-27',reviewer:'fixture',evidence:'fixture',...Object.fromEntries(fields.map(k=>[k,true]))};
const run=(errors=[],art=[],draft=false)=>pending(errors,art,draft,r,'1').map(a=>a.length>0);
assert.ok(run().every(v=>!v));
assert.deepEqual(run(['iOS','Android','EAS'],['icon'],true),[true,true,true,true,true,false]);
for(const [i,keys] of required.entries())for(const key of keys){
 r[i+1][key]=false;assert.ok(run()[i]);r[i+1][key]=true;
}
assert.deepEqual(pending([],[],false,r,'2').map(a=>!!a.length),[true,true,true,false,true,true]);
console.log('PASS',required.flat().length,'missing fields, version, config, art and draft');
