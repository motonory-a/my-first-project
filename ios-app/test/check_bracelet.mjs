import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {SOULS, STONES, KAN_STONE} from "../src/engine.js";
const read = path => readFileSync(new URL("../"+path,import.meta.url),"utf8");

test("サイトの石・提案3案と一致（制限なし、見本4種、各600日）",async()=>{
  const {suggest, excluded, stock} = await import("../src/bracelet.js");
  const {site} = await import("./site_fixture.mjs");
  assert.equal(JSON.stringify(STONES),JSON.stringify(site.STONES));
  assert.equal(JSON.stringify(KAN_STONE),JSON.stringify(site.KAN_STONE));
  for(let i=0;i<600;i++){
    const birth=new Date(Date.UTC(1900,0,1+i*76)).toISOString().slice(0,10);
    const gender=["f","m","x"][i%3];
    for (const avoidStones of [[],excluded]){
      const result=suggest(birth,gender,avoidStones);
      assert.equal(JSON.stringify(result),JSON.stringify(site.propose(birth,gender,avoidStones)),birth);
      if(avoidStones.length) for(const d of result) assert.ok(d.ids.every(id=>stock.includes(id)));
    }
  }
});
test("石の交換、3件上限、壊れたデータの排除・個人情報を保存しない",async()=>{
  const {suggest, swap, stock, saved, addDesign} = await import("../src/bracelet.js");
  const [a,b,c]=suggest("1988-03-02","x");
  const replacement=stock.find(id=>!a.ids.includes(id));
  const d=swap(a,0,replacement);
  assert.equal(d.ids[0],replacement);
  assert.notEqual(a.ids[0],replacement);
  assert.equal(swap(d,1,replacement).ids[0],d.ids[1]);
  assert.equal(swap(d,1,"unknown"),d);
  assert.deepEqual(addDesign([a,b,c],d),[a,b,c]);
  const list=JSON.parse(JSON.stringify([{...d,birth:"private"},null,{...b,ids:["<bad>"]},a,b,c]));
  assert.deepEqual(saved(list),[d,a,b]);
  assert.deepEqual(saved({}),[]);
});
test("相性画像は系統名と相性だけ。呼び名と誕生日を渡さない",async()=>{
  const {matchCard}=await import("../src/bracelet.js");
  for(let i=0;i<94;i++){
    const data=matchCard(i,93-i);
    assert.deepEqual(Object.keys(data),["first","second","score","message"]);
    assert.equal(data.first,SOULS[i].name);
    assert.equal(data.second,SOULS[93-i].name);
    assert.doesNotMatch(JSON.stringify(data),/\d{4}-\d{2}-\d{2}/);
  }
  const code=read("App.js").split("function ShareCard(")[1].split("\n}")[0];
  assert.doesNotMatch(code,/birth|friends|st\.|f\.name/);
});
test("再生成忘れなし、外部通信のない描画、店ボタンは末尾だけ",async()=>{
  execFileSync(process.execPath,["scripts/build_bracelet.mjs","--check"],{cwd:new URL("../",import.meta.url)});
  assert.doesNotMatch(read("assets/bracelet.json"),/\b(fetch|XMLHttpRequest|localStorage|navigator|document)\b/);
  const screen=read("App.js").split("function Stone(")[1].split("\n}")[0];
  const {stock}=await import("../src/bracelet.js");
  assert.deepEqual(stock,["himalaya","onyx","amazonite","hokuto"]);
  for(const id of stock) assert.ok(screen.includes(STONES[id].name));
  assert.match(screen,/お店の在庫や注文とは連動しません/);
  assert.doesNotMatch(read("src/bracelet.js"),/\d{8}|products/);
  assert.doesNotMatch(screen,/販売中|在庫あり|注文できます/);
  assert.equal(screen.match(/open\(/g)?.length,1);
  assert.match(screen,/open\(SHOP_URL\)[\s\S]*<\/Btn>\s*<\/Card>\s*<\/ScrollView>/);
});

test("全消去の前に保存した石と定期購入の扱いを説明する",()=>{
  assert.match(read("App.js"),/confirmRemoval\("入力を全部消しますか？", "[^"]*保存した石の組み合わせも消えます。[^"]*定期購入は解約されません。", onReset\)/);
});
