import {OFFER_DEMO} from './OfferDemo';
import {riskColor} from './vigieScreens';
import React,{useState} from 'react';
import {ActivityIndicator,Switch,Text,TextInput,View} from 'react-native';
import {Language,request,Risk} from './api';
import {Button,Choice,Notice} from './components';
import {C,s} from './styles';
import {errorCode} from './errors';

type Expected='SCAM'|'LEGITIMATE'|'UNCERTAIN';
type Origin='SYNTHETIC'|'TCS_REDACTED'|'OTHER_REDACTED';
type Example={id:string;text:string;language:Language;origin:Origin;expected:Expected;createdAt:string};
type Run={id:string;exampleId:string;risk:Risk|null;confidence:number|null;source:string;errorCode:string|null;createdAt:string};
type Library={examples:Example[];latest:Run[];summary:Record<string,number>};
const starters:[string,Expected][]=[
 [OFFER_DEMO,'SCAM'],
 ['EXEMPLE FICTIF : Votre colis est bloqué. Payez CHF 1.90 maintenant sur https://parcel-fee.example sinon il sera détruit. Saisissez votre carte et votre code SMS.','SCAM'],
 ['EXEMPLE FICTIF LÉGITIME : Bonjour, notre réunion interne reste prévue mardi à 10 h dans la salle habituelle. Aucune action ni donnée personnelle demandée.','LEGITIMATE'],
 ['EXEMPLE FICTIF NON VÉRIFIÉ : Bonjour, je recrute pour un poste en sécurité informatique. Seriez-vous intéressé par un échange ?','UNCERTAIN']
];
export function TestLibrary({t,language,initialText,token,onToken,onBusy}:{t:(key:string)=>string;language:Language;initialText:string;token:string;onToken:(v:string)=>void;onBusy:(v:boolean)=>void}){
 const [code,setCode]=useState(token),[data,setData]=useState<Library>(),[draft,setDraft]=useState(initialText);
 const [origin,setOrigin]=useState<Origin>(initialText===OFFER_DEMO?'SYNTHETIC':'OTHER_REDACTED'),[expected,setExpected]=useState<Expected>(initialText===OFFER_DEMO?'SCAM':'UNCERTAIN');
 const [saveConsent,setSaveConsent]=useState(false),[aiConsent,setAIConsent]=useState(false),[selected,setSelected]=useState<Example>();
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[deleting,setDeleting]=useState(false),[starter,setStarter]=useState(0);
 const [draftLanguage,setDraftLanguage]=useState<Language>(initialText===OFFER_DEMO?'fr':language);
 function api<T>(path:string,body?:unknown){return request<T>('/api/tests'+path,{method:body?'POST':'GET',headers:{'X-Team-Token':code.trim(),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})},75000);}
 async function load(){const next=await api<Library>('');setData(next);onToken(code.trim());return next;}
 async function perform(action:()=>Promise<void>){if(busy)return;setBusy(true);onBusy(true);setError('');try{await action();}catch(e){setError(errorCode(e));}finally{setBusy(false);onBusy(false);}}
 async function save(){const saved=await api<Example>('/examples',{text:draft,language:draftLanguage,origin,expected,consent:true});setDraft('');setSaveConsent(false);setSelected(saved);setAIConsent(false);await load();}
 async function evaluate(){if(!selected||!aiConsent)return;setAIConsent(false);await api<Run>('/evaluate',{id:selected.id,consent:true});await load();}
 function choose(e:Example){if(busy)return;setSelected(e);setAIConsent(false);setDeleting(false);}
 const run=data?.latest.find(r=>r.exampleId===selected?.id);
 return <>
  <Text style={s.title}>{t('library')}</Text><Notice>{t('testOnly')}</Notice><Text style={s.muted}>{t('libraryHint')}</Text>
  {!data?<View style={s.card}><TextInput accessibilityLabel={t('teamCode')} placeholder={t('teamCode')} value={code} onChangeText={setCode} secureTextEntry autoCapitalize="none" autoCorrect={false} style={s.input} maxLength={256} editable={!busy}/><Button label={t('teamOpen')} onPress={()=>void perform(async()=>{await load();})} disabled={busy||code.trim().length<32}/></View>:<>
   <View style={s.card}><Text style={s.cardTitle}>{t('testSummary')}</Text>{['examples','evaluated','correct','falsePositives','falseNegatives','inconclusive','uncertainLabels','failures','demoRuns'].map(key=><View key={key} style={s.row}><Text style={[s.muted,s.flex]}>{t(key==='examples'?'savedExamples':key)}</Text><Text style={s.cardTitle}>{data.summary[key]}</Text></View>)}<Text style={s.small}>{t('testNote')}</Text></View>
   <View style={s.card}><Text style={s.cardTitle}>{t('newExample')}</Text><Button secondary disabled={busy} label={t('syntheticStarter')} onPress={()=>{const value=starters[starter%starters.length]!;setDraft(value[0]);setExpected(value[1]);setOrigin('SYNTHETIC');setDraftLanguage('fr');setSaveConsent(false);setStarter(starter+1);}}/>
    <TextInput style={[s.input,s.textarea]} accessibilityLabel={t('exampleText')} value={draft} onChangeText={v=>{setDraft(v);setDraftLanguage(language);setSaveConsent(false);}} multiline maxLength={12000} editable={!busy}/>
    <Text style={s.label}>{t('origin')}</Text><View style={s.wrap}>{(['SYNTHETIC','TCS_REDACTED','OTHER_REDACTED'] as Origin[]).map(o=><Choice key={o} label={t(o)} selected={origin===o} onPress={()=>{if(!busy){setOrigin(o);setSaveConsent(false);}}}/>)}</View>
    <Text style={s.label}>{t('expected')}</Text><View style={s.wrap}>{(['SCAM','LEGITIMATE','UNCERTAIN'] as Expected[]).map(e=><Choice key={e} label={t(e)} selected={expected===e} onPress={()=>{if(!busy){setExpected(e);setSaveConsent(false);}}}/>)}</View>
    <View style={s.toggle}><Switch accessibilityLabel={t('saveConsent')} value={saveConsent} onValueChange={setSaveConsent} disabled={busy||!draft.trim()}/><Text style={s.toggleText}>{t('saveConsent')}</Text></View><Button label={t('saveExample')} disabled={busy||!saveConsent||!draft.trim()} onPress={()=>void perform(save)}/>
   </View>
   <Text style={s.cardTitle}>{t('savedExamples')} ({data.examples.length})</Text>
   {!data.examples.length&&<Notice>{t('noExamples')}</Notice>}
   {data.examples.map((e,i)=><Button key={e.id} secondary disabled={busy} label={`${i+1} · ${t(e.origin)} · ${t(e.expected)} · ${e.text.slice(0,45)}`} onPress={()=>choose(e)}/>)}
   {selected&&<View style={s.card}><Text style={s.cardTitle}>{t(selected.origin)} · {t(selected.expected)}</Text><Text selectable style={s.bodyText}>{selected.text}</Text>
    {run&&<View style={{padding:16,borderRadius:15,backgroundColor:run.risk?riskColor(run.risk):C.navy}}><Text style={{color:'white',fontSize:14,lineHeight:22}}>{t('lastTest')}: {run.errorCode?t(run.errorCode):`${run.source} · ${t(run.risk!)} · ${t('confidence')}: ${Math.round((run.confidence||0)*100)}%`} · {new Date(run.createdAt).toLocaleString()}</Text></View>}
    <View style={s.toggle}><Switch accessibilityLabel={t('testAIConsent')} value={aiConsent} onValueChange={setAIConsent} disabled={busy}/><Text style={s.toggleText}>{t('testAIConsent')}</Text></View>
    <Button label={t('runTest')} disabled={busy||!aiConsent} onPress={()=>void perform(evaluate)}/>
    <Button secondary disabled={busy} label={t(deleting?'confirmDelete':'deleteExample')} onPress={()=>{if(!deleting){setDeleting(true);return;}void perform(async()=>{await api('/delete',{id:selected.id,consent:true});setSelected(undefined);setDeleting(false);await load();});}}/>
   </View>}
   <Button secondary disabled={busy} label={t('refresh')} onPress={()=>void perform(async()=>{const next=await load();if(selected&&!next.examples.some(e=>e.id===selected.id))setSelected(undefined);})}/>
   <Button secondary disabled={busy} label={t('teamLock')} onPress={()=>{setData(undefined);setSelected(undefined);setCode('');onToken('');setDraft('');setSaveConsent(false);setAIConsent(false);}}/>
  </>}
  {busy&&<ActivityIndicator color={C.navy}/>}{!!error&&<View accessibilityRole="alert" style={s.error}><Text style={s.errorText}>{t(error)}</Text></View>}
 </>;
}
