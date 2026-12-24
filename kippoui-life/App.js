import React from 'react';
import {ScrollView, Text} from 'react-native';
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context';
import {Today} from './src/Today';
export default function App(){
  return <SafeAreaProvider><SafeAreaView style={{flex:1,backgroundColor:'white'}}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:16,gap:16}}>
      <Text accessibilityRole="header" style={{fontSize:22}}>開運！吉方位ライフ</Text>
      <Today/>
    </ScrollView>
  </SafeAreaView></SafeAreaProvider>;
}
