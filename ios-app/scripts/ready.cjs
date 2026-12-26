// Local review only. No account lookup, build or submission.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const a=JSON.parse(read('app.json')).expo;
const id='jp.co.ryuride.tamashii';
assert.equal(a.version,JSON.parse(read('package.json')).version);
assert.equal(a.ios.bundleIdentifier,id);
assert.equal(a.android.package,id);
assert.match(a.ios.buildNumber,/^[1-9][0-9]*$/);
assert.ok(Number.isSafeInteger(a.android.versionCode)&&a.android.versionCode>0);
for(const file of [a.icon,a.android.adaptiveIcon.foregroundImage,'review/google-play-512.png'])
  assert.ok(fs.statSync(path.resolve(__dirname,'..',file)).size>100);
const doc=read('review/READY.md');
for(const text of [a.version,id,'Apple','Google','実機','待ち','submission.md'])assert.ok(doc.includes(text),text);
const rows=doc.split('\n').filter(x=>/^\|[1-6] /.test(x));
assert.deepEqual(rows.map(x=>x.split('|')[1].split(' ')[0]),['1','2','3','4','5','6']);
for (const line of rows) assert.equal(line.split('|').length,6,line);
const terms=read('src/legal.json');JSON.parse(terms);
assert.ok(/privacy/i.test(terms)&&/プライバシー/.test(terms));
console.log(id,a.version,a.ios.buildNumber,a.android.versionCode);
if(/案|draft/i.test(terms)){
  console.log('待ち 法務原稿の承認と公開先照合');
  if(process.argv.includes('--strict'))process.exitCode=1;
}
