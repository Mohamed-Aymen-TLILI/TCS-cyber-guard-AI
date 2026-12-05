import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dateWindow,highRiskShare,cantonNames} from './communityModel';
import {CANTONS,Statistics} from './api';
import {officialResources} from './officialResources';

test('date presets are inclusive Zurich calendar days across midnight and daylight saving',()=>{
 assert.deepEqual(dateWindow(1,new Date('2026-12-04T23:30:00Z')),{from:'2026-12-05',to:'2026-12-05'});
 assert.deepEqual(dateWindow(7,new Date('2026-03-29T22:30:00Z')),{from:'2026-03-24',to:'2026-03-30'});
 assert.deepEqual(dateWindow(30,new Date('2026-12-05T12:00:00Z')),{from:'2026-11-06',to:'2026-12-05'});
});
test('community meter uses actual high-risk share and no score when no reports exist',()=>{
 const stats:Statistics={reports:10,campaigns:1,byRisk:{HIGH:3,MEDIUM:4,LOW:2,UNKNOWN:1},byCanton:{},synthetic:false,timezone:'Europe/Zurich'};
 assert.equal(highRiskShare(stats),30);assert.equal(highRiskShare({...stats,reports:0,byRisk:{HIGH:0,MEDIUM:0,LOW:0,UNKNOWN:0}}),null);
 assert.deepEqual(Object.keys(cantonNames).sort(),[...CANTONS].sort());
});
test('external assistance destinations are a fixed official HTTPS allowlist',()=>{
 for(const value of Object.values(officialResources)){const url=new URL(value);assert.equal(url.protocol,'https:');assert.ok(['www.tcs.ch','www.bacs.admin.ch'].includes(url.hostname));assert.equal(url.search,'');}
});
