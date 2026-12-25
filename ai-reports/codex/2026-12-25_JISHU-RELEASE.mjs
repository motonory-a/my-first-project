import {boot,MIN,SETTINGS,reporter} from '../../timer369/test/app_harness.mjs';
import assert from 'node:assert/strict';
for(const os of ['ios','android']){
 for(const delta of [0,399,400,401]){
  const h=await boot({os,fresh:true,saved:{v:1,settings:SETTINGS}});
  await h.press("開始");await h.run(delta);await h.press("一時停止");
  const ok=delta<400;
  assert.equal(h.saved().timer.status,ok?'running':'paused');
  assert.equal(h.N.queue.size,ok?2:0);
  console.log('PASS',os,delta);await h.close()
 }
 for(const enabled of [false,true])for(const delay of [2600,43000]){
  const h=await boot({os,fresh:true,saved:{v:1,settings:{...SETTINGS,notif:enabled}}});
  h.N.delay=delay;h.N.exact=false;
  await h.press("開始");await h.run(620);await h.state('background');
  await h.sleep(30*MIN);await h.fireLate();await h.sleep(6*MIN+delay+3000);await h.state('active');await h.run(1500);
  assert.equal(h.N.rang.length,enabled?2:0);
  assert.equal(h.saved().sessions.filter(x=>x.done).length,1);
  assert.equal(h.N.queue.size,0);
  console.log('PASS',os,enabled,delay);await h.close()
 }
}
reporter().done();
