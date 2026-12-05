export type Risk = 'LOW'|'MEDIUM'|'HIGH'|'UNKNOWN';
export type Language = 'en'|'fr'|'de'|'it'|'rm';
export type Result = {id:string;risk:Risk;confidence:number;threats:string[];recommendations:string[];source:'DEMO'|'APERTUS';uncertain:boolean;similarReports:number;reportable:boolean};
export type PreparedImage = {text:string};
export function resolveApiBase(configured:string|undefined,origin?:string){
  return configured==='same-origin' ? (origin||'') : (configured || 'http://localhost:8080').replace(/\/$/,'');
}
export const API_URL = resolveApiBase(process.env.EXPO_PUBLIC_API_URL,typeof window!=='undefined'?window.location?.origin:undefined);
export class ApiError extends Error {constructor(code:string,public status=0){super(code);this.name='ApiError';}}
export async function request<T>(path:string, options:RequestInit = {},timeoutMs=60000):Promise<T> {
  const controller=new AbortController(); const timeout=setTimeout(()=>controller.abort(),timeoutMs);
  try {
    const response=await fetch(API_URL+path,{...options,signal:controller.signal});
    if(!response.ok) { const body=await response.json().catch(()=>({})); throw new ApiError(body.code || (response.status===413?'IMAGE_TOO_LARGE':response.status===429?'RATE_LIMITED':'INTERNAL_ERROR'),response.status); }
    return await response.json().catch(()=>{throw new ApiError('INVALID_RESPONSE');}) as T;
  } catch(e) {
    if(e instanceof ApiError)throw e;
    throw new ApiError(controller.signal.aborted?'REQUEST_TIMEOUT':'NETWORK_ERROR');
  } finally { clearTimeout(timeout); }
}
export function analyze(text:string,language:Language,kind:'text'|'url'|'phone'='text'):Promise<Result> {
  return request('/api/analyze/'+kind,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({[kind]:text,language,consent:true})},75000);
}
export const CANTONS=['AG','AI','AR','BE','BL','BS','FR','GE','GL','GR','JU','LU','NE','NW','OW','SG','SH','SO','SZ','TG','TI','UR','VD','VS','ZG','ZH'];
export type Campaign={id:string;risk:Risk;threat:string;reports:number;cantons:string[];lastSeen:string;synthetic:boolean};
export type Statistics={reports:number;campaigns:number;byRisk:Record<Risk,number>;byCanton:Record<string,number>;synthetic:boolean;timezone:string};
export type Config={mode:'live'|'demo';emailForwardAddress:string};
export function report(analysisId:string,canton:string){return request<{id:string;alreadyReported:boolean}>('/api/reports',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({analysisId,canton:canton||null,consent:true})});}
export function validDates(from:string,to:string){
  const valid=(s:string)=>!s||(/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s);
  return valid(from)&&valid(to)&&(!from||!to||from<=to);
}
