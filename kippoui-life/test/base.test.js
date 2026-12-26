const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {expo: config} = require('../app.json');
test('両OS・日本語名・端末バックアップ無効', () => {
  assert.deepEqual(config.platforms.sort(), ['android','ios']);
  assert.equal(config.name,'開運！吉方位ライフ');
  assert.equal(config.android.package,config.ios.bundleIdentifier);
  assert.equal(config.android.allowBackup,false);
  assert.match(require('../package.json').dependencies.expo,/^~58\./);
});
test('位置は利用中のみ、録音・写真・移動履歴なし', () => {
  assert.deepEqual(config.android.permissions.slice().sort(),['android.permission.ACCESS_COARSE_LOCATION','android.permission.ACCESS_FINE_LOCATION']);
  for (const name of ['ACCESS_BACKGROUND_LOCATION','RECORD_AUDIO','READ_MEDIA_IMAGES','ACTIVITY_RECOGNITION','CAMERA','FOREGROUND_SERVICE_LOCATION'])
    assert(config.android.blockedPermissions.includes('android.permission.'+name));
  assert(config.ios.infoPlist.NSLocationWhenInUseUsageDescription);
  assert(!Object.keys(config.ios.infoPlist).some(k=>/Always|Motion|Camera|Microphone|Photo|Background/.test(k)));
});
test('利用者向けに断定語を表示しない',()=>{
  const files=['App.js',...fs.readdirSync('src').filter(n=>n.endsWith('.js')).map(n=>'src/'+n)];
  for(const f of files)assert.doesNotMatch(fs.readFileSync(f,'utf8'),/必ず|絶対|運が開ける|凶/);
});
