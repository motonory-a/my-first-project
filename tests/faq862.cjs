const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch();
 try{
 for(const width of [320,390]){
  const p=await b.newPage({viewport:{width,height:750}});
  await p.route('**/*',r=>r.request().url()==='https://local.test/'?r.fulfill({path:'index.html'}):r.abort());
  await p.goto('https://local.test/');
  await p.waitForSelector('#faq');
  const [a,t]=await p.evaluate(()=>[
   [...document.querySelectorAll('script[type="application/ld+json"]')].map(x=>JSON.parse(x.textContent)).find(x=>x['@type']==='FAQPage').mainEntity.map(x=>[x.name,x.acceptedAnswer.text]),
   [...document.querySelectorAll('#faq details')].map(x=>[x.querySelector('summary').textContent,x.querySelector('p').textContent])
  ]);
  assert.equal(a.length,4);assert.deepEqual(t,a);
  await p.locator('#faq summary').last().click();
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.click('#start');await p.waitForSelector('#faq',{state:'hidden',timeout:2000});
  console.log(width,'OK');await p.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
