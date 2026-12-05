import React from 'react';
import {Switch,Text,View} from 'react-native';
import type {Result} from './api';
import {Button,CantonPicker,Icon,Notice} from './components';
import {Lighthouse,riskColor} from './vigieScreens';
import {C,s} from './styles';

export function ReportScreen({t,result,busy,canton,onCanton,consent,onConsent,onSubmit,onCheck}:{t:(key:string)=>string;result?:Result;busy:boolean;canton:string;onCanton:(v:string)=>void;consent:boolean;onConsent:(v:boolean)=>void;onSubmit:()=>void;onCheck:()=>void}){
 return <><Text accessibilityRole="header" style={s.title}>{t('reportTitle')}</Text>
 {!result?<><Notice>{t('reportFirst')}</Notice><Button label={t('continueCheck')} onPress={onCheck}/></>:<>
  <View style={[s.card,{borderTopWidth:5,borderTopColor:riskColor(result.risk)}]}><Text style={s.eyebrow}>{t('reportSummary')}</Text><Text style={s.title}>{t(result.risk)}</Text><Text style={s.muted}>{t(result.source==='DEMO'?'synthetic':'live')}</Text>{result.threats.map(threat=><Text key={threat} style={s.muted}>{t(threat)}</Text>)}</View>
  {result.reportable?<><Text style={s.label}>{t('canton')}</Text><CantonPicker value={canton} onChange={v=>{onCanton(v);onConsent(false);}} emptyLabel={t('none')}/><Text style={s.small}>{t('cantonPrivacy')}</Text><View style={s.toggle}><Switch accessibilityLabel={t('reportConsent')} value={consent} onValueChange={onConsent} disabled={busy}/><Text style={s.toggleText}>{t('reportConsent')}</Text></View><Button label={t('report')} disabled={busy||!consent} onPress={onSubmit}/></>:<Notice>{t('noReport')}</Notice>}
  <Text style={s.disclaimer}>{t('pendingReports')}</Text><Button label={t('checkAnother')} secondary onPress={onCheck} disabled={busy}/>
 </>}
 </>;
}

export function ReportThanks({t,canton,duplicate,synthetic,onCanton,onSwiss,onCheck}:{t:(key:string)=>string;canton:string;duplicate:boolean;synthetic:boolean;onCanton:()=>void;onSwiss:()=>void;onCheck:()=>void}){
 return <View style={{backgroundColor:C.navy,padding:24,minHeight:620,gap:20,alignItems:'center',justifyContent:'space-between'}}>
  <View style={{alignItems:'center',gap:15}}><View style={{height:155,width:170,alignItems:'center',justifyContent:'center'}}><View style={{transform:[{scale:.65}]}}><Lighthouse/></View></View>
   <Text accessibilityRole="header" style={[s.title,{color:C.white,textAlign:'center'}]}>{t('thanksTitle')}</Text>
   <Text style={{fontSize:88,lineHeight:100,fontWeight:'900',color:C.yellow}}>1</Text><Text style={{fontSize:20,lineHeight:26,fontWeight:'700',color:C.white,textAlign:'center'}}>{t('savedReport')}</Text>
   <Text style={{color:'#D3DFED',fontSize:14,lineHeight:21,textAlign:'center'}}>{t(duplicate?'alreadySaved':'reported')}</Text>
   <View style={{backgroundColor:C.yellow,borderRadius:24,padding:12,flexDirection:'row',gap:8,maxWidth:'100%'}}><Icon name="star" size={19}/><Text style={[s.cardTitle,{flexShrink:1}]}>{t('sentinel')}</Text></View>
   <Text style={{color:'#D3DFED',fontSize:13,lineHeight:20,textAlign:'center'}}>{t('contribution')}</Text><Text style={{color:'#D3DFED',fontSize:11,lineHeight:17,textAlign:'center'}}>{t('impactHonesty')}</Text>
   {synthetic&&<Notice>{t('demo')}</Notice>}
  </View>
  <View style={{alignSelf:'stretch',gap:10}}>{!!canton&&<Button label={t('seeCanton')} onPress={onCanton}/>}<Button label={t('seeSwiss')} onPress={onSwiss} secondary={!!canton}/><Button label={t('checkAnother')} onPress={onCheck} secondary/></View>
 </View>;
}
