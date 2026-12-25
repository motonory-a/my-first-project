import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import jpeg from 'jpeg-js';
import {catalog,clean,simulate,submit,limits,reserve} from '../src/domain.mjs';
import {strip,photo} from '../src/photo.mjs';
test('50 unique, placeholders only',()=>{
 assert.equal(catalog.length,50);
 assert.equal(new Set(catalog.map(x=>x.id)).size,50);
 assert(catalog.every(x=>x.name&&x.stone&&x.en));
});
test('no consent or revoked: zero calls',async()=>{
 let calls=0;
 for(const value of [false,null,undefined,1,'true'])await assert.rejects(submit(value,'photo',()=>calls++,crypto.randomUUID()));
 assert.equal(calls,0);
 await submit(true,'photo',()=>{calls++;return simulate()},crypto.randomUUID());
 assert.equal(calls,1);
});
test('no arbitrary text, certainty, value, effects or percentages',()=>{
 const text=readFileSync('src/strings.mjs','utf8')+readFileSync('App.js','utf8');
 assert.match(text,/見た目からの候補です。鑑定ではありません/);
 assert.match(text,/Anthropic/);
 assert.doesNotMatch(text,/[%％￥$€]|本物|偽物|値段|効能|効果|必ず|当たる|genuine|fake|price|worth|healing/i);
 const a=simulate('demo');assert.equal(a.candidates.length,3);
 const unsafe={...a,text:'100% 本物',candidates:a.candidates.map(x=>({...x,note:'bad'}))};
 assert.deepEqual(clean(unsafe),a);
});
test('remove EXIF GPS, XMP, comment, ICC, trailer; valid pixels',()=>{
 const img=jpeg.encode({width:12,height:8,data:Buffer.alloc(12*8*4,191)}).data;
 const chunks=[225,225,254,226].map((t,i)=>{
  const data=Buffer.from(['Exif\0\0GPSLatitude','XMP:GPS','comment','ICC_PROFILE'][i]);
  return Buffer.concat([Buffer.from([255,t,0,data.length+2]),data]);
 });
 const src=Buffer.concat([img.subarray(0,2),...chunks,img.subarray(2),Buffer.from('secret')]);
 const out=Buffer.from(strip(src));
 assert.deepEqual(jpeg.decode(out).data,jpeg.decode(img).data);
 for(const c of chunks)assert.equal(out.indexOf(c),-1);
 assert.equal(out.includes('secret'),false);
 assert.throws(()=>strip(img.subarray(0,-2)));
 assert.throws(()=>strip(jpeg.encode({width:1093,height:1,data:Buffer.alloc(1093*4)}).data));
});
test('long edge limit both directions, no enlargement, discard uri',async()=>{
 for(const [width,height,key] of [[3000,2000,'width'],[900,1400,'height'],[88,90,null]]){
  const img=jpeg.encode({width:12,height:8,data:Buffer.alloc(384)}).data;
  const r=await photo({uri:'private',width,height,exif:{GPS:1}},async(uri,actions,options)=>{
   assert.deepEqual(actions,key?[{resize:{[key]:1092}}]:[]);
   assert.equal(options.format,'jpeg');return {uri:'cache',base64:img.toString('base64')};
  });
  assert.equal(typeof r,'string');assert(!r.includes('private'));
 }
});
test('free daily quota',()=>{
 let state;
 for(let i=0;i<3;i++)state=reserve(state,false,'2026-12-25',limits);
 assert.throws(()=>reserve(state,false,'2026-12-25',limits));
 assert.equal(reserve(state,false,'2026-12-26',limits).daily,1);
});
test('temporary picker and resized copies released on error',async()=>{
 const calls=[];
 await assert.rejects(photo({uri:'blob:picker',width:3,height:3},async()=>({base64:'!!!!',uri:'blob:out'}),x=>calls.push(x)));
 assert.deepEqual(calls,['blob:out','blob:picker']);
});
test('device storage faults cannot refresh allowances',()=>{
 for(const count of [{},{day:'2026-12-25',daily:-1,monthly:0},{day:'not a date',daily:1,monthly:1}])
  assert.throws(()=>reserve(count,false,'2026-12-25'));
});
