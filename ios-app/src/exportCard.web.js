import {toBlob} from "html-to-image";

export async function exportCard(ref,save) {
  const blob=await toBlob(ref.current,{pixelRatio:2,skipFonts:true});
  if(!blob) throw Error("Missing PNG");
  const name="soul-match.png";
  const files=[new File([blob],name,{type:"image/png"})];
  if(!save && navigator.canShare?.({files})){
    await navigator.share({files});
    return;
  }
  const link=document.createElement("a");
  link.download=name;
  link.href=URL.createObjectURL(blob);
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
export const iosSave=false;
