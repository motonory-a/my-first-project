// scripts/build_bracelet.mjs により index.html から生成
import { STONES, KAN_STONE, SOULS, fortune, soulIndexOf, COLORS } from "./engine.js";
// 相談内容や個人情報を別の呼び出しに持ち越さない。
export function propose(birth,gender,avoidStones){
const VIBES = {
  "シンプル":{crystal:1,onyx:1,lapis:.5},"高級感":{rutile:1.5,lapis:1,onyx:.5},"上品":{moon:1,himalaya:.5,jade:.5},
  "華やか":{incarose:1,garnet:1,citrine:1,apatite:1},"力強い":{tiger:1.5,onyx:1,carnelian:1},"かわいい":{rose:1.5,moon:1,amazonite:1,apatite:.5},
  "落ち着いている":{smoky:1,amethyst:1,himalaya:1},"男性的":{tiger:1,onyx:1,rutile:1,smoky:.5},"女性的":{rose:1,moon:1,aqua:.5},
  "ユニセックス":{himalaya:.5,lapis:.5,jade:.5},"仕事でも着けやすい":{himalaya:.5,onyx:1,lapis:.5,tiger:.5},"存在感がある":{rutile:1,tiger:1,lapis:.5}
};
const BRANCH = {
  work:[
    {id:"QA1",q:"特に近いものを選んでください。",opts:[
      ["収入を増やしたい",{money:3}],["仕事で成果を出したい",{work:3,focus:1}],["昇進したい",{work:2,confidence:1}],
      ["転職したい",{chance:2,decision:2}],["就職したい",{chance:2,confidence:1}],["独立したい",{decision:2,action:2,work:1}],
      ["起業したい",{action:2,chance:2,money:1}],["事業を成長させたい",{work:3,money:2}],["売上を伸ばしたい",{money:3,work:1}],
      ["新しい仕事に挑戦したい",{action:2,chance:2}],["職場の人間関係",{communication:2,protect:1}],["集中力を高めたい",{focus:3}],
      ["行動力を持ちたい",{action:3}],["決断力が欲しい",{decision:3}],["将来のお金に不安がある",{money:2,calm:1}]]},
    {id:"QA2",q:"今の状況に一番近いものは？",opts:[
      ["順調だが、さらに伸ばしたい",{work:1,chance:1}],["チャンスを探している",{chance:2}],["何をすればいいか迷っている",{decision:2,self:1}],
      ["行動したいが動けていない",{action:2}],["結果が出ず焦っている",{calm:1,continue:2}],["人間関係が障害になっている",{protect:2,communication:1}],
      ["一度気持ちを整理したい",{reset:2,self:1}]]},
    {id:"QA3",q:"今もっとも欲しいものは？",opts:[
      ["行動力",{action:3}],["決断力",{decision:3}],["集中力",{focus:3}],["自信",{confidence:3}],["冷静さ",{calm:3}],
      ["人との良い縁",{connection:3}],["新しい機会",{chance:3}],["継続する力",{continue:3}],["気持ちの切り替え",{reset:3}]]}
  ],
  love:[
    {id:"QB1",q:"現在の状況に一番近いものは？",opts:[
      ["新しい出会いが欲しい",{newlove:3}],["彼氏・彼女が欲しい",{newlove:3}],["気になる人がいる",{newlove:2,confidence:1}],
      ["片思いをしている",{love:2,confidence:1}],["交際中",{love:2,trust:1}],["結婚を考えている",{marriage:3}],
      ["結婚につながる出会いが欲しい",{marriage:2,newlove:2}],["パートナーとの関係を大切にしたい",{trust:2,kindness:2}],
      ["復縁について考えている",{love:2,communication:1}],["過去の恋愛から気持ちを切り替えたい",{reset:3,self:1}]]},
    {id:"QB2",q:"恋愛面で特に大切にしたいものは？",opts:[
      ["新しい出会い",{newlove:3}],["自分に自信を持つこと",{confidence:3}],["積極性",{action:2,newlove:1}],["相手への思いやり",{kindness:3}],
      ["コミュニケーション",{communication:3}],["穏やかな関係",{calm:2,kindness:1}],["信頼",{trust:3}],["長く続く関係",{continue:2,trust:1}],
      ["結婚を意識した関係",{marriage:3}],["過去から前へ進むこと",{reset:2,action:1}]]},
    {id:"QB3",q:"現在の気持ちは？",opts:[
      ["前向き",{action:1}],["ワクワクしている",{newlove:1}],["少し不安",{calm:2}],["自信がない",{confidence:2}],
      ["迷っている",{decision:2}],["焦っている",{calm:2}],["傷ついている",{kindness:1,reset:2}],["気持ちを切り替えたい",{reset:3}]]}
  ],
  rel:[
    {id:"QC1",q:"どの人間関係について考えていますか？",opts:[
      ["家族",{kindness:2}],["恋人・パートナー",{love:1,trust:1}],["友人",{connection:1}],["職場",{work:1,protect:1}],
      ["取引先",{work:1,trust:2}],["お客様",{trust:2,communication:1}],["新しく出会う人",{connection:2,chance:1}],["人付き合い全般",{communication:2}]]},
    {id:"QC2",q:"どういう関係を望んでいますか？",opts:[
      ["穏やかに付き合いたい",{calm:2,kindness:1}],["信頼関係を作りたい",{trust:3}],["自分の気持ちを伝えたい",{communication:3}],
      ["相手を理解したい",{kindness:2,communication:1}],["距離感を大切にしたい",{protect:2}],["新しい良い縁を作りたい",{connection:3}],
      ["人間関係に振り回されたくない",{protect:3}],["自分に自信を持って接したい",{confidence:3}]]},
    {id:"QC3",q:"今の状態は？",opts:[
      ["特に問題はないが、もっと良くしたい",{connection:1}],["少し気を遣いすぎている",{relax:2,protect:1}],["ストレスを感じている",{calm:2,relax:1}],
      ["相手との距離感に迷っている",{protect:1,decision:1}],["自分の意見を言いにくい",{communication:2,confidence:1}],["新しい人間関係を作りたい",{connection:2,chance:1}]]}
  ],
  mind:[
    {id:"QD1",q:"今もっとも近い状態は？",opts:[
      ["前向き",{action:1}],["落ち着いている",{calm:1}],["疲れている",{relax:3}],["不安を感じている",{calm:3}],["焦っている",{calm:2}],
      ["迷っている",{decision:2,self:1}],["自信がない",{confidence:3}],["やる気が出ない",{action:2}],["変化したい",{growth:2,reset:1}],
      ["新しいことに挑戦したい",{chance:2,action:1}],["自分自身を見つめたい",{self:3}]]},
    {id:"QD2",q:"これからどうなりたいですか？",opts:[
      ["穏やかに過ごしたい",{calm:3}],["自信を持ちたい",{confidence:3}],["前向きになりたい",{action:1,chance:1}],["新しい一歩を踏み出したい",{action:2,growth:1}],
      ["集中したい",{focus:3}],["決断したい",{decision:3}],["気持ちを切り替えたい",{reset:3}],["自分らしくいたい",{self:3}],["生活にメリハリをつけたい",{continue:2,daily:1}]]}
  ],
  health:[
    {id:"QE1",q:"天然石をどのような目的で身につけたいですか？",opts:[
      ["健やかな生活を意識するきっかけにしたい",{health:3}],["毎日身につけたい",{daily:3}],["リラックスタイムを大切にしたい",{relax:3}],
      ["落ち着いた気分で過ごしたい",{calm:3}],["お守り感覚で身につけたい",{protect:2,daily:1}],["天然石そのものを楽しみたい",{daily:1}],
      ["北投石に興味がある",{hokuto:3,health:1}]]},
    {id:"QE2",q:"どのような場面で身につけたいですか？",opts:[
      ["一日中",{daily:2}],["仕事中",{work:1,focus:1}],["自宅",{relax:1}],["外出時",{protect:1}],["リラックスタイム",{relax:2}],["特に決めていない",{}]],
     note:"※ 病名や症状から「効く石」を選ぶ仕組みではありません。"}
  ]
};
const LIKED_ID = {"ブルーアパタイト":"apatite","水晶":"crystal","ルチルクォーツ":"rutile","北投石":"hokuto","オニキス":"onyx","アメジスト":"amethyst","ローズクォーツ":"rose","ラピスラズリ":"lapis"};
function addTags(acc,tags,w=1){for(const t in tags) acc[t]=(acc[t]||0)+tags[t]*w}
function keywordTags(text){
  const map=[[/お金|収入|金運|資産|給料/,{money:2}],[/仕事|転職|独立|起業|事業|会社|売上/,{work:2}],[/恋|出会い|彼氏|彼女|好きな人/,{love:1,newlove:1}],
    [/結婚|夫婦|婚活/,{marriage:2}],[/人間関係|職場|家族|友人/,{communication:1,protect:1}],[/疲れ|不安|ストレス|眠れ/,{calm:2,relax:1}],
    [/自信/,{confidence:2}],[/北投石/,{hokuto:3}],[/集中/,{focus:2}],[/決め|決断|迷/,{decision:2}],[/続け|継続/,{continue:2}],[/挑戦|新しい/,{chance:1,action:1}]];
  const acc={},hits=[];
  for(const [re,t] of map){const m=text.match(re); if(m){addTags(acc,t); hits.push(m[0])}}
  return {acc,hits};
}
function soulOf(F){return SOULS[soulIndexOf(F.birth)]}
const MODES=[
  {key:"need",name:"ご要望重視",sub:"いちばん叶えたいことに寄り添う組み合わせ"},
  {key:"color",name:"好みの色重視",sub:"身につけるたびに嬉しくなる色合わせ"},
  {key:"luck",name:"開運重視",sub:"魂の系統の守護石と、今年の星の流れに合わせた組み合わせ"}
];
const COLOR_NAME=Object.fromEntries(COLORS.map(c=>[c[0],c[1]]));
function needTags(){
  const need={}, reasonOf={};
  const push=(tags,label)=>{for(const t in tags){(reasonOf[t]=reasonOf[t]||[]).push(label)}};
  if(S.theme){BRANCH[S.theme].forEach(b=>{const a=S.ans[b.id]; if(a!=null){const [lab,tags]=b.opts[a]; addTags(need,tags); push(tags,lab)}})}
  const kw=keywordTags(S.free); addTags(need,kw.acc); kw.hits.forEach(h=>push(kw.acc,"「"+h+"」"));
  return {need,reasonOf};
}
function scoreStones(mode,need,F){
  const liked=S.likeColors.filter(c=>c!=="any");
  const sc={};
  for(const id in STONES){
    const st=STONES[id];
    if(S.avoidStones && S.avoidStones.includes(st.name)) continue;
    if(st.colors.every(c=>S.avoidColors.includes(c))) continue;
    let nd=0; for(const t in st.tags) nd+=(need[t]||0)*st.tags[t];
    let ft=0; for(const t in st.tags) ft+=(F.tags[t]||0)*st.tags[t];
    const colorHit=st.colors.some(c=>liked.includes(c)), colorMain=liked.includes(st.colors[0]);
    const starHit=st.colors.some(c=>F.colors.includes(c));
    let vb=0; S.vibes.forEach(v=>{vb+=(VIBES[v]?.[id]||0)});
    const lk=S.liked.some(n=>LIKED_ID[n]===id)?1:0;
    let s;
    if(mode==="need") s=nd+(colorHit?3:0)+vb*2+lk*3+ft*.15;
    else if(mode==="color") s=nd*.3+(colorHit?14:0)+(colorMain?5:0)+vb*3+lk*2;
    else s=nd*.35+ft*1.2+(starHit?7:0)+vb+lk+(F.soul&&F.soul.stone===id?14:0);
    if(S.gender==="m"){ const MB={tiger:3,onyx:3,smoky:2,lapis:1.5,rutile:1.5,garnet:1,hokuto:1,rose:-2.5,incarose:-1.5,moon:-1.5}; s+=(MB[id]||0)*(mode==="color"?0.6:1); }
    if(st.featured&&s>0) s*=1.12;
    sc[id]=s;
  }
  return sc;
}
function pickStones(sc,twoOnly){
  const ranked=Object.keys(sc).sort((a,b)=>sc[b]-sc[a]);
  const pc=id=>STONES[id].colors[0];
  const main=ranked[0];
  const support=ranked.find(id=>id!==main&&pc(id)!==pc(main))||ranked[1];
  const picks=[main,support]; let thirdRole="3つ目の石";
  if(!twoOnly){
    const hasClear=picks.some(id=>pc(id)==="clear");
    const cand=ranked.find(id=>!picks.includes(id)&&pc(id)!==pc(main)&&pc(id)!==pc(support));
    if(!hasClear&&!S.avoidColors.includes("clear")&&!(S.avoidStones||"").includes("ヒマラヤ水晶")){picks.push("himalaya"); thirdRole="まとめ役"}
    else if(cand) picks.push(cand);
  }
  return {picks,roles:["メインストーン","サポートストーン",thirdRole]};
}
function makeDesigns(){
  const F=fortune(S.birth); F.birth=S.birth; F.soul=soulOf(F); const {need,reasonOf}=needTags();
  const twoOnly=S.budget===0;
  const used=[]; const designs=[];
  MODES.forEach((m,mi)=>{
    const sc=scoreStones(m.key,need,F);
    used.forEach(u=>{ if(sc[u]!=null) sc[u]*=.55; }); // 前の案と同じメインにならないように
    let {picks,roles}=pickStones(sc,twoOnly);
    const key=[...picks].sort().join();
    if(designs.some(x=>[...x.d.ids].sort().join()===key)){ const r=Object.keys(sc).sort((a,b)=>sc[b]-sc[a]).find(id=>!picks.includes(id)); if(r) picks[1]=r; }
    used.push(picks[0]);
    const items=picks.map((id,i)=>({id,role:roles[i],why:reasonFor(m.key,id,reasonOf,F)}));
    designs.push({mode:m,items,d:baseDesign(picks,mi)});
  });
  return {F,designs};
}
function reasonFor(mode,id,reasonOf,F){
  const st=STONES[id]; const out=[];
  const top=Object.keys(st.tags).sort((a,b)=>st.tags[b]-st.tags[a]);
  const labs=[]; top.forEach(t=>(reasonOf[t]||[]).forEach(l=>{if(!labs.includes(l)) labs.push(l)}));
  const liked=S.likeColors.filter(c=>c!=="any"); const hitC=st.colors.filter(c=>liked.includes(c));
  const starC=st.colors.filter(c=>F.colors.includes(c));
  const ftTags=Object.keys(F.tags).filter(t=>st.tags[t]);
  if(mode==="need"&&labs.length) out.push(`あなたが選んだ${labs.slice(0,3).map(l=>`<mark>${esc(l)}</mark>`).join("・")}と、この石に伝統的に語られてきた意味が重なります。`);
  if(mode==="color"&&hitC.length) out.push(`お好きな<mark>${hitC.map(c=>COLOR_NAME[c]).join("・")}</mark>の色合いを生かせる石です。`);
  if(mode==="luck"){
    if(ftTags.length) out.push(`今年の<mark>${F.yearPal.theme}</mark>、<mark>${F.pyInfo[0]}</mark>の流れに合う石です。`);
    if(starC.length) out.push(`あなたの星(${F.honName})の色を持つ石でもあります。`);
    if(F.soul&&F.soul.stone===id) out.unshift(`あなたの魂の系統・<mark>${F.soul.name}</mark>の守護石です。`);
  }
  if(!out.length){
    if(id==="himalaya"||id==="crystal") out.push("ほかの石の色を引き立てて、全体をまとめてくれる役です。");
    else if(labs.length) out.push(`${labs.slice(0,2).map(l=>`<mark>${esc(l)}</mark>`).join("・")}とも重なる意味をもつ石です。`);
    else out.push("全体の色のバランスを見て加えました。");
  }
  return out.join("");
}
function baseDesign(ids,mi){
  const vib=S.vibes;
  const size=10; // 基本は10mm玉(8mm・12mmはボタンで変更)
  let spacer="none";
  if(vib.includes("高級感")||(S.budget>=2&&S.budget<=5)) spacer="front";
  if(vib.includes("華やか")) spacer="stations";
  let base=0; if(vib.some(v=>["華やか","存在感がある","力強い"].includes(v))) base=1; else if(vib.includes("落ち着いている")) base=2;
  if(mi===1&&spacer==="none"&&vib.some(v=>["かわいい","華やか","女性的"].includes(v))) spacer="front";
  const w=ids.length===3?[6,3,2]:[7,3];
  return {ids:[...ids],w,size,spacer,metal:"gold",variant:(base+mi)%3,seed:7+mi*13,wrist:S.wrist||(S.gender==="m"?17:15.5),log:[]};
}
const BLANK=()=>({step:0,gift:false,birth:"",gender:"",lineDone:false,theme:null,ans:{},likeColors:[],avoidColors:[],vibes:[],liked:[],likedOther:"",avoidStones:"",budget:null,free:"",result:null,sel:0,wrist:null,wristUnknown:false,name:"",zip:"",addr:"",note:""});
const S=BLANK();
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const STONE_KW={crystal:"浄化・万能",rutile:"金運・仕事運",hokuto:"癒やし・健やかさ",apatite:"直感・前進",onyx:"守り・意志",amethyst:"癒やし・直感",rose:"愛・恋愛",lapis:"幸運・守護"};
Object.assign(S,{birth,gender,avoidStones});
return makeDesigns().designs.map(x=>x.d);
}
