// Local Chromium only. Run with Node and Playwright. No remote visits.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const origin = 'https://test.invalid';
const prev = 'https://previous.invalid/';
async function load(browser, width, suffix = '') {
  const p = await browser.newPage({viewport:{width,height:800},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  p.setDefaultTimeout(4000);
  p.on('pageerror', e => errors.push(e.message));
  await p.route('**/*', r => {
    const url = new URL(r.request().url());
    if (url.href === prev) return r.fulfill({contentType:'text/html',body:'<p>Previous</p>'});
    if (url.origin === origin && url.pathname === '/') return r.fulfill({path:path.join(root,'index.html')});
    return r.abort();
  });
  await p.goto(prev);
  await p.goto(origin+'/'+suffix);
  return p;
}
const errors = [];
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM});
  try {
    for (const width of [320,360,393,430]) {
      const p = await load(browser,width);
      await p.tap('#start');
      await p.waitForSelector('#bd');
      await p.goBack();
      assert.equal(p.url(),origin+'/', 'Back must return to the intro');
      await p.waitForSelector('#start');
      assert.equal(await p.evaluate(()=>document.activeElement.id),'start');
      await p.goForward();
      await p.waitForSelector('#bd');
      await p.tap('#back');
      await p.waitForFunction(()=>document.querySelector('#start') && !history.state?.kanteiForm);
      await p.goBack();
      assert.equal(p.url(),prev, 'visible Back consumes the entry exactly once');
      await p.close();
      const g = await load(browser,width);
      await g.tap('#start');
      await g.tap('[data-gift="1"]');
      await g.fill('#bd input','1997');
      await g.goBack();
      await g.waitForSelector('#start');
      assert(await g.evaluate(()=>!S.gift && S.step===0 && !JSON.stringify([history.state,localStorage,sessionStorage]).includes('1997')));
      await g.goForward();
      await g.waitForSelector('#bd');
      assert.equal(await g.inputValue('#bd input'),'');
      await g.goBack();
      await g.goBack();
      assert.equal(g.url(),prev);
      await g.close();
      console.log(width,'start, native Back/Forward, screen Back, gift privacy OK');
    }
    const p = await load(browser,360);
    await p.tap('#start');
    await p.reload();
    await p.waitForSelector('#bd');
    await p.goBack();
    await p.waitForSelector('#start');
    await p.goBack();
    assert.equal(p.url(),prev);
    await p.close();
    const denied = await load(browser,360);
    await denied.evaluate(()=>{history.pushState = () => {throw new Error('blocked')};});
    await denied.tap('#start');
    await denied.tap('#back');
    await denied.waitForSelector('#start');
    await denied.goBack();
    assert.equal(denied.url(),prev);
    await denied.close();
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch(e => {console.error(e); process.exitCode = 1;});
