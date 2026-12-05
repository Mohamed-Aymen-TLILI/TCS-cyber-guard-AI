import React,{useState} from 'react';
import {Linking,Pressable,Text,View} from 'react-native';
import {Button,Icon,IconName,Notice} from './components';
import {C,s} from './styles';
import {officialResources} from './officialResources';

export function AssistanceScreen({t}:{t:(key:string)=>string}){
 const [section,setSection]=useState<'expert'|'paid'|'learn'>(),[error,setError]=useState(false);
 async function open(key:keyof typeof officialResources){setError(false);try{await Linking.openURL(officialResources[key]);}catch{setError(true);}}
 const items:{key:'expert'|'paid'|'learn';icon:IconName;bg:string;ink:string}[]=[{key:'expert',icon:'headset-outline',bg:C.yellow,ink:C.navy},{key:'paid',icon:'card-outline',bg:C.red,ink:C.white},{key:'learn',icon:'book-outline',bg:C.navy,ink:C.yellow}];
 return <>
  <Text accessibilityRole="header" style={[s.title,{fontSize:32,lineHeight:38}]}>{t('assistance')}</Text><Text style={s.subtitle}>{t('assistanceHint')}</Text>
  <View style={{gap:12,marginTop:8}}>{items.map(({key,icon,bg,ink})=><Pressable key={key} accessibilityRole="button" accessibilityLabel={t(key)} accessibilityState={{expanded:section===key}} onPress={()=>setSection(section===key?undefined:key)} style={({pressed})=>[{flexDirection:'row',alignItems:'center',padding:18,borderRadius:22,gap:14,minHeight:90,backgroundColor:key==='paid'?'#FDEDEC':'#EBEFF4'},pressed&&s.pressed]}>
   <View style={{backgroundColor:bg,width:46,height:46,borderRadius:14,alignItems:'center',justifyContent:'center'}}><Icon name={icon} color={ink}/></View><View style={s.flex}><Text style={s.cardTitle}>{t(key)}</Text><Text style={[s.muted,key==='paid'&&{color:C.red,fontWeight:'700'}]}>{t(key+'Hint')}</Text></View><Icon name={section===key?'chevron-up':'chevron-forward'} size={18}/>
  </Pressable>)}</View>
  {section==='expert'&&<View style={s.card}><Text style={s.bodyText}>{t('expertInfo')}</Text><Button label={t('contactTcs')} onPress={()=>void open('contact')} icon="open-outline"/></View>}
  {section==='paid'&&<View style={s.card}><Text style={s.bodyText}>{t('bankInfo')}</Text>{['help1','help2','help4'].map(key=><Text key={key} style={s.muted}>{t(key)}</Text>)}<Button label={t('readFederal')} onPress={()=>void open('federal')} secondary icon="open-outline"/></View>}
  {section==='learn'&&<View style={s.card}>{['learn1','learn2','learn3'].map((key,index)=><View key={key} style={s.bulletRow}><View style={s.step}><Text style={s.stepText}>{index+1}</Text></View><Text style={s.bodyText}>{t(key)}</Text></View>)}<Button label={t('readTcs')} onPress={()=>void open('prevention')} secondary icon="open-outline"/></View>}
  <Button label={t('officialTcs')} secondary onPress={()=>void open('tcs')} icon="open-outline"/>
  {error&&<Notice>{t('externalError')}</Notice>}
 </>;
}
