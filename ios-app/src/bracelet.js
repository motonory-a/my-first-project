import { STONES, SOULS, soulMatch, matchMessage } from "./engine.js";
import { propose } from "./stoneEngine.js";

// 高次元SHOPの掲載記録で照合できる素材だけ。現行在庫は未確認。
export const products = Object.freeze({
  himalaya: "95352983", onyx: "95353610", amazonite: "95353230", hokuto: "86348185",
});
export const stock = Object.keys(products);
// サイトの「避けたい石」で指定する。選んだ後で順位を変更しない。
export const excluded = Object.keys(STONES).filter(id=>!stock.includes(id)).map(id=>STONES[id].name);
export function suggest(birth,gender,avoidStones=excluded) {
  return propose(birth,gender,avoidStones);
}

export function swap(d,index,id) {
  if(!stock.includes(id) || !d.ids[index]) return d;
  const ids=[...d.ids], prev=ids.indexOf(id);
  if (prev>=0) ids[prev]=ids[index];
  ids[index]=id;
  return {...d,ids};
}

// 画像を同じ配置で再現する値だけを保存。自由入力、鑑定、編集履歴は含めない。
export function recipe(d) {
  if (!Array.isArray(d?.ids) || ![2,3].includes(d.ids.length) ||
      new Set(d.ids).size!==d.ids.length || !d.ids.every(id=>stock.includes(id)) ||
      ![0,1,2].includes(d.variant) || !Number.isSafeInteger(d.seed) ||
      ![15.5,17].includes(d.wrist) || d.size!==10 || d.spacer!=="none" ||
      d.metal!=="gold" || d.w?.length!==d.ids.length ||
      !Array.isArray(d.w) || !d.w.every(v=>Number.isInteger(v)&&v>0&&v<=10)) return null;
  const {ids,w,size,spacer,metal,variant,seed,wrist}=d;
  return {ids:[...ids],w:[...w],size,spacer,metal,variant,seed,wrist,log:[]};
}
export function saved(list) {
  return Array.isArray(list) ? list.map(recipe).filter(Boolean).slice(0,3) : [];
}
export function addDesign(list,d) {
  return saved([...saved(list),d]);
}

export function matchCard(i,j) {
  const a=SOULS[i], b=SOULS[j], score=soulMatch(a,b);
  return {first:a.name,second:b.name,score,message:matchMessage(score)};
}
