import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {ja,en} from '../src/strings.mjs';
const b=await chromium.launch({executablePath:process.env.CHROMIUM});
try{
 for(const lang of ['ja','en']){
  const jp=lang==='ja',t=jp?ja:en;
  const p=await b.newPage({locale:jp?'ja-JP':'en-US',viewport:{width:jp?320:393,height:720}});
  p.setDefaultTimeout(5000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.hostname==='test.invalid'&&(u.pathname==='/'||/^\/_expo\/static\/js\/web\/index-[\w]+\.js$/.test(u.pathname)))
    return r.fulfill({path:'dist'+(u.pathname==='/'?'/index.html':u.pathname)});
   if(!u.pathname.includes('favicon'))errors.push(u.hostname);
   return r.abort();
  });
  await p.goto('https://test.invalid/');
  const button=name=>p.getByRole('button',{name,exact:typeof name==='string'});
  await button(jp?/今日の石/:/Stone of the day/).click();
  const input=p.getByRole('textbox');
  await input.fill('ruby');
  await button(jp?'出会った石に記録':'Save to my collection').click();
  const remove=jp?'記録から外す':'Remove from collection';
  await button(remove).waitFor();
  await p.reload();
  await button(t.guide).click();
  await button(jp?'記録した石 · 1':'Saved stones · 1').click();
  await button(remove).waitFor();
  assert.equal(await p.evaluate(()=>localStorage.getItem('gem-book-v1')),'[91]');
  await button(jp?'全記録を消す':'Clear collection').click();
  await button(jp?'取り消す':'Cancel').click();
  await button(remove).click();
  await p.getByText(jp?'該当する石がありません。':'No stones to show.').waitFor();
  await p.evaluate(()=>localStorage.setItem('gem-book-v1','broken'));
  await p.reload();
  await button(t.guide).click();
  await p.getByRole('alert').waitFor();
  await button(jp?'全記録を消す':'Clear collection').click();
  await button(jp?'削除する':'Confirm removal').click();
  await p.getByRole('alert').waitFor({state:'detached'});
  assert.equal(await p.evaluate(()=>localStorage.getItem('gem-book-v1')),null);
  assert.deepEqual(errors,[]);
  console.log('PASS',lang);await p.close();
 }
}finally{await b.close()}
