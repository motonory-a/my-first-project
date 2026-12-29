import { boot, T0, MIN, SETTINGS, reporter } from "./app_harness.mjs";
import { IDS, syncNotifications } from "../src/notify_core.js";
const { check, done } = reporter();
const start = (os = "android") => boot({ fresh:true, os, saved:{ v:1, settings:SETTINGS } });
for (const action of ["一時停止", "とばす"]) {
  const h = await start();
  const original = h.all("開始")[0].props.onPress;
  await h.press("開始");
  await h.run(140);
  const writes = h.S.writes.length;
  await h.do(original);
  check("開始を再送しても書き直さない " + action, h.S.writes.length === writes);
  await h.press(action);
  check("2タップ目を無視 " + action, h.saved().timer.status === "running" && h.saved().timer.phase === "focus" && h.N.queue.size === 2);
  await h.run(500);
  if (h.all(action).length) await h.press(action);
  check("保護後は操作可能 " + action, action === "一時停止" ? h.saved().timer.status === "paused" : h.saved().timer.phase === "break");
  await h.close();
}
{
  const h = await start();
  h.N.exact = false;
  await h.press("開始");
  const at = h.saved().timer.endsAt;
  check("未許可でも開始し、勝手に設定を開かない", at === T0+30*MIN && h.N.queue.size===2 && !h.N.log.includes("exact"));
  check("正確な時刻の設定を選べる", h.all("アラームの設定を開く").length===1);
  if (h.all("アラームの設定を開く").length) {
    h.N.exactAnswer=false;
    await h.press("アラームの設定を開く");
    check("拒否後も通常予約", h.N.queue.size===2 && h.all("アラームの設定を開く").length===1);
    h.N.exactAnswer=true;
    await h.press("アラームの設定を開く");
  }
  check("許可後は終了時刻を変えず両方アラーム", h.N.queue.get(IDS.focusEnd)?.at===at && [...h.N.queue.values()].every(q=>q.delivery==="alarmClock"));
  await h.close();
}
for (const os of ["android","ios"]) {
  const h = await start(os);
  await h.press("開始");
  check(os+" 予約方式", [...h.N.queue.values()].every(q=>q.delivery===(os==="android"?"alarmClock":undefined)));
  h.N.delay=15000;
  await h.state("background");
  await h.sleep(30*MIN);
  await h.fireLate();
  await h.sleep(16000);
  await h.sleep(6*MIN-16000);
  await h.fireLate();
  await h.sleep(16000);
  check(os+" 消灯中に遅れて届く2件を取り消さない", h.N.rang.map(x=>x.id).join() === [IDS.focusEnd,IDS.breakEnd].join());
  await h.state("active");await h.run(4000);
  check(os+" 復帰後も2件のみ",h.N.rang.length===2 && h.saved().sessions.filter(x=>x.done).length===1);
  await h.close();
}
{
  const attempts = [];
  const api = {
    async cancelScheduledNotificationAsync() {},
    async scheduleNotificationAsync({identifier,trigger}) {
      attempts.push([identifier,trigger.delivery,trigger.date.getTime()]);
      if (trigger.delivery) throw Error("permission revoked");
    },
  };
  const at = T0 + MIN, id = IDS.focusEnd;
  const result = await syncNotifications(api,[{id,at}],{enabled:true,granted:true,exact:true,channelId:"timer"});
  check("予約時の許可取消でも同じ時刻とIDで通常予約", result.length===1 && attempts.length===2 && attempts[0][1]==="alarmClock" && !attempts[1][1] && attempts.every(a=>a[0]===id && a[2]===at));
}
for (const delay of [0,15000]) {
  const h = await start();
  await h.press("開始");
  h.N.delay = delay;
  await h.state("background");
  await h.sleep(30*MIN);
  await h.fireLate();
  await h.sleep(1000);
  await h.state("active");
  await h.run(20000);
  check("終了1秒後に点灯しても終了音は1回 遅延ms=" + delay, h.N.rang.length===1 && h.N.rang[0].id===IDS.focusEnd);
  await h.close();
}
done();
