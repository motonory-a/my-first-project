const test=require('node:test');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
// Generated only after all 12,000 rows agreed with the pinned site.
const digest='47366a8ff44a3e01417fd5fb72e4296c2180071e27fd0bca55a4c5c32022a407';
for(const TZ of ['Asia/Tokyo','UTC','America/Los_Angeles','Europe/Paris','Pacific/Auckland']){
  test(TZ+' 1,000人 × 12か月',()=>{
    const actual=execFileSync(process.execPath,['scripts/compare.cjs'],{env:{...process.env,TZ},encoding:'utf8'});
    assert.equal(actual.trim(),digest);
  });
}
