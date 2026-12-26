// Run the hook with a local in-memory store double. No SDK import, setup or connection.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const src = fs.readFileSync(new URL('../src/purchases.js',import.meta.url),'utf8');
const hook = src.slice(src.indexOf('const entitled =')).replace('export function','function')
  .replace(/const can = .*?;/,'const can = true;').replace(/P\.configure\(.*\);/,'');
const active = {entitlements:{active:{pro:{isActive:true}}}};
const free = {entitlements:{active:{}}};
for (const os of ['ios','android']) {
  for (const scenario of ['noInfo','inactive','expired','missingCatalog','double','unknown','cancel','noPrice','slowLookup']) {
    let i=0, first=true, orders=0, checks=0;
    const state=[];
    let finishLookup;
    const sdk = {
      async getOfferings(){
        if (scenario==='missingCatalog') throw Error();
        return {current:{availablePackages:[{product:{identifier:'item',priceString:scenario==='noPrice'?'  ':'STORE'}}]}};
      },
      async getCustomerInfo(){
        checks++;
        if(scenario==="slowLookup") return new Promise(resolve=>{finishLookup=resolve});
        if (scenario==='unknown') return null;
        return scenario==='missingCatalog'?active:free;
      },
      async purchasePackage(){
        orders++;
        if (scenario==='cancel') throw {userCancelled:true};
        if (scenario==='noInfo') return {};
        if (scenario==='expired') return {customerInfo:{entitlements:{active:{pro:{isActive:false}}}}};
        return {customerInfo:scenario==='double'?active:free};
      },
      async restorePurchases(){return active;}
    };
    const render=vm.runInNewContext(hook+';usePurchases',{
      Platform:{OS:os}, load:()=>sdk, ENTITLEMENT:'pro', PRODUCT:{id:'item'},
      useState(initial){const n=i++;return [state[n]??=initial,v=>{state[n]=v}];},
      useEffect(fn){if(first){first=false;fn();}}, useCallback:fn=>fn
    });
    const draw=()=>{i=0;return render()};
    draw();await new Promise(resolve=>setImmediate(resolve));
    const start=draw();
    if(scenario==="slowLookup"){
      assert.ok(start.can && !start.ready);
      await start.restore();
      assert.ok(draw().own.pro);
      finishLookup(free);
      await new Promise(resolve=>setImmediate(resolve));
      assert.ok(draw().own.pro && draw().msg==="proRestored","late lookup overwrote restore");
      assert.equal(orders,0);
      console.log("OK  "+os+" "+scenario);
      continue;
    }
    await Promise.all([start.buy(),start.buy()]);
    const end=draw();
    assert.equal(checks,1);
    assert.equal(end.can,true); // 復元入口はカタログ取得と独立
    assert.equal(end.price('ja'),['missingCatalog','noPrice'].includes(scenario)?'':'STORE');
    if (scenario==='noPrice'||scenario==='missingCatalog') assert.equal(end.ready,false);
    assert.equal(orders,['missingCatalog','unknown','noPrice'].includes(scenario)?0:1);
    assert.equal(end.own.pro,['double','missingCatalog'].includes(scenario));
    assert.equal(end.msg==='proThanks',scenario==='double');
    if (['noInfo','inactive','expired','unknown'].includes(scenario)){
      assert.equal(end.ready,false);
      assert.equal(end.msg,'proPending');
      await end.buy();assert.ok(orders<=1);
    }
    if (scenario==='cancel') assert.ok(end.ready&&!end.msg);
    await end.restore();assert.ok(draw().own.pro&&draw().msg==='proRestored');
    console.log('OK  '+os+' '+scenario);
  }
}
