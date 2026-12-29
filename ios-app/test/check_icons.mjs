import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {PNG} from "pngjs";
import {checkIcons} from "../scripts/check_icons.mjs";
const read = path => readFileSync(new URL("../" + path, import.meta.url));
const app = JSON.parse(read("app.json")).expo;
const a = app.android.adaptiveIcon;
assert.deepEqual(checkIcons(app), []);
const files = [app.icon, a.foregroundImage, a.backgroundImage, a.monochromeImage,
  app.plugins.find(p => p[0] === "expo-notifications")[1].icon,
  app.splash.image, "./review/google-play-512.png"];
assert.equal(new Set(files).size, 7);
for (const [i,path] of files.entries()) {
  const {width,height,colorType,data} = PNG.sync.read(read(path));
  assert.equal(width, [1024,1024,1024,1024,96,1024,512][i]);
  assert.equal(height, width);
  if ([0,2,6].includes(i)) assert.equal(colorType, 2);
  else {
    let visible = 0;
    for (let j = 0; j < data.length; j += 4) if (data[j+3]) {
      visible++;
      if (i===3 || i===4) assert.equal(data[j]+data[j+1]+data[j+2],765);
    }
    assert(visible>0 && visible<width*height);
  }
  // 欠落と、別用途の正しいPNGを紛れ込ませた場合も拒む。
  for (const replacement of [null, files[(i+1)%files.length]]) {
    assert(checkIcons(app, p => {
      if (p!==path) return read(p);
      if (!replacement) throw Error("missing");
      return read(replacement);
    }).length > 0);
  }
}
for (const name of ["expo-notifications","expo-splash-screen"])
  assert(checkIcons({...app,plugins:app.plugins.filter(p=>p[0]!==name)}).length>0);
console.log("正式B 7用途、欠落・入れ替え14件、プラグイン欠落2件を確認");
