const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const file=p=>path.resolve(__dirname,'..',p);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
 try{
  assert(fs.statSync(file('privacy/index.html')).isFile());
  for(const width of [320,360,390])for(const scale of [1,1.3]){
    const page=await browser.newPage({viewport:{width,height:760},serviceWorkers:'block'});
    await page.route('**/*',r=>r.request().url()==='https://test.invalid/'?
      r.fulfill({path:file('index.html')}):r.abort());
    await page.goto('https://test.invalid/');
    const link=page.locator('.privacy-entry');
    assert.equal(await link.count(),1);
    await link.evaluate((e,s)=>e.style.fontSize=(parseFloat(getComputedStyle(e).fontSize)*s)+'px',scale);
    assert(await link.evaluate(e=>{
      const r=e.getBoundingClientRect();
      return e.getAttribute('href')==='privacy/'&&e.relList.contains('noopener')&&e.target==='_blank'&&
       r.top>=document.getElementById('start').getBoundingClientRect().bottom&&r.left>=0&&r.right<=innerWidth&&r.height>=44;
    }));
    await page.close();
  }
  console.log('Entry OK 6/6');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
