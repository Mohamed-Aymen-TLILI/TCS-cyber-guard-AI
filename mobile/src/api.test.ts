import {test} from 'node:test';
import assert from 'node:assert/strict';
import {analyze,validDates,request,resolveApiBase} from './api';
import {errorTranslations,errorCode} from './errors';
import {dictionaries} from './i18n';
test('mobile posts consent and language and receives analysis contract',async()=>{
  const original=global.fetch;
  global.fetch=async (url,options)=>{
    assert.match(String(url),/\/api\/analyze\/text$/);
    assert.deepEqual(JSON.parse(String(options?.body)),{text:'Urgent payment',language:'fr',consent:true});
    return new Response(JSON.stringify({id:'id',risk:'HIGH',source:'APERTUS',recommendations:['DO_NOT_PAY'],threats:['PAYMENT_REQUEST'],confidence:0.8,uncertain:true,similarReports:0,reportable:false}));
  };
  try {const result=await analyze('Urgent payment','fr');assert.equal(result.risk,'HIGH');assert.equal(result.uncertain,true);}finally{global.fetch=original;}
});
test('team build resolves to the host used by each phone',()=>{assert.equal(resolveApiBase('same-origin','http://172.20.10.2:8082'),'http://172.20.10.2:8082');});
test('OCR errors keep their specific cause',async()=>{
 const original=global.fetch;global.fetch=async()=>new Response(JSON.stringify({code:'NO_TEXT_FOUND'}),{status:422});
 try{await assert.rejects(request('/api/analyze/image'),/NO_TEXT_FOUND/);}finally{global.fetch=original;}
});
test('network errors are distinguishable from image errors',async()=>{
 const original=global.fetch;global.fetch=async()=>{throw new TypeError('fetch failed');};
 try{await assert.rejects(request('/api/config'),/NETWORK_ERROR/);}finally{global.fetch=original;}
 assert.equal(errorCode(new Error('Unexpected file path')),'error');
});
test('all five languages contain each actionable error',()=>{for(const errors of Object.values(errorTranslations))assert.deepEqual(Object.keys(errors).sort(),Object.keys(errorTranslations.en).sort());});
test('date filters reject invalid and reversed calendar dates',()=>{assert.equal(validDates('2026-02-30','2026-03-01'),false);assert.equal(validDates('2026-12-04','2026-12-01'),false);assert.equal(validDates('2026-12-01','2026-12-04'),true);});
test('all five languages translate the complete interface',()=>{for(const dictionary of Object.values(dictionaries)){assert.deepEqual(Object.keys(dictionary).sort(),Object.keys(dictionaries.en).sort());assert.ok(Object.values(dictionary).every(v=>v.length>0));}});
test('upstream failures are not displayed as low risk',async()=>{
  const original=global.fetch;global.fetch=async()=>new Response(JSON.stringify({code:'ANALYSIS_UNAVAILABLE'}),{status:503});
  try {await assert.rejects(analyze('hello','en'),/ANALYSIS_UNAVAILABLE/);}finally{global.fetch=original;}
});
