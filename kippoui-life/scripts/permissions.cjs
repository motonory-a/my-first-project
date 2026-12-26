const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const cfg=JSON.parse(execFileSync(process.execPath,[require.resolve('expo/bin/cli'),'config','--type','introspect','--json'],{
  env:{...process.env,EXPO_OFFLINE:'1',EXPO_NO_TELEMETRY:'1'},maxBuffer:8e6
}))._internal.modResults;
const manifest=cfg.android.manifest.manifest;
const grants=manifest['uses-permission'].map(x=>x.$).filter(x=>x['tools:node']!=='remove').map(x=>x['android:name']).sort();
assert.deepEqual(grants,['ACCESS_COARSE_LOCATION','ACCESS_FINE_LOCATION','INTERNET','VIBRATE'].map(x=>'android.permission.'+x));
assert.equal(String(manifest.application[0].$['android:allowBackup']),'false');
const usages=Object.keys(cfg.ios.infoPlist).filter(k=>/UsageDescription$/.test(k));
assert.deepEqual(usages,['NSLocationWhenInUseUsageDescription']);
assert(!cfg.ios.infoPlist.UIBackgroundModes?.length);
console.log({grants,usages});
