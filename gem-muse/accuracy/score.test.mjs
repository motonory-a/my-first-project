import jpeg from 'jpeg-js';
import catalog from '../app/src/catalog.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {score,readCases} from './score.mjs';
import {mkdtempSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const p=mkdtempSync(join(tmpdir(),'stones-'));
const rows=Array.from({length:100},(_,i)=>({file:i+'.jpg',id:catalog[Math.floor(i/2)].id,top:i<80?[78,76,catalog[Math.floor(i/2)].id]:[]}));
test('80 / 100 includes third, unknown in denominator',()=>{
 const s=score(rows);
 assert.equal(s.percent,80);assert.equal(s.stones.length,50);
 assert.equal(s.stones[39].hits,2);assert.equal(s.stones[40].hits,0);
});
test('table with quoted file, real file required',()=>{
 const csv='\ufefffile,id,first,second,third\r\n"a,b.jpg",2,1,2,\r\n';
 assert.throws(()=>readCases(p,csv));
 writeFileSync(join(p,'a,b.jpg'),jpeg.encode({width:3,height:3,data:Buffer.alloc(36)}).data);
 assert.equal(score(readCases(p,csv)).hits,1);
 for(const bad of [csv+csv,csv.replace('a,b','../x'),csv.replace('2,1,2','2,1,1'),csv.replace('2,1,2','2,999,2')])
  assert.throws(()=>readCases(p,bad));
});
test('live denied even with a flag in this prototype',()=>{
 for(const args of [['--live'],['--live','--yes-spend']]){
  const r=spawnSync(process.execPath,['score.mjs',...args],{encoding:'utf8'});
  assert.notEqual(r.status,0);assert.match(r.stderr,/disabled/);
 }
});
test('reject JPEG signature alone and damaged image',()=>{
 writeFileSync(join(p,'broken.jpg'),Buffer.from([255,216,255,224,255,217]));
 assert.throws(()=>readCases(p,'file,id,first,second,third\nbroken.jpg,2,1,2,'));
});
test('CLI 100 JPEGs, two per stone, no file names in output',()=>{
 const image=jpeg.encode({width:3,height:3,data:Buffer.alloc(36)}).data;
 const lines=['file,id,first,second,third'];
 for(const {file,id,top} of rows){
  writeFileSync(join(p,file),image);
  lines.push([file,id,top[0],top[1],top[2]].join(','));
 }
 writeFileSync(join(p,'cases.csv'),lines.join('\n'));
 const run=spawnSync(process.execPath,['score.mjs',p],{encoding:'utf8'});
 assert.equal(run.status,0,run.stderr);
 assert(!run.stdout.includes('.jpg'));
 const result=JSON.parse(run.stdout);
 assert.equal(result.count,100);
 assert.equal(result.percent,80);
 assert.equal(result.stones.length,50);
 assert(result.stones.every(x=>x.count===2));
});
