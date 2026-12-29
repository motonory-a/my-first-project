import React, {useMemo} from "react";
import {WebView} from "react-native-webview";
import {braceletHtml} from "./braceletHtml";

export default function Portrait({design}) {
  const source=useMemo(()=>({html:braceletHtml(design)}),[design]);
  return <WebView source={source} originWhitelist={["*"]}
    onShouldStartLoadWithRequest={({url})=>url==="about:blank"}
    scrollEnabled={false} domStorageEnabled={false} allowFileAccess={false}
    javaScriptCanOpenWindowsAutomatically={false} />;
}
