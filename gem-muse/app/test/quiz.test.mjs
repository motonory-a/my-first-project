import test from 'node:test';
import assert from 'node:assert/strict';
import {clues,deal} from '../src/quiz.mjs';
import catalog from '../src/catalog.mjs';
test('all six clues have three existing stones in both languages',()=>{
 for(const [a,b,c,ja,en] of clues){
  assert(ja&&en);
  for(const id of [a,b,c]) assert(catalog.some(x=>x.id===id&&x.en&&x.stone));
 }
});
test('100 rounds without duplicate questions or missing answers',()=>{
 for(let i=0;i<100;i++){
  const set=deal();
  assert.equal(new Set(set.map(x=>x.id)).size,3);
  for(const x of set){
   assert.equal(new Set(x.choices).size,3);
   assert(x.choices.includes(x.id));
  }
 }
});
