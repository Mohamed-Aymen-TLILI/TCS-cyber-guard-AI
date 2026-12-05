import React,{useState} from 'react';
import {Pressable,StyleSheet,Switch,Text,View} from 'react-native';
import type {Result,Risk} from './api';
import {Button,CantonPicker,Icon,IconName,Notice} from './components';
import {C,s} from './styles';

type Translate=(key:string)=>string;
export const riskColor=(risk:Risk)=>risk==='HIGH'?C.red:risk==='MEDIUM'?C.amber:C.navy;

// Native shapes keep the illustration crisp and available offline in Expo Go.
export function Lighthouse(){return <View style={v.lighthouse} accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden>
 <View style={v.sun}/><View style={v.beamLeft}/><View style={v.beamRight}/>
 <View style={v.tower}/><View style={[v.stripe,{top:126,width:28}]}/><View style={[v.stripe,{top:158,width:34}]}/>
 <View style={v.foot}/><View style={v.roof}/><View style={v.face}><View style={v.eyes}><View style={v.eye}/><View style={v.eye}/></View><View style={v.smile}/></View>
 </View>;}

export function VigieWelcome({t,onStart,onHelp}:{t:Translate;onStart:()=>void;onHelp:()=>void}){
 return <View style={v.welcome}>
  <View style={v.welcomeHero}><Lighthouse/><View style={v.greeting}><Text style={v.greetingText}>{t('vigieHello')}</Text></View>
   <Text accessibilityRole="header" style={v.welcomeTitle}>{t('welcomeQuestion')}</Text><Text style={v.welcomeSubtitle}>{t('welcomePromise')}</Text>
  </View>
  <View style={v.welcomeActions}><Button label={t('hero')} onPress={onStart}/>
   <Pressable accessibilityRole="button" onPress={onHelp} style={v.helpLink}><Icon name="chatbubble-outline" size={17}/><Text style={v.linkText}>{t('clicked')}</Text></Pressable>
   <Text style={s.footer}>{t('privacyFooter')}</Text>
  </View>
 </View>;
}

type InputChoice='image'|'text'|'url'|'email'|'phone'|'camera';
export function InputChooser({t,onSelect,busy}:{t:Translate;onSelect:(kind:InputChoice)=>void;busy:boolean}){
 const choices:{kind:InputChoice;label:string;hint:string;icon:IconName}[]=[
  {kind:'image',label:'screenshot',hint:'screenshotHint',icon:'images-outline'},
  {kind:'text',label:'message',hint:'textHint',icon:'chatbox-ellipses-outline'},
  {kind:'url',label:'link',hint:'linkHint',icon:'link-outline'},
  {kind:'email',label:'email',hint:'emailOptionHint',icon:'mail-outline'}
 ];
 return <>
  <Text accessibilityRole="header" style={s.title}>{t('chooseTitle')}</Text><Text style={s.subtitle}>{t('chooseHint')}</Text>
  <View style={v.choices}>{choices.map((choice,index)=><Pressable key={choice.kind} accessibilityRole="button" accessibilityLabel={t(choice.label)} accessibilityHint={t(choice.hint)} disabled={busy} onPress={()=>onSelect(choice.kind)} style={({pressed})=>[v.choice,pressed&&s.pressed,busy&&s.disabled]}>
   <View style={[v.choiceIcon,index===0&&{backgroundColor:C.yellow}]}><Icon name={choice.icon} size={24}/></View><View style={s.flex}><Text style={v.choiceTitle}>{t(choice.label)}</Text><Text style={s.muted}>{t(choice.hint)}</Text></View><Icon name="chevron-forward" size={19}/>
  </Pressable>)}</View>
  <View style={s.quickRow}>{([{kind:'phone',label:'phone',icon:'call-outline'},{kind:'camera',label:'camera',icon:'camera-outline'}] as {kind:InputChoice;label:string;icon:IconName}[]).map(choice=><Pressable key={choice.kind} accessibilityRole="button" accessibilityLabel={t(choice.label)} disabled={busy} onPress={()=>onSelect(choice.kind)} style={({pressed})=>[v.secondaryChoice,pressed&&s.pressed]}><Icon name={choice.icon}/><Text style={v.secondaryText}>{t(choice.label)}</Text></Pressable>)}</View>
 </>;
}

type ResultProps={t:Translate;result:Result;busy:boolean;reported:boolean;canton:string;onCanton:(value:string)=>void;consent:boolean;onConsent:(value:boolean)=>void;onReport:()=>void;onBack:()=>void;onHelp:()=>void};
export function VigieResult({t,result,busy,reported,canton,onCanton,consent,onConsent,onReport,onBack,onHelp}:ResultProps){
 const [expanded,setExpanded]=useState(false);const [sharing,setSharing]=useState(false);
 const primary=result.recommendations[0]||'VERIFY_OFFICIAL_CHANNEL';
 return <View testID="analysis-result" style={{backgroundColor:riskColor(result.risk)}}>
  <View style={v.resultHero}>
   <Pressable accessibilityRole="button" accessibilityLabel={t('cancel')} disabled={busy} onPress={onBack} style={v.resultBack}><Icon name="chevron-back" color="white" size={24}/></Pressable>
   <Text style={v.resultEyebrow}>{t('result')}</Text>
   <View style={v.resultSymbol}><Icon name={result.risk==='HIGH'?'warning-outline':result.risk==='UNKNOWN'?'help-circle-outline':'shield-outline'} size={54} color="white"/></View>
   <Text accessibilityRole="header" style={v.resultTitle}>{t(result.risk)}</Text>
   <Text style={v.resultSubtitle}>{t(result.source==='DEMO'?'synthetic':'live')}</Text>
   <Text style={v.estimate}>{t('resultEstimate')}</Text>
  </View>
  <View style={v.resultSheet}>
   {result.source==='DEMO'&&<Notice>{t('demo')}</Notice>}
   <Text accessibilityRole="header" style={v.primaryAdvice}>{t(primary)}</Text>
   <View style={v.community}><View style={v.communityIcon}><Icon name="people-outline" size={26}/></View><Text style={v.communityText}>{result.similarReports>0?<><Text style={{fontWeight:'800'}}>{result.similarReports} </Text>{t('similar')}</>:t('noSimilarReports')}</Text></View>
   <Pressable accessibilityRole="button" accessibilityState={{expanded}} onPress={()=>setExpanded(!expanded)} style={v.explanationButton}><Text style={v.explanationLink}>{t('whyResult')}</Text><Icon name={expanded?'chevron-up':'chevron-down'} size={18}/></Pressable>
   {expanded&&<View style={v.explanation}>
    <Text style={s.cardTitle}>{t('why')}</Text>{result.threats.map(threat=><View style={s.bulletRow} key={threat}><View style={[s.bullet,{backgroundColor:riskColor(result.risk)}]}/><Text style={s.bodyText}>{t(threat)}</Text></View>)}
    {result.recommendations.filter(advice=>advice!==primary).map(advice=><View style={s.bulletRow} key={advice}><Icon name="checkmark-outline" size={18}/><Text style={s.bodyText}>{t(advice)}</Text></View>)}
    <Text style={s.small}>{t('confidence')}: {Math.round(result.confidence*100)}%</Text><Text style={s.small}>{t('communityCaution')}</Text>
   </View>}
   {result.reportable&&!reported&&<>
    {!sharing?<Button label={t('report')} onPress={()=>setSharing(true)} icon="people-outline"/>:<View style={v.sharePanel}>
     <Text style={s.cardTitle}>{t('shareTitle')}</Text><Text style={s.muted}>{t('shareHint')}</Text><Text style={s.label}>{t('canton')}</Text>
     <CantonPicker value={canton} onChange={onCanton} emptyLabel={t('none')}/>
     <View style={s.toggle}><Switch accessibilityLabel={t('reportConsent')} value={consent} disabled={busy} onValueChange={onConsent} trackColor={{true:C.yellow,false:'#D1D9E2'}} thumbColor={C.navy}/><Text style={s.toggleText}>{t('reportConsent')}</Text></View>
     <Button label={t('report')} onPress={onReport} disabled={!consent||busy}/>
    </View>}
   </>}
   {reported&&<Notice>{t('reported')}</Notice>}{!result.reportable&&<Text style={s.muted}>{t('noReport')}</Text>}
   <Pressable accessibilityRole="button" disabled={busy} onPress={onHelp} style={v.helpLink}><Text style={v.explanationLink}>{t('clicked')}</Text></Pressable>
   <Text style={s.disclaimer}>{t('uncertainty')}</Text>
   <Button label={t('checkAnother')} onPress={onBack} disabled={busy} secondary/>
  </View>
 </View>;
}

const v=StyleSheet.create({
 welcome:{flex:1,minHeight:570,justifyContent:'space-between',gap:30},welcomeHero:{alignItems:'center',paddingTop:15,gap:18},welcomeActions:{gap:4,paddingBottom:5},
 welcomeTitle:{fontSize:37,lineHeight:42,fontWeight:'900',letterSpacing:-1.1,color:C.navy,textAlign:'center',maxWidth:290},welcomeSubtitle:{fontSize:17,lineHeight:25,color:C.muted,textAlign:'center'},
 greeting:{backgroundColor:C.navy,borderRadius:30,paddingHorizontal:16,paddingVertical:8},greetingText:{fontSize:13,fontWeight:'700',color:'white'},
 lighthouse:{width:212,height:212},sun:{position:'absolute',inset:0,borderRadius:106,backgroundColor:'#FFF7CD'},
 beamLeft:{position:'absolute',top:44,left:23,width:0,height:0,borderTopWidth:26,borderBottomWidth:26,borderLeftWidth:68,borderTopColor:'transparent',borderBottomColor:'transparent',borderLeftColor:'#FFE66B'},
 beamRight:{position:'absolute',top:44,right:23,width:0,height:0,borderTopWidth:26,borderBottomWidth:26,borderRightWidth:68,borderTopColor:'transparent',borderBottomColor:'transparent',borderRightColor:'#FFE66B'},
 tower:{position:'absolute',top:79,left:83,width:46,height:0,borderBottomWidth:116,borderBottomColor:C.navy,borderLeftWidth:9,borderLeftColor:'transparent',borderRightWidth:9,borderRightColor:'transparent'},
 stripe:{position:'absolute',height:16,alignSelf:'center',backgroundColor:C.yellow},foot:{position:'absolute',bottom:16,left:77,width:58,height:6,borderRadius:2,backgroundColor:C.navy},
 roof:{position:'absolute',top:29,left:83,width:0,height:0,borderBottomWidth:19,borderBottomColor:C.navy,borderLeftWidth:23,borderLeftColor:'transparent',borderRightWidth:23,borderRightColor:'transparent'},
 face:{position:'absolute',top:48,left:87,width:38,height:44,borderWidth:3,borderColor:C.navy,borderRadius:8,backgroundColor:C.yellow,alignItems:'center',paddingTop:10,gap:5},eyes:{flexDirection:'row',gap:11},eye:{width:4,height:5,borderRadius:3,backgroundColor:C.navy},smile:{width:18,height:9,borderBottomWidth:3,borderLeftWidth:2,borderRightWidth:2,borderColor:C.navy,borderBottomLeftRadius:12,borderBottomRightRadius:12},
 choices:{gap:10},choice:{flexDirection:'row',alignItems:'center',gap:13,padding:15,minHeight:91,backgroundColor:'white',borderRadius:18,borderWidth:1,borderColor:C.line},choiceIcon:{width:47,height:47,borderRadius:15,backgroundColor:'#FFF7D2',alignItems:'center',justifyContent:'center'},choiceTitle:{fontSize:17,lineHeight:23,fontWeight:'800',color:C.navy,marginBottom:4},secondaryChoice:{flex:1,minHeight:76,padding:12,gap:8,alignItems:'center',justifyContent:'center',borderRadius:15,backgroundColor:'white',borderWidth:1,borderColor:C.line},secondaryText:{fontSize:13,lineHeight:18,fontWeight:'700',color:C.navy,textAlign:'center'},
 helpLink:{minHeight:46,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,paddingVertical:10},linkText:{fontSize:13,lineHeight:19,fontWeight:'600',color:C.navy,textAlign:'center'},
 resultHero:{minHeight:330,paddingHorizontal:24,paddingTop:18,paddingBottom:39,alignItems:'center',gap:11},resultBack:{alignSelf:'flex-start',width:44,height:44,borderRadius:24,backgroundColor:'#FFFFFF22',alignItems:'center',justifyContent:'center'},resultEyebrow:{position:'absolute',top:32,left:82,right:24,color:'white',fontSize:12,fontWeight:'600'},
 resultSymbol:{width:90,height:90,borderRadius:48,backgroundColor:'#FFFFFF22',alignItems:'center',justifyContent:'center',marginTop:2,marginBottom:7},resultTitle:{fontSize:34,lineHeight:40,letterSpacing:-0.8,fontWeight:'900',color:'white',textAlign:'center'},resultSubtitle:{fontSize:15,lineHeight:21,color:'white',textAlign:'center'},estimate:{fontSize:12,lineHeight:18,color:'#FFFFFFE6',textAlign:'center'},
 resultSheet:{backgroundColor:'white',borderTopLeftRadius:30,borderTopRightRadius:30,padding:24,gap:16,paddingBottom:32},primaryAdvice:{fontSize:26,lineHeight:32,letterSpacing:-0.6,fontWeight:'900',color:C.navy},community:{flexDirection:'row',alignItems:'center',gap:12},communityIcon:{width:44,height:44,borderRadius:24,backgroundColor:C.yellow,alignItems:'center',justifyContent:'center'},communityText:{flex:1,fontSize:13,lineHeight:20,color:C.muted},explanationButton:{flexDirection:'row',alignItems:'center',gap:9,minHeight:44},explanationLink:{fontSize:13,lineHeight:20,fontWeight:'700',textDecorationLine:'underline',color:C.navy},explanation:{gap:13,padding:16,borderRadius:15,backgroundColor:C.bg},sharePanel:{gap:13,padding:16,borderRadius:18,borderWidth:1,borderColor:C.line}
});
