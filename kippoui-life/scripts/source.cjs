const fs=require('node:fs');
const {createHash}=require('node:crypto');
const revision='0d1b6240a73bbd2966ce96aed1ee370e737a1fec';
function load(file) {
  const html=fs.readFileSync(file,'utf8');
  if(createHash('sha256').update(html).digest('hex')!=='ef0318faeb6dcacab7e0d313564ce333d4e79eb6c2d57f1c2ad3be6b7dcd262b')
    throw Error('kippoui-hikkoshi/index.html の版を確認してください。'+revision);
  return html;
}
function extract(file) {
  const core=load(file).match(/<script>(\/\/ ===== 九星気学 計算コア =====[\s\S]*?)<\/script>/)[1];
  const names=[...core.matchAll(/^(?:const|function) (\w+)/gm)].map(m=>m[1]);
  if(!names.includes('declination')||!names.includes('goodDays'))throw Error('コア範囲不足');
  return '// Generated from motonory-a/kippoui-hikkoshi '+revision+' by scripts/source.cjs\n'+core+'module.exports={'+names.join(',')+'};\n';
}
if(require.main===module) fs.writeFileSync('src/core.js',extract(process.argv[2]));
module.exports={load,extract,revision};
