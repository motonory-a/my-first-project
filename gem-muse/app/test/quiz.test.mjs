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
test('a replay offers three unseen clues and a fixed button never wins all three',()=>{
 let previous=[];
 for(let i=0;i<500;i++){
  const set=deal(previous);
  assert.equal(new Set([...previous,...set].map(q=>q.id)).size,previous.length+3);
  const positions=set.map(q=>q.choices.indexOf(q.id));
  assert(!positions.includes(-1));
  assert(new Set(positions).size>=2);
  previous=set;
 }
});
