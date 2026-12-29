import React from "react";
import {braceletHtml} from "./braceletHtml";
export default function Portrait({design}) {
  return <iframe title="ブレスレット" sandbox="allow-scripts" srcDoc={braceletHtml(design)}
    style={{border:0,width:"100%",height:"100%"}} />;
}
