// サイトと同じ石選びと、既存の描画だけを取り出す。 --check は書き込みなし。
import fs from "node:fs";
import {extract} from "./site_parts.mjs";
const output=(name,content)=>{
  const path=new URL("../"+name,import.meta.url);
  if(process.argv.includes("--check")){
    if(fs.readFileSync(path,"utf8")!==content) throw Error(name+" を再生成してください");
  }else fs.writeFileSync(path,content);
};
const provided=["STONES","KAN_STONE","SOULS","fortune","soulIndexOf","COLORS"];
const {body}=extract(["makeDesigns","scoreStones","pickStones","STONE_KW","BLANK"],{provided});
output("src/stoneEngine.js",`// scripts/build_bracelet.mjs により index.html から生成
import { ${provided.join(", ")} } from "./engine.js";
// 相談内容や個人情報を別の呼び出しに持ち越さない。
export function propose(birth,gender,avoidStones){
${body}
Object.assign(S,{birth,gender,avoidStones});
return makeDesigns().designs.map(x=>x.d);
}
`);
const canvas=extract(["drawBracelet"],{canvas:true}).body;
output("assets/bracelet.json",JSON.stringify(canvas)+"\n");
