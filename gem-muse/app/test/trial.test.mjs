import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createTrial} from '../src/trial.mjs';
import {simulate,clean} from '../src/domain.mjs';
const request=()=>({consent:true,image:'private-photo',operation:crypto.randomUUID()});
function storage(){
 return {value:null,async getItem(){return this.value},async setItem(k,value){assert.equal(k,'gem-demo-count-v1');this.value=value}};
}
test('actual trial persists across restart, keeps v1 usage and serializes calls',async()=>{
 const db=storage();
 db.value=JSON.stringify({day:new Date().toISOString().slice(0,10),daily:1,monthly:1});
 const trial=createTrial(db);
 const a=request();
 await Promise.all(Array.from({length:20},()=>trial(a)));
 assert.equal(JSON.parse(db.value).daily,2);
 const restarted=createTrial(db);
 await restarted(a);
 const outcomes=await Promise.allSettled([restarted(request()),restarted(request())]);
 assert.equal(outcomes.filter(r=>r.status==='fulfilled').length,1);
 await assert.rejects(createTrial(db)(request()),/limit/);
 assert.equal(JSON.parse(db.value).daily,3);
 assert(!db.value.includes(a.image));
});
test('trial fails closed and retries use a single reservation even if the write succeeded',async()=>{
 const db=storage(),trial=createTrial(db),a=request();
 await assert.rejects(trial({...a,consent:false}),/consent/);
 await assert.rejects(trial({...a,operation:''}),/operation/);
 const put=db.setItem;
 db.setItem=async()=>{throw Error('disk')};
 await assert.rejects(trial(a),/disk/);assert.equal(db.value,null);
 db.setItem=async(...args)=>{await put.apply(db,args);throw Error('lost')};
 await assert.rejects(trial(a),/lost/);
 assert.deepEqual((await trial(a)).candidates,[]);
 assert.equal(JSON.parse(db.value).daily,1);
 db.value='null';await assert.rejects(trial(request()),/storage/);
});
test('trial replay across midnight does not use a new allowance',async()=>{
 const db=storage(),a=request();
 await createTrial(db,()=>new Date('2026-12-31T23:59Z'))(a);
 const trial=createTrial(db,()=>new Date('2027-01-01T00:01Z'));
 await trial(request());await trial(a);
 assert.equal(JSON.parse(db.value).daily,1);
});
test('photos do not turn into arbitrary samples',()=>{
 const sample=simulate('demo');
 assert.equal(sample.candidates.length,3);
 for(const v of [simulate(),simulate('other'),simulate('low'),{...sample,confidence:'low'},{...sample,candidates:sample.candidates.slice(1)}])
  assert.deepEqual(clean(v).candidates,[]);
});
