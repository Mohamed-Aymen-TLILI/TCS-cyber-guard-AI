import React,{useEffect,useState} from 'react';
import {ActivityIndicator,Pressable,Text,TextInput,View} from 'react-native';
import Svg,{Path,Circle} from 'react-native-svg';
import {Campaign,CANTONS,Language,request,Risk,Statistics,validDates} from './api';
import {Button,CantonPicker,Choice,Icon,Notice} from './components';
import {C,s} from './styles';
import {riskColor} from './vigieScreens';
import {cantonNames,dateWindow,highRiskShare} from './communityModel';
import {errorCode} from './errors';

// Schematic placement only: no geolocation, personal coordinates or claims of geographic precision.
const dots:Record<string,[number,number]>={GE:[25,160],VD:[63,128],VS:[115,158],FR:[90,112],NE:[77,85],JU:[100,55],BE:[119,108],BS:[132,32],BL:[142,49],SO:[129,69],AG:[164,60],ZH:[203,57],SH:[209,23],TG:[239,44],SG:[249,76],AR:[265,63],AI:[270,82],GL:[222,103],SZ:[201,99],ZG:[190,78],LU:[162,90],NW:[177,109],OW:[157,116],UR:[188,132],TI:[198,177],GR:[265,130]};
function CantonMap({warnings,counts,selected,t}:{warnings:Campaign[];counts:Record<string,number>;selected:string;t:(key:string)=>string}){
 const warned=new Set(warnings.flatMap(a=>a.cantons));
 return <View style={{gap:8}}><Svg width="100%" height={210} viewBox="0 0 310 205" accessible={false} aria-hidden>
  <Path d="M16 165 L30 130 47 110 57 86 85 65 99 42 124 47 132 25 159 32 181 35 203 13 224 24 233 38 268 32 282 50 279 75 266 88 290 102 300 124 281 144 249 149 226 139 217 159 202 192 182 171 178 148 152 146 136 166 111 171 92 149 68 145 48 167 31 178 Z" fill="#E1E6ED"/>
  {Object.entries(dots).map(([c,[x,y]])=><React.Fragment key={c}>{selected===c&&<Circle cx={x} cy={y} r={19} fill={warned.has(c)?'#B9231825':'#FFD60060'}/>}<Circle cx={x} cy={y} r={selected===c?8:4} fill={warned.has(c)?C.red:counts[c]?C.yellow:'#91A0B4'} stroke={selected===c?C.navy:'none'} strokeWidth={1.5}/></React.Fragment>)}
 </Svg><Text style={s.small}>{t('mapCaption')}</Text><Text style={s.small}>{t('mapLegend')}</Text></View>;
}

function CompactChoice({label,accessibilityLabel,selected,onPress}:{label:string;accessibilityLabel?:string;selected:boolean;onPress:()=>void}){return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel||label} accessibilityState={{selected}} aria-pressed={selected} onPress={onPress} style={{minHeight:44,paddingHorizontal:8,borderRadius:9,backgroundColor:selected?C.navy:'#EEF1F5',alignItems:'center',justifyContent:'center',maxWidth:'32%'}}><Text style={{fontSize:11,lineHeight:15,fontWeight:'700',color:selected?'white':C.navy,textAlign:'center'}}>{label}</Text></Pressable>;}
export function CommunityDashboard({t,language,view,onView,canton,onCanton,filterCanton,onFilterCanton}:{t:(key:string)=>string;language:Language;view:'alerts'|'stats';onView:(v:'alerts'|'stats')=>void;canton:string;onCanton:(v:string)=>void;filterCanton:string;onFilterCanton:(v:string)=>void}){
 const [days,setDays]=useState<1|7|30>(7),[custom,setCustom]=useState(false),[range,setRange]=useState(dateWindow(7));
 const [from,setFrom]=useState(range.from),[to,setTo]=useState(range.to),[risk,setRisk]=useState('');
 const [data,setData]=useState<{stats:Statistics;campaigns:Campaign[];alerts:Campaign[];updated:Date}>();
 const [loading,setLoading]=useState(false),[error,setError]=useState(''),[refresh,setRefresh]=useState(0),[choosing,setChoosing]=useState(false);
 const query=new URLSearchParams({from:range.from,to:range.to,...(risk?{urgency:risk}:{}),...(filterCanton?{canton:filterCanton}:{})}).toString();
 useEffect(()=>{let active=true;setLoading(true);setData(undefined);setError('');
  Promise.all([request<Statistics>('/api/statistics?'+query),request<Campaign[]>('/api/campaigns?'+query),request<Campaign[]>('/api/alerts?'+query)])
   .then(([stats,campaigns,alerts])=>{if(active)setData({stats,campaigns,alerts,updated:new Date()});})
   .catch(e=>{if(active)setError(errorCode(e));}).finally(()=>{if(active)setLoading(false);});
  return()=>{active=false;};
 },[query,refresh]);
 function preset(n:1|7|30){const next=dateWindow(n);setDays(n);setCustom(false);setRange(next);setFrom(next.from);setTo(next.to);}
 function apply(){if(!validDates(from,to)||!from||!to||to>dateWindow(1).to){setError('filterError');return;}setError('');setRange({from,to});setRefresh(n=>n+1);}
 function selectCanton(value:string){onCanton(value);onFilterCanton(value);setChoosing(false);}
 const share=data?highRiskShare(data.stats):null;
 function Card({item}:{item:Campaign}){return <View style={[s.campaign,{borderLeftColor:riskColor(item.risk),borderRadius:18,padding:18}]}><View style={s.row}><Icon name={item.risk==='HIGH'?'warning-outline':'shield-outline'} color={riskColor(item.risk)}/><Text style={[s.eyebrow,{flex:1,color:riskColor(item.risk)}]}>{t(item.risk)}</Text></View><Text style={[s.cardTitle,{fontSize:17}]}>{t(item.threat)}</Text><Text style={s.muted}>{item.reports} {t('reports').toLowerCase()} · {item.cantons.join(' · ')||t('noLocation')}</Text><Text style={s.small}>{new Date(item.lastSeen).toLocaleString(language==='rm'?'de-CH':language)} · {t(item.synthetic?'synthetic':'real')}</Text></View>;}
 return <>
  <Text accessibilityRole="header" style={s.title}>{t('alertTitle')}</Text><Text style={s.subtitle}>{t('alertHint')}</Text>
  <View style={s.wrap}><Choice label={`${t('myCanton')}${canton?' ('+canton+')':''}`} selected={!!filterCanton} onPress={()=>{if(canton)onFilterCanton(canton);else setChoosing(true);}}/><Choice label={t('all')} selected={!filterCanton} onPress={()=>{onFilterCanton('');setChoosing(false);}}/></View>
  {(choosing||!!filterCanton)&&<><Text style={s.label}>{t('yourCanton')}</Text><CantonPicker value={canton} onChange={selectCanton} emptyLabel={t('chooseCanton')}/><Text style={s.small}>{t('cantonPrivacy')}</Text></>}
  <View style={{flexDirection:'row',backgroundColor:'#E6EBF2',padding:5,borderRadius:16,gap:3}}>{(['alerts','stats'] as const).map(mode=><Pressable key={mode} accessibilityRole="button" accessibilityState={{selected:view===mode}} aria-pressed={view===mode} onPress={()=>onView(mode)} style={{flex:1,backgroundColor:view===mode?'white':'transparent',padding:12,borderRadius:12,minHeight:48,justifyContent:'center'}}><Text style={{color:C.navy,fontSize:12,fontWeight:'800',textAlign:'center'}}>{t(mode==='alerts'?'mapTab':'statsTab')}</Text></Pressable>)}</View>
  <View style={[s.card,{padding:14,gap:6}]}>
   <View style={[s.row,{gap:4}]}><Text style={[s.eyebrow,{flex:1,fontSize:9}]}>{t('dateFilter')}</Text>{([1,7,30] as const).map(n=><CompactChoice key={n} label={t(n===1?'today':n===7?'sevenDays':'thirtyDays')} selected={!custom&&days===n} onPress={()=>preset(n)}/>)}</View>
   <View style={[s.row,{gap:4}]}><Text style={[s.eyebrow,{flex:1,fontSize:9}]}>{t('urgency')}</Text>{['','HIGH','MEDIUM'].map(r=><CompactChoice key={r} label={t(r==='HIGH'?'high':r==='MEDIUM'?'watch':'any')} accessibilityLabel={t(r||'any')} selected={risk===r} onPress={()=>setRisk(r)}/>)}</View>
   <Pressable accessibilityRole="button" accessibilityState={{expanded:custom}} onPress={()=>{if(custom)preset(days);else setCustom(true);}} style={{minHeight:44,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}><Text style={s.small}>{t('customDates')}</Text><Icon name={custom?'chevron-up':'chevron-down'} size={15}/></Pressable>
   {custom&&<><Text style={s.label}>{t('from')}</Text><TextInput accessibilityLabel={t('from')} value={from} onChangeText={setFrom} style={s.input} maxLength={10}/><Text style={s.label}>{t('to')}</Text><TextInput accessibilityLabel={t('to')} value={to} onChangeText={setTo} style={s.input} maxLength={10}/><Button label={t('apply')} onPress={apply}/><View style={s.wrap}>{['LOW','UNKNOWN'].map(r=><Choice key={r} label={t(r)} selected={risk===r} onPress={()=>setRisk(r)}/>)}</View></>}
   <Text style={[s.small,{fontSize:10}]}>{range.from} → {range.to} · Europe/Zurich{risk==='LOW'||risk==='UNKNOWN'?' · '+t(risk):''}</Text>
  </View>
  {loading&&<View accessibilityLiveRegion="polite"><ActivityIndicator color={C.navy}/><Text style={s.muted}>{t('pending')}</Text></View>}
  {!!error&&<View accessibilityRole="alert" style={s.error}><Text style={s.errorText}>{t(error)}</Text></View>}
  {data&&<>
   {data.stats.synthetic&&<Notice>{t('demo')}</Notice>}
   {view==='alerts'?<>
    {!!filterCanton&&<View><Text style={s.eyebrow}>{t('yourCanton')}</Text><Text style={s.title}>{cantonNames[filterCanton]||filterCanton}</Text></View>}
    <CantonMap warnings={data.alerts} counts={data.stats.byCanton} selected={filterCanton} t={t}/>
    <View style={s.cantonGrid}>{CANTONS.map(c=>{const warning=data.alerts.some(a=>a.cantons.includes(c));const count=data.stats.byCanton[c]||0;return <Pressable key={c} accessibilityRole="button" accessibilityLabel={`${cantonNames[c]} (${c}): ${count} ${t('reports')}${warning?', '+t('early'):''}`} accessibilityState={{selected:filterCanton===c}} onPress={()=>selectCanton(c)} style={[s.cantonCell,{backgroundColor:warning?C.red:count?C.yellow:'#E6EBF2',borderWidth:filterCanton===c?2:0,borderColor:C.navy}]}><Text style={{fontWeight:'800',fontSize:12,color:warning?'white':C.navy}}>{c}</Text></Pressable>;})}</View>
    <Text accessibilityRole="header" style={s.cardTitle}>{t('earlySelection')}</Text>{data.alerts.length?data.alerts.map(a=><Card key={a.id} item={a}/>):<Notice>{t('noAlerts')}</Notice>}
    <Text style={s.small}>{t('noDataNote')}</Text><Text style={s.cardTitle}>{t('allPatterns')}</Text>{data.campaigns.length?data.campaigns.map(a=><Card key={a.id} item={a}/>):<Text style={s.muted}>{t('noCampaign')}</Text>}
    {!!filterCanton&&<Button label={t('seeSwiss')} secondary onPress={()=>onFilterCanton('')}/>}
   </>:<>
    <View style={[s.card,{backgroundColor:C.navy,padding:22,gap:16}]}><Text style={[s.cardTitle,{color:'white'}]}>{t('indicator')}</Text><Text style={{fontSize:37,fontWeight:'900',color:C.yellow}}>{share===null?'—':share+'%'}</Text>
     {share!==null&&<View accessibilityRole="progressbar" accessibilityLabel={t('highReports')} accessibilityValue={{min:0,max:100,now:share}} style={{height:15,borderRadius:12,backgroundColor:'#344459',overflow:'hidden'}}><View style={{width:`${share}%`,height:15,backgroundColor:share>=50?'#F45B42':C.yellow,borderRadius:12}}/></View>}
     <Text style={{color:'#D3DFED',fontSize:12,lineHeight:19}}>{t(share===null?'noData':'indicatorNote')}</Text>
    </View>
    <View style={s.quickRow}><View style={[s.metric,{padding:16}]}><Text style={s.eyebrow}>{t('reports')}</Text><Text style={[s.metricNumber,{fontSize:30}]}>{data.stats.reports}</Text></View><View style={[s.metric,{padding:16}]}><Text style={s.eyebrow}>{t('highReports')}</Text><Text style={[s.metricNumber,{fontSize:30,color:C.red}]}>{data.stats.byRisk.HIGH||0}</Text></View></View>
    <View style={s.card}><Text style={s.cardTitle}>{t('riskBreakdown')}</Text>{(['HIGH','MEDIUM','LOW','UNKNOWN'] as Risk[]).map(r=><View key={r} style={s.barItem}><View style={s.row}><Text style={[s.muted,s.flex]}>{t(r)}</Text><Text style={s.cardTitle}>{data.stats.byRisk[r]||0}</Text></View><View style={s.barTrack}><View style={{height:7,borderRadius:5,width:`${data.stats.reports?100*(data.stats.byRisk[r]||0)/data.stats.reports:0}%`,backgroundColor:riskColor(r)}}/></View></View>)}</View>
    {!data.stats.reports&&<Notice>{t('noDataNote')}</Notice>}
   </>}
   <Text style={s.footer}>{t('updated')}: {data.updated.toLocaleTimeString(language==='rm'?'de-CH':language)}</Text><Text style={s.disclaimer}>{t('pendingReports')}</Text>
  </>}
  <Button label={t('refresh')} secondary disabled={loading} onPress={()=>{if(!custom){setRange(dateWindow(days));}setRefresh(n=>n+1);}} icon="refresh-outline"/>
 </>;
}
