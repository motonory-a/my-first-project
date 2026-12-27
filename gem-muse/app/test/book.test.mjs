import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import catalog from '../src/catalog.mjs';
import {daily,read,filter} from '../src/book.mjs';
const facts=JSON.parse(fs.readFileSync(new URL('../src/observations.json',import.meta.url)));
test('50 bilingual, sourced observation cards, five family notes',()=>{
 assert.equal(facts.length,50);
 const aliases={'Almandine Garnet':'Garnet','Moss Agate':'Agate','Red Jasper':'Jasper','White Chalcedony':'Chalcedony','Pink Tourmaline':'Tourmaline'};
 catalog.forEach(({en},i)=>{
  const f=facts[i];assert.equal(f.group,aliases[en]||en);
  assert.ok(f.ja.length>6&&f.en.length>20);
  assert.match(new URL(f.source).hostname,/(^|\.)(gia\.edu|minerals\.net)$/);
 });
});
test('local midnight, 50-day cycle, leap day',()=>{
 const days=Array.from({length:51},(_,i)=>daily(new Date(2028,1,28+i)));
 assert.equal(new Set(days).size,50);assert.equal(days[0],days[50]);
 assert.equal(days[1],daily(new Date(2028,1,29,23,59)));
});
test('saved subset and bilingual search',()=>{
 assert.equal(filter(' ＲＵＢＹ ',[],false)[0].stone,'ルビー');
 assert.deepEqual(filter('ruby',[84],true),[]);
 assert.equal(filter('ディアナ',[84],true)[0].id,84);
 assert.equal(filter('',[],false).length,50);
});
test('corrupt or unrelated data cannot become an entry',()=>{
 for(const v of ['{}','bad','[999]','["84"]'])assert.throws(()=>read(v));
 assert.deepEqual(read('[84,84]'),[84]);assert.deepEqual(read(null),[]);
});
