const {test}=require('node:test');
const assert=require('node:assert/strict');
const {todayJ, parseBirth, details}=require('../src/calendar');
const core=require('../src/core');
test('日本時間の日替わり',()=>{
  assert.equal(todayJ(Date.parse('2026-12-31T14:59:59Z')),core.jdn(2026,12,31));
  assert.equal(todayJ(Date.parse('2026-12-31T15:00:00Z')),core.jdn(2027,1,1));
});
test('不正日・未来日を返さない',()=>{
  for(const value of ['20230229','21000229','20000431','00000000','199912','20300101','2000xxxx'])assert.equal(parseBirth(value,core.jdn(2027,1,1)),null);
  assert.equal(parseBirth('２０００/０２/２９').H,core.profileFrom(2000,2,29,'').H);
});
test('12節入りの前日と当日',()=>{
  const profile=parseBirth('19840901');
  for (const deg of core.SETSU) {
    const J=core.termJdn(2024,deg);
    assert.notEqual(core.monthOf(J-1).idx,core.monthOf(J).idx);
    for (const j of [J-1,J,J+1])assert.deepEqual(details(profile,j).daily,core.PAL.filter(p=>core.dayOk(j,p,[profile])));
  }
});
