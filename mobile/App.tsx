import {OfferDemo,OFFER_DEMO,offerDemoLabel} from './src/OfferDemo';
import React,{useEffect,useState,useRef} from 'react';
import {ActivityIndicator,Image,KeyboardAvoidingView,Platform,Pressable,ScrollView,StatusBar,Switch,Text,TextInput,View} from 'react-native';
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import {TestLibrary} from './src/TestLibrary';
import {ApiError} from './src/api';
import {File} from 'expo-file-system';
import {imageForm} from './src/imageUpload';
import {analyze,API_URL,Config,Language,PreparedImage,report,request,Result} from './src/api';
import {languageNames,translate} from './src/i18n';
import {Button,Choice,Icon,IconName,Notice} from './src/components';
import {C,s} from './src/styles';
import {prepareImage} from './src/prepareImage';
import {errorCode} from './src/errors';
import {InputChooser,VigieWelcome,VigieResult,riskColor} from './src/vigieScreens';
import {AssistanceScreen} from './src/AssistanceScreen';
import {CommunityDashboard} from './src/CommunityDashboard';
import {ReportScreen,ReportThanks} from './src/ReportingScreens';

type Screen='welcome'|'home'|'check'|'review'|'result'|'alerts'|'stats'|'help'|'email'|'library'|'report'|'thanks'|'offerDemo';
type Kind='text'|'url'|'phone'|'image';
export default function App(){return <SafeAreaProvider><ShieldApp/></SafeAreaProvider>;}
function ShieldApp(){
 const [language,setLanguage]=useState<Language>('fr');const t=(key:string)=>translate(language,key);
 const [screen,setScreen]=useState<Screen>('welcome');const [kind,setKind]=useState<Kind>('text');
 const [text,setText]=useState('');const [asset,setAsset]=useState<ImagePicker.ImagePickerAsset>();
 const [consent,setConsent]=useState(false);const [shareConsent,setShareConsent]=useState(false);
 const [reviewText,setReviewText]=useState('');const [reviewConsent,setReviewConsent]=useState(false);
 const [reviewSent,setReviewSent]=useState(false);
 const [reviewSource,setReviewSource]=useState<'image'|'email'>('image');
 const [emailFile,setEmailFile]=useState<DocumentPicker.DocumentPickerAsset>();
 const [teamToken,setTeamToken]=useState(''),[libraryDraft,setLibraryDraft]=useState('');
 const [result,setResult]=useState<Result>();const [reported,setReported]=useState(false);const [duplicateReport,setDuplicateReport]=useState(false);
 const [busy,setBusy]=useState(false);const [error,setError]=useState('');

 const scroll=useRef<React.ComponentRef<typeof ScrollView>>(null);
 const [config,setConfig]=useState<Config>();const [connection,setConnection]=useState<'pending'|'configured'|'offline'>('pending');
 const [canton,setCanton]=useState('');const [filterCanton,setFilterCanton]=useState('');
 function navigate(next:Screen,finished=false){
  if(busy&&!finished)return;
  if(screen==='review'&&next!=='review'){setReviewText('');setReviewConsent(false);setAsset(undefined);setConsent(false);}
  if(screen==='library'&&next!=='library')setLibraryDraft('');
  if(screen==='email'&&next!=='email'){discardEmail();setConsent(false);}
  setError('');setScreen(next);
 }
 function startCheck(next:Kind='text'){if(busy)return;setKind(next);setText('');setAsset(undefined);setConsent(false);setReviewText('');setReviewConsent(false);navigate('check');}
 async function connect(){setConnection('pending');try{setConfig(await request<Config>('/api/config'));setConnection('configured');}catch{setConnection('offline');}}
 useEffect(()=>{void connect();},[]);
 useEffect(()=>{scroll.current?.scrollTo({y:0,animated:false});},[screen]);
 function explain(e:unknown){setError(errorCode(e));}
 async function pick(camera:boolean){
  if(busy)return;
  setError('');try{
   if(camera&&Platform.OS!=='web'){const permission=await ImagePicker.requestCameraPermissionsAsync();if(!permission.granted){setError('permission');return;}}
   const options:ImagePicker.ImagePickerOptions={mediaTypes:['images'],quality:0.8,allowsEditing:false,base64:false,exif:false};
   const selected=camera?await ImagePicker.launchCameraAsync(options):await ImagePicker.launchImageLibraryAsync(options);
   if(!selected.canceled&&selected.assets[0]){const a=selected.assets[0];
    setBusy(true);const ready=await prepareImage(a);
    setAsset(ready);setKind('image');setConsent(false);setReviewText('');setReviewConsent(false);navigate('check',true);
   }
  }catch(e){explain(e);}finally{setBusy(false);}
 }
 async function submit(){
  if(!consent||busy||(kind==='image'?!asset:!text.trim())){setError('empty');return;}
  setBusy(true);setError('');setResult(undefined);setReported(false);setShareConsent(false);
  try{let value:Result;
   if(kind==='image'&&asset){
    // Expo 58 fetch requires a Blob/File, not React Native's old {uri,name,type} descriptor.
    const image=Platform.OS==='web'?await (await fetch(asset.uri)).blob():new File(asset.uri);
    const form=imageForm(image,language);
    const prepared=await request<PreparedImage>('/api/prepare/image',{method:'POST',body:form},45000);
    setReviewText(prepared.text);setReviewSource('image');setReviewConsent(false);setReviewSent(false);setConsent(false);navigate('review',true);
    return;
   }else value=await analyze(text,language,kind as 'text'|'url'|'phone');
   setResult(value);setText('');setAsset(undefined);navigate('result',true);
  }catch(e){explain(e);}finally{setBusy(false);}
 }
 function discardEmail(file=emailFile){
  if(file&&Platform.OS==='web'&&file.uri.startsWith('blob:'))URL.revokeObjectURL(file.uri);
  if(file&&Platform.OS!=='web'){try{const cached=new File(file.uri);if(cached.exists)cached.delete();}catch{/* Cache cleanup is best effort; no source document is removed. */}}
  setEmailFile(undefined);
 }
 async function pickEmail(){
  if(busy)return;setError('');
  try{const picked=await DocumentPicker.getDocumentAsync({type:'*/*',multiple:false,copyToCacheDirectory:true,base64:false});
   if(picked.canceled)return;const file=picked.assets[0];
   if(!file||!file.name.toLowerCase().endsWith('.eml')||(file.size||0)>8*1024*1024){if(file)discardEmail(file);throw new ApiError('INVALID_EMAIL');}
   discardEmail();setEmailFile(file);setConsent(false);setAsset(undefined);
  }catch(e){explain(e);}
 }
 async function readEmail(){
  if(busy||!emailFile||!consent)return;setBusy(true);setError('');
  try{const blob=Platform.OS==='web'?emailFile.file:new File(emailFile.uri);if(!blob)throw new ApiError('INVALID_EMAIL');
   const form=new FormData();form.append('email',blob as Blob,'message.eml');form.append('language',language);form.append('consent','true');
   const prepared=await request<PreparedImage>('/api/prepare/email',{method:'POST',body:form},45000);
   setReviewText(prepared.text);setReviewSource('email');setReviewConsent(false);setReviewSent(false);setResult(undefined);setReported(false);setShareConsent(false);setAsset(undefined);navigate('review',true);
  }catch(e){explain(e);}finally{setBusy(false);}
 }
 async function submitReviewed(){
  if(busy||!reviewConsent||!reviewText.trim())return;
  setBusy(true);setError('');setReviewSent(true);
  try{
   // Only the edited text is submitted; the original image and removed indicators are not reused.
   const value=await analyze(reviewText,language);
   setResult(value);setText('');navigate('result',true);
  }catch(e){explain(e);}finally{setBusy(false);}
 }
 async function submitReport(){if(!result||!shareConsent||reported||busy)return;setBusy(true);setError('');try{const receipt=await report(result.id,canton);setReported(true);setDuplicateReport(receipt.alreadyReported);navigate('thanks',true);}catch(e){explain(e);}finally{setBusy(false);}}
 const resultScreen=screen==='result'&&!!result;const thanksScreen=screen==='thanks';const darkScreen=resultScreen||thanksScreen;
 return <SafeAreaView style={[s.safe,darkScreen&&{backgroundColor:thanksScreen?C.navy:riskColor(result!.risk)},screen==='welcome'&&{backgroundColor:C.white}]} edges={['top','left','right','bottom']}><StatusBar barStyle={darkScreen?"light-content":"dark-content"}/>
 <KeyboardAvoidingView style={s.flex} behavior={Platform.OS==='ios'?'padding':undefined}><View style={[s.shell,screen==='welcome'&&{backgroundColor:C.white}]}>
  {!darkScreen&&<View style={[s.top,screen==='welcome'&&{borderBottomWidth:0}]}><Pressable accessibilityRole="button" accessibilityLabel={t('home')} onPress={()=>navigate('welcome')} style={s.brand}><View style={s.tcs}><Text style={s.tcsText}>TCS</Text></View><Text style={s.brandText}>CYBERGUARD</Text></Pressable><View style={s.languages} accessibilityLabel={t('language')}>{(Object.keys(languageNames) as Language[]).map(l=><Pressable key={l} accessibilityRole="button" accessibilityLabel={languageNames[l]} accessibilityState={{selected:language===l}} onPress={()=>setLanguage(l)} style={[s.lang,language===l&&s.langSelected]}><Text style={[s.langText,language===l&&{color:C.navy}]}>{l.toUpperCase()}</Text></Pressable>)}</View></View>}
  <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={[s.content,screen==='welcome'&&{flexGrow:1,backgroundColor:C.white},darkScreen&&{padding:0,paddingBottom:0,gap:0},screen==='help'&&{backgroundColor:C.white,flexGrow:1}]}>
   {!['welcome','result','thanks','alerts','stats','help','report'].includes(screen)&&<Pressable accessibilityRole="button" onPress={()=>navigate(screen==='home'?'welcome':'home')} style={s.back}><Icon name="chevron-back" size={18}/><Text style={s.backText}>{t('cancel')}</Text></Pressable>}
   {config?.mode==='demo'&&!darkScreen&&!['alerts','stats'].includes(screen)&&<View style={s.demo}><Text style={s.demoText}>{t('demo')}</Text></View>}
   {screen==='welcome'&&<VigieWelcome t={t} onStart={()=>navigate('home')} onHelp={()=>navigate('help')}/>}
   {screen==='home'&&<>
    <Button label={offerDemoLabel(language)} secondary onPress={()=>navigate('offerDemo')} disabled={busy}/>
    <Button label={t('library')} secondary onPress={()=>navigate('library')} disabled={busy}/>
    <InputChooser t={t} busy={busy} onSelect={kind=>{if(kind==='image')void pick(false);else if(kind==='camera')void pick(true);else if(kind==='email')navigate('email');else startCheck(kind);}}/>
    <Pressable accessibilityRole="button" onPress={()=>navigate('help')} style={s.helpCard}><Icon name="heart-outline" color={C.red}/><Text style={[s.cardTitle,s.flex]}>{t('clicked')}</Text><Icon name="chevron-forward" size={17}/></Pressable>
    <Pressable accessibilityRole="button" onPress={()=>void connect()} style={s.connection}><View style={[s.dot,{backgroundColor:connection==='configured'?'#327B55':C.amber}]}/><Text style={s.small}>{t(connection)}</Text><Icon name="refresh-outline" size={15}/></Pressable>
    {API_URL.includes('localhost')&&<Text style={s.footer}>{t('notConfigured')}</Text>}
   </>}
   {screen==='check'&&<>
    <Text style={s.title}>{t('checkTitle')}</Text><View style={s.wrap}>{(['text','url','phone','image'] as Kind[]).map(k=><Choice key={k} label={t(k==='text'?'message':k==='url'?'link':k==='phone'?'phone':'screenshot')} selected={kind===k} onPress={()=>{if(busy)return;setKind(k);setText('');setConsent(false);}}/>)}</View>
    {kind==='image'?<View style={s.card}>{asset?<><Image source={{uri:asset.uri}} style={s.preview} resizeMode="contain" accessibilityLabel={t('imageReady')}/><Text style={s.muted}>{t('imagePrivacy')}</Text></>:<Icon name="images-outline" size={60}/>}<Button label={t('selectImage')} onPress={()=>void pick(false)} secondary/><Button label={t('camera')} onPress={()=>void pick(true)} secondary/></View>:<TextInput accessibilityLabel={t(kind==='text'?'message':kind==='url'?'link':'phone')} style={[s.input,kind==='text'&&s.textarea]} value={text} onChangeText={setText} placeholder={t(kind==='text'?'inputHint':kind==='url'?'urlHint':'phoneHint')} placeholderTextColor={C.muted} multiline={kind==='text'} maxLength={kind==='text'?12000:kind==='url'?2048:30} keyboardType={kind==='phone'?'phone-pad':kind==='url'?'url':'default'} autoCapitalize="none" autoCorrect={false}/>} 
    {kind==='image'&&<Text style={s.eyebrow}>{t('prepareStep')}</Text>}
    <View style={s.privacy}><Icon name="lock-closed-outline" size={18}/><Text style={s.privacyText}>{t(kind==='image'?'preparePrivacy':'privacy')}</Text></View><View style={s.toggle}><Switch accessibilityLabel={t(kind==='image'?'prepareConsent':'consent')} value={consent} disabled={busy} onValueChange={setConsent} trackColor={{true:C.yellow,false:'#D1D9E2'}} thumbColor={C.navy}/><Text style={s.toggleText}>{t(kind==='image'?'prepareConsent':'consent')}</Text></View><Button label={busy?t(kind==='image'?'preparing':'analyzing'):t(kind==='image'?'prepareAction':'analyze')} onPress={()=>void submit()} disabled={busy||!consent||(kind==='image'?!asset:!text.trim())} icon="shield-checkmark-outline"/>
   </>}
   {screen==='review'&&<>
    <Text style={s.eyebrow}>{t('reviewStep')}</Text><Text style={s.title}>{t('reviewTitle')}</Text>
    {!reviewSent&&<Notice>{t('reviewNoAI')}</Notice>}
    {asset&&<Image source={{uri:asset.uri}} style={s.preview} resizeMode="contain" accessibilityLabel={t('imageReady')}/>}
    <Text style={s.muted}>{t(reviewSource==='email'?'emailReviewHint':'reviewHint')}</Text>
    <Text style={s.label}>{t('reviewText')}</Text>
    <TextInput accessibilityLabel={t('reviewText')} style={[s.input,s.textarea,{minHeight:260}]} value={reviewText} onChangeText={value=>{setReviewText(value);setReviewConsent(false);}} multiline maxLength={12000} editable={!busy} autoCapitalize="none" autoCorrect={false}/>
    <Text style={s.small}>{reviewText.length} / 12000</Text>
    <View style={s.toggle}><Switch accessibilityLabel={t('reviewConsent')} value={reviewConsent} onValueChange={setReviewConsent} disabled={busy||!reviewText.trim()} trackColor={{true:C.yellow,false:'#D1D9E2'}} thumbColor={C.navy}/><Text style={s.toggleText}>{t('reviewConsent')}</Text></View>
    <Button label={busy?t('analyzing'):t('reviewAction')} onPress={()=>void submitReviewed()} disabled={busy||!reviewConsent||!reviewText.trim()} icon="shield-checkmark-outline"/>
    <Button label={t('saveTest')} onPress={()=>{setLibraryDraft(reviewText);navigate('library');}} disabled={busy||!reviewText.trim()} secondary/>
    <Button label={t('reviewCancel')} onPress={()=>navigate('home')} disabled={busy} secondary/>
   </>}
   {screen==='result'&&result&&<VigieResult key={result.id} t={t} result={result} busy={busy} reported={reported} canton={canton} onCanton={setCanton} consent={shareConsent} onConsent={setShareConsent} onReport={()=>void submitReport()} onBack={()=>navigate('home')} onHelp={()=>navigate('help')}/>}
   {(screen==='alerts'||screen==='stats')&&<CommunityDashboard t={t} language={language} view={screen} onView={navigate} canton={canton} onCanton={setCanton} filterCanton={filterCanton} onFilterCanton={setFilterCanton}/>}
   {screen==='help'&&<AssistanceScreen t={t}/>}
   {screen==='report'&&<ReportScreen t={t} result={result} busy={busy} canton={canton} onCanton={setCanton} consent={shareConsent} onConsent={setShareConsent} onSubmit={()=>void submitReport()} onCheck={()=>navigate('home')}/>}
   {screen==='thanks'&&<ReportThanks t={t} canton={canton} duplicate={duplicateReport} synthetic={result?.source==='DEMO'} onCanton={()=>{setFilterCanton(canton);navigate('alerts');}} onSwiss={()=>{setFilterCanton('');navigate('alerts');}} onCheck={()=>navigate('home')}/>}
   {screen==='offerDemo'&&<OfferDemo language={language} onEvaluate={()=>{setLibraryDraft(OFFER_DEMO);navigate('library');}}/>}
   {screen==='library'&&<TestLibrary t={t} language={language} initialText={libraryDraft} token={teamToken} onToken={setTeamToken} onBusy={setBusy}/>} 
   {screen==='email'&&<><Icon name="mail-outline" size={52}/><Text style={s.title}>{t('emailTitle')}</Text><Text style={s.subtitle}>{t('emailHint')}</Text>{config?.emailForwardAddress?<View style={s.card}><Text style={s.label}>{t('emailCopy')}</Text><Text selectable style={s.cardTitle}>{config.emailForwardAddress}</Text></View>:<Notice>{t('emailUnavailable')}</Notice>}<Notice>{t('emailLocal')}</Notice><Button label={t('emailImport')} secondary disabled={busy} onPress={()=>void pickEmail()}/>
    {emailFile&&<><Text style={s.label}>{t('emailSelected')}</Text><View style={s.toggle}><Switch accessibilityLabel={t('emailReadConsent')} value={consent} onValueChange={setConsent} disabled={busy}/><Text style={s.toggleText}>{t('emailReadConsent')}</Text></View><Button label={t('emailRead')} onPress={()=>void readEmail()} disabled={busy||!consent}/></>}
    <Button label={t('emailPaste')} onPress={()=>startCheck()}/></>}
   {busy&&<View style={s.loading} accessibilityLiveRegion="polite"><ActivityIndicator color={C.navy}/><Text style={s.muted}>{t(screen==='check'&&kind==='image'?'preparing':screen==='review'||screen==='check'?'analyzing':'pending')}</Text></View>}{!!error&&<View accessibilityRole="alert" accessibilityLiveRegion="assertive" style={s.error}><Icon name="alert-circle-outline" color={C.red}/><Text style={s.errorText}>{t(error)}</Text></View>}
  </ScrollView>
  {screen!=='welcome'&&<View style={s.nav}>{([{key:'check',icon:'shield-checkmark-outline',label:'check'},{key:'report',icon:'flag-outline',label:'reportTab'},{key:'alerts',icon:'notifications-outline',label:'alerts'},{key:'help',icon:'headset-outline',label:'help'}] as {key:Screen;icon:IconName;label:string}[]).map(item=>{const active=(item.key==='check'&&['home','check','review','result','email','library','offerDemo'].includes(screen))||(item.key==='report'&&['report','thanks'].includes(screen))||(item.key==='alerts'&&['alerts','stats'].includes(screen))||(item.key==='help'&&screen==='help');return <Pressable key={item.key} accessibilityRole="tab" accessibilityLabel={t(item.label)} accessibilityState={{selected:active,disabled:busy}} aria-selected={active} disabled={busy} onPress={()=>navigate(item.key==='check'?'home':item.key==='report'&&reported?'thanks':item.key)} style={[s.navItem,active&&{backgroundColor:C.yellow,borderRadius:15,paddingTop:5}]}><View style={s.navIcon}><Icon name={item.icon} size={22} color={active?C.navy:C.muted}/></View><Text style={[s.navText,active&&{color:C.navy,fontWeight:'800'}]}>{t(item.label)}</Text></Pressable>;})}</View>}
 </View></KeyboardAvoidingView></SafeAreaView>;
}
