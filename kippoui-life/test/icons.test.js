// 代表が選んだアイコンA(方位じしん)が、決めた用途にそのまま入っているかを確かめる。
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {createHash}=require('node:crypto');
const {join}=require('node:path');
const read=f=>readFileSync(join(__dirname,'..',f));
const app=require('../app.json').expo;
const want=require('../scripts/icons.json');
const size=b=>[b.readUInt32BE(16),b.readUInt32BE(20),b[25]];

test('正式アイコンAが各用途に入っている',()=>{
  const ad=app.android.adaptiveIcon;
  const splash=app.plugins.find(p=>Array.isArray(p)&&p[0]==='expo-splash-screen')[1];
  const roles=[['icon',app.icon,1024,2],['icon',app.ios.icon,1024,2],['foreground',ad.foregroundImage,1024,6],
    ['background',ad.backgroundImage,1024,2],['mono',ad.monochromeImage,1024,6],['launch',splash.image,1024,6],
    ['web',app.web.favicon,196,2],['play','./review/google-play-512.png',512,2],
    // お知らせ機能はまだ無いので app.json には指定しない。印だけ用意する。
    ['notification','./assets/notification.png',96,6]];
  for(const [role,file,px,type] of roles){
    const bytes=read(file);
    assert.deepEqual(size(bytes),[px,px,type],role);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),want[role],role);
  }
});
