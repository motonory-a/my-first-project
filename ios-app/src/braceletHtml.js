import drawing from "../assets/bracelet.json";
import { recipe } from "./bracelet.js";

// サイトの描画を端末内だけで実行する。入力は検査済みの配置だけ。
export function braceletHtml(design) {
  const safe = recipe(design);
  if (!safe) throw Error("Invalid bracelet");
  return `<!doctype html><html><head>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<style>body{margin:0}canvas{display:block;width:100%}</style></head>
<body><canvas></canvas><script>
${drawing}
drawBracelet(document.querySelector("canvas"),${JSON.stringify(safe)},2);
</script></body></html>`;
}
