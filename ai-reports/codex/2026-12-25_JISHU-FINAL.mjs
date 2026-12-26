// TZ=Asia/Tokyo node ai-reports/codex/2026-12-25_JISHU-FINAL.mjs
import assert from "node:assert/strict";
import { boot, SETTINGS, MIN, reporter } from "../../timer369/test/app_harness.mjs";

globalThis.fetch = () => { throw Error("offline"); };
for (const os of ["android","ios"]) {
  for (const date of ["2026-12-31", "2027-02-28"]) {
    let h = await boot({os, fresh:true,granted:false,saved:{v:1,settings:SETTINGS}});
    Object.assign(h.S,{width:320,height:568,fontScale:1.5});
    h.clock.wall = Date.parse(date + "T23:45:00");
    await h.close();
    h = await boot({os});
    const start = h.clock.wall;
    assert.equal(start,Date.parse(date+"T23:45:00"));
    await h.press("開始");
    await h.state("background");
    await h.sleep(37*MIN);
    await h.state("active");
    await h.run(1000);
    await h.press("記録");
    await h.press("設定");
    await h.close();
    h=await boot({os});
    const list=h.saved().sessions;
    assert.equal(list.length,1);
    assert.equal(list[0].e,start+30*MIN);
    assert.ok(list[0].done);
    assert.equal(h.S.width,320);
    assert.equal(h.S.fontScale,1.5);
    await h.close();
    console.log("PASS",os,date);
  }
}
reporter().done();
