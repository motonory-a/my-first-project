import { boot, reporter, MIN, T0, SETTINGS } from "./app_harness.mjs";
const { check, done } = reporter();
const has = (h,t) => h.text().includes(t);
// A pause is not an abandoned focus session. Exercise the actual screen with a simulated clock.
for (const os of ["ios","android"]) for (const ms of [1000,4999,5000,6000]) {
  const a=await boot({fresh:true,os,saved:{v:1,settings:SETTINGS}});
  await a.press("開始"); await a.run(ms); await a.press("一時停止");
  await a.run(13000); await a.press("再開"); await a.state("background"); await a.sleep(30*MIN-ms+1000); await a.state("active"); await a.run(500);
  const rows=a.saved().sessions;
  const sum=rows.reduce((t,x)=>t+x.e-x.s,0);
  await a.press("記録");
  check(os+" "+ms+"ms 一時停止後に完走、1回30分",sum===30*MIN && rows.filter(x=>x.done).length===1 && has(a,"30分"),Math.floor(sum/MIN)+"分");
  await a.close();
}
for (const ms of [1000,4999,5000]) for(const button of ["やり直す","とばす"]){
  const a=await boot({fresh:true,saved:{v:1,settings:SETTINGS}});
  await a.press("開始"); await a.run(ms); await a.press("一時停止"); await a.press(button);
  if(button==="やり直す")await a.do(()=>a.S.alerts.at(-1).buttons.at(-1).onPress());
  check(ms+"msで停止して"+button+"と記録なし",a.saved().sessions.length===0);
  await a.close();
}
done();
