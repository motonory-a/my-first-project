import React from 'react';
import {Pressable, Text, TextInput} from 'react-native';
export const gap={gap:12};
export function Action({children,onPress,disabled=false}){
  return <Pressable accessibilityRole="button" disabled={disabled} accessibilityState={{disabled}}
    onPress={onPress} style={({pressed})=>({minHeight:48,padding:12,justifyContent:'center',
      opacity:disabled?0.55:pressed?0.7:1,backgroundColor:'#e2e8f2'})}>
    <Text style={{fontSize:16,color:'#2f4a7a',textAlign:'center'}}>{children}</Text>
  </Pressable>;
}
export function Field({label,...props}){
  return <><Text>{label}</Text><TextInput accessibilityLabel={label} autoCorrect={false}
    style={{minHeight:48,borderWidth:1,padding:10,fontSize:16}} {...props}/></>;
}
