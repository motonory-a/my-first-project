// Use the original, unmodified HTML script as the oracle, never the app copy.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {load,extract}=require('./source.cjs');
const {parseBirth,details}=require('../src/calendar');
const file=process.argv[2];
let web;
if(file){
  const script=load(file).split('<script>').map(s=>s.split('</script>')[0]).find(s=>s.startsWith('// ===== 九星気学'));
  web=vm.runInNewContext(script+'\n;({jdn,monthOf,profileFrom,yearBoard,monthBoard,dayBoard,dayOk,monthGrade,goodDays,PAL})',{},{timeout:2000});
  assert.equal(fs.readFileSync('src/core.js','utf8'),extract(file));
}
const c=require('../src/core'),hash=createHash('sha256');
const pad=x=>String(x).padStart(2,'0');
for(let i=0;i<1000;i++){
  const {y,m,d}=c.fromJdn(c.jdn(1920,1,1)+((i*7919)%36524));
  const profile=parseBirth(''+y+pad(m)+pad(d),c.jdn(2025,1,1));
  const people=web&&[{...web.profileFrom(y,m,d,''),tag:''}];
  for(let k=1;k<=12;k++){
    const j=c.jdn(2024,k,k===2&&i%4===0?29:k===12&&i%5===0?31:1+(i%27));
    const p=c.PAL[(i+k)%8],r=details(profile,j);
    const data=JSON.stringify([profile,r.year,r.month,r.day,r.daily,r.all,r.goodDays(p)]);
    if(web){
      const mo=web.monthOf(j),daily=web.PAL.filter(x=>web.dayOk(j,x,people));
      const expected=[people[0],web.yearBoard(mo.ky,people),web.monthBoard(mo,people),web.dayBoard(j,people),daily,
        daily.filter(x=>web.monthGrade(mo,x,people).ok),web.goodDays(mo,p,people,mo.start,31)];
      assert.equal(data,JSON.stringify(expected),'sample '+i+' month '+k);
    }
    hash.update(data);
  }
}
console.log(hash.digest('hex'));
