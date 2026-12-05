import type {Statistics} from './api';
export function dateWindow(days:1|7|30,now=new Date()){
 const parts=new Intl.DateTimeFormat('en',{timeZone:'Europe/Zurich',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 const part=(name:string)=>parts.find(p=>p.type===name)!.value;
 const to=`${part('year')}-${part('month')}-${part('day')}`;
 const start=new Date(`${to}T12:00:00Z`);start.setUTCDate(start.getUTCDate()-(days-1));
 return {from:start.toISOString().slice(0,10),to};
}
export function highRiskShare(stats:Statistics):number|null{return stats.reports>0?Math.round(100*(stats.byRisk.HIGH||0)/stats.reports):null;}
export const cantonNames:Record<string,string>={AG:'Aargau',AI:'Appenzell Innerrhoden',AR:'Appenzell Ausserrhoden',BE:'Bern / Berne',BL:'Basel-Landschaft',BS:'Basel-Stadt',FR:'Fribourg / Freiburg',GE:'Genève',GL:'Glarus',GR:'Graubünden / Grigioni / Grischun',JU:'Jura',LU:'Luzern',NE:'Neuchâtel',NW:'Nidwalden',OW:'Obwalden',SG:'St. Gallen',SH:'Schaffhausen',SO:'Solothurn',SZ:'Schwyz',TG:'Thurgau',TI:'Ticino',UR:'Uri',VD:'Vaud',VS:'Valais / Wallis',ZG:'Zug',ZH:'Zürich'};
