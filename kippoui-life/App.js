import React,{useState} from 'react';
import {ScrollView, Text} from 'react-native';
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context';
import {Today} from './src/Today';
import {Compass} from './src/Compass';
import {Action} from './src/controls';
export default function App(){
  const [tab,select]=useState("today");
  return <SafeAreaProvider><SafeAreaView style={{flex:1,backgroundColor:'white'}}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:16,gap:16}}>
      <Text accessibilityRole="header" style={{fontSize:22}}>開運！吉方位ライフ</Text>
      <Action onPress={()=>select("today")}>今日の方位</Action>
      <Action onPress={()=>select("compass")}>方位磁石</Action>
      {tab==="today" ? <Today/> : <Compass onFallback={()=>select("today")}/>}
    </ScrollView>
  </SafeAreaView></SafeAreaProvider>;
}
