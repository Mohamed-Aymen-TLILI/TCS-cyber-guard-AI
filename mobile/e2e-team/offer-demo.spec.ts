import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
const token=readFileSync('../.env','utf8').match(/^TEAM_LIBRARY_TOKEN=(.+)$/m)?.[1]?.trim();
test('synthetic gift demo evaluates with Apertus without public reports',async({page,request})=>{
 test.skip(!token,'Local team token required');
 let id:string|undefined;let publicWrites=0;
 const headers={'X-Team-Token':token!};
 page.on('request',r=>{if(r.method()==='POST'&&/\/api\/(reports|analyze\/)/.test(r.url()))publicWrites++;});
 try{
  await page.goto('/');await page.getByRole('button',{name:'English',exact:true}).click();
  await page.getByRole('button',{name:'Check a message',exact:true}).click();
  await page.getByRole('button',{name:'Demo: fake TCS offer',exact:true}).click();
  await expect(page.getByText(/Payment, deadline and security-code requests were added/)).toBeVisible();
  await page.getByRole('button',{name:'Evaluate in team tests',exact:true}).click();
  await page.getByRole('textbox',{name:'Team access code',exact:true}).fill(token!);
  await page.getByRole('button',{name:'Open team library',exact:true}).click();
  expect(await page.getByRole('textbox',{name:'Reviewed example text',exact:true}).inputValue()).toContain('EXEMPLE SYNTHÉTIQUE');
  await expect(page.getByRole('button',{name:'Save example',exact:true})).toBeDisabled();
  await page.getByRole('switch',{name:'I removed private details and agree to sharing this text with the team for 30 days',exact:true}).check();
  const saved=page.waitForResponse(r=>r.url().endsWith('/api/tests/examples'));
  await page.getByRole('button',{name:'Save example',exact:true}).click();
  const example=await(await saved).json();id=example.id;expect(example.origin).toBe('SYNTHETIC');expect(example.expected).toBe('SCAM');
  await page.getByRole('switch',{name:'I reviewed this saved text and agree to sending it to Public AI for this test',exact:true}).check();
  const evaluated=page.waitForResponse(r=>r.url().endsWith('/api/tests/evaluate'));
  await page.getByRole('button',{name:'Evaluate this example',exact:true}).click();
  const run=await(await evaluated).json();expect(run.source).toBe('APERTUS');expect(run.errorCode).toBeNull();
  console.log('Synthetic gift demo actual Apertus risk:',run.risk);
  const verdict=page.getByText(/Latest test: APERTUS/);await expect(verdict).toBeVisible();
  if(run.risk==='HIGH')await expect(verdict.locator('..')).toHaveCSS('background-color','rgb(185, 35, 24)');
  expect(publicWrites).toBe(0);
 }finally{if(id)await request.post('/api/tests/delete',{headers,data:{id,consent:true}});}
});
