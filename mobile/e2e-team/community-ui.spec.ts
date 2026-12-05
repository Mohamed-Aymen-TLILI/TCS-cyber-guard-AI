import {test,expect,type Page} from '@playwright/test';
import {dateWindow} from '../src/communityModel';

async function mockCommunity(page:Page,empty=false){
 const calls:string[]=[];
 await page.route('**/api/config',r=>r.fulfill({json:{mode:'demo',emailForwardAddress:''}}));
 await page.route(/\/api\/(statistics|campaigns|alerts)\?/,r=>{
  const url=new URL(r.request().url());calls.push(url.pathname+url.search);
  if(url.pathname==='/api/statistics')return r.fulfill({json:{reports:empty?0:10,campaigns:empty?0:1,byRisk:{HIGH:empty?0:3,MEDIUM:empty?0:4,LOW:empty?0:2,UNKNOWN:empty?0:1},byCanton:empty?{}:{VD:10},synthetic:true,timezone:'Europe/Zurich'}});
  return r.fulfill({json:empty?[]:[{id:'synthetic-campaign',risk:'HIGH',threat:'PAYMENT_REQUEST',reports:3,cantons:['VD'],lastSeen:'2026-12-05T08:00:00Z',synthetic:true}]});
 });return calls;
}
async function start(page:Page){await page.goto('/');await page.getByRole('button',{name:'English',exact:true}).click();await page.getByRole('button',{name:'Check a message',exact:true}).click();}

test('assistance cards explain bank action and open only the official contact resource',async({page,context})=>{
 await context.route('https://www.tcs.ch/**',r=>r.fulfill({contentType:'text/html',body:'<p>Official destination intercepted for test</p>'}));
 await mockCommunity(page);await start(page);await page.getByRole('tab',{name:'Get help',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Digital assistance',exact:true})).toBeVisible();
 await page.screenshot({path:'test-results/new-assistance.png'});
 await page.getByRole('button',{name:'Already made a payment?',exact:true}).click();await expect(page.getByText(/Use your banking app or the number printed on your card/)).toBeVisible();
 await page.getByRole('button',{name:'Learn about scams',exact:true}).click();await expect(page.getByText(/A logo or familiar name/)).toBeVisible();
 await page.getByRole('button',{name:'Find human support',exact:true}).click();await expect(page.getByText(/This prototype does not connect you to an expert/)).toBeVisible();
 const popup=context.waitForEvent('page');await page.getByRole('button',{name:'Open official TCS contacts',exact:true}).click();const official=await popup;await official.waitForLoadState();expect(official.url()).toBe('https://www.tcs.ch/fr/contact-questions/contactcenter.php');await official.close();
});

test('report tab requires analysis and consent, confirms one report then opens its canton',async({page})=>{
 await mockCommunity(page);let reports=0;
 await page.route('**/api/analyze/text',r=>r.fulfill({json:{id:'00000000-0000-4000-8000-000000000002',risk:'HIGH',confidence:.8,source:'DEMO',uncertain:true,threats:['PAYMENT_REQUEST'],recommendations:['DO_NOT_PAY'],similarReports:0,reportable:true}}));
 await page.route('**/api/reports',r=>{reports++;expect(r.request().postDataJSON()).toMatchObject({canton:'VD',consent:true});return r.fulfill({json:{id:'receipt',alreadyReported:false}});});
 await start(page);await page.getByRole('tab',{name:'Report',exact:true}).click();await expect(page.getByText(/Analyze the suspicious content first/)).toBeVisible();
 await page.getByRole('button',{name:'Check a message',exact:true}).click();await page.getByRole('button',{name:'Message',exact:true}).click();await page.getByRole('textbox',{name:'Message',exact:true}).fill('Synthetic payment request https://test.example');
 await page.getByRole('switch',{name:'I agree to this processing',exact:true}).check();await page.getByRole('button',{name:'Analyze securely',exact:true}).click();await expect(page.getByRole('heading',{name:'Very likely a scam',exact:true})).toBeVisible();
 await page.getByRole('tab',{name:'Report',exact:true}).click();await expect(page.getByRole('button',{name:'Report to protect others',exact:true})).toBeDisabled();
 await page.getByRole('button',{name:'No location',exact:true}).click();await page.getByRole('button',{name:'VD',exact:true}).click();
 await page.getByRole('switch',{name:'Share only risk, hashed indicators and optional canton with the community.',exact:true}).check();await page.getByRole('button',{name:'Report to protect others',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Thank you for contributing!',exact:true})).toBeVisible();expect(reports).toBe(1);
 await expect(page.getByText('report recorded',{exact:true})).toBeVisible();await page.screenshot({path:'test-results/new-report-thanks.png'});
 await page.getByRole('button',{name:'See my canton',exact:true}).click();await expect(page.getByText('Vaud',{exact:true})).toBeVisible();
 await page.getByRole('tab',{name:'Report',exact:true}).click();await expect(page.getByRole('heading',{name:'Thank you for contributing!',exact:true})).toBeVisible();expect(reports).toBe(1);
});

test('date canton and risk filters reach all APIs and meter uses returned counts',async({page})=>{
 const calls=await mockCommunity(page);await start(page);await page.getByRole('tab',{name:'Alerts',exact:true}).click();
 await page.getByRole('button',{name:'Indicator & statistics',exact:true}).click();await expect(page.getByText('30%',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Today',exact:true}).click();const today=dateWindow(1);
 await expect.poll(()=>calls.some(u=>u.startsWith('/api/alerts?')&&u.includes('from='+today.from)&&u.includes('to='+today.to))).toBe(true);
 await page.getByRole('button',{name:'30 days',exact:true}).click();
 await page.getByRole('button',{name:'My canton',exact:true}).click();await page.getByRole('button',{name:'Choose a canton',exact:true}).click();await page.getByRole('button',{name:'VD',exact:true}).click();
 await page.getByRole('button',{name:'Very likely a scam',exact:true}).click();
 await expect.poll(()=>calls.some(u=>u.startsWith('/api/statistics?')&&u.includes('canton=VD')&&u.includes('urgency=HIGH')&&u.includes('from='+dateWindow(30).from))).toBe(true);
 const settled=page.waitForResponse(r=>r.url().includes('/api/statistics?')&&r.url().includes('canton=VD')&&!r.url().includes('urgency='));await page.getByRole('button',{name:'All levels',exact:true}).click();await settled;await expect(page.getByText('Connecting to the protection service…',{exact:true})).toHaveCount(0);await expect(page.getByText('30%',{exact:true})).toBeVisible();await page.getByText('30%',{exact:true}).scrollIntoViewIfNeeded();await page.screenshot({path:'test-results/new-community-stats.png'});
 await page.getByRole('button',{name:'Map & alerts',exact:true}).click();await page.getByText('Vaud',{exact:true}).scrollIntoViewIfNeeded();await page.screenshot({path:'test-results/new-canton-map.png'});
 await page.getByRole('button',{name:'See all Switzerland',exact:true}).click();await expect(page.getByRole('button',{name:'All Switzerland',exact:true})).toHaveAttribute('aria-pressed','true');
});

test('no data and failed network never display invented counts or a safety score',async({page})=>{
 await mockCommunity(page,true);await start(page);await page.getByRole('tab',{name:'Alerts',exact:true}).click();await page.getByRole('button',{name:'Indicator & statistics',exact:true}).click();await expect(page.getByText('No reports for these filters.',{exact:true})).toBeVisible();await expect(page.getByRole('progressbar')).toHaveCount(0);
 await page.route('**/api/statistics?**',r=>r.fulfill({status:503,json:{code:'INTERNAL_ERROR'}}));await page.getByRole('button',{name:'Refresh',exact:true}).click();await expect(page.getByRole('alert')).toBeVisible();await expect(page.getByText('Community risk indicator',{exact:true})).toHaveCount(0);
});
