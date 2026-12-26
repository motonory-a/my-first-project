// Only local catalog IDs. The two distractors never share the stated property.
export const clues=[
 [84,91,2,'モース硬度10。炭素の結晶です。','A carbon crystal with a Mohs hardness of 10.'],
 [91,86,85,'赤いコランダム。7月の誕生石です。','Red corundum and a July birthstone.'],
 [86,92,84,'深い緑のベリル。5月の誕生石です。','A rich green beryl and a May birthstone.'],
 [2,6,3,'紫色の水晶。2月の誕生石です。','Purple quartz and a February birthstone.'],
 [85,91,87,'海の水にちなんだ名前の青いベリルです。','A blue beryl named for seawater.'],
 [9,69,92,'一つの結晶にアメジストとシトリンの色があります。','One crystal with both amethyst and citrine colors.']
];
function shuffle(input){
 const a=input.slice();
 for(let i=a.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [a[i],a[j]]=[a[j],a[i]];
 }
 return a;
}
// The six local clues cover two rounds. Keep no history beyond the last hand.
export function deal(previous=[]){
 const seen=new Set(previous.map(q=>q.id));
 const pool=clues.filter(([id])=>!seen.has(id));
 const hand=shuffle(pool).slice(0,3).map(([id,b,c,ja,en])=>({id,ja,en,choices:shuffle([id,b,c])}));
 // A fixed position should not solve the whole quiz. No retry loop.
 const pos=hand[0].choices.indexOf(hand[0].id);
 if(hand.every(q=>q.choices[pos]===q.id)){
  const {choices}=hand[Math.floor(Math.random()*hand.length)];
  const swap=(pos+1+Math.floor(Math.random()*2))%3;
  [choices[pos],choices[swap]]=[choices[swap],choices[pos]];
 }
 return hand;
}
