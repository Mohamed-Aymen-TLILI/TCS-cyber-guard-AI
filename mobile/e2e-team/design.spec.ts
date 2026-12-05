import {test,expect} from '@playwright/test';

test('welcome offers all five languages and leads to the content choices',async({page})=>{
 await page.route('**/api/config',r=>r.fulfill({json:{mode:'live',emailForwardAddress:''}}));
 await page.goto('/');
 const languages=[['Français','Un message étrange ?'],['English','A strange message?'],['Deutsch','Eine seltsame Nachricht?'],['Italiano','Un messaggio strano?'],['Rumantsch','In messadi curius?']];
 for(const [language,title] of languages){await page.getByRole('button',{name:language!,exact:true}).click();await expect(page.getByRole('heading',{name:title!,exact:true})).toBeVisible();}
 await page.getByRole('button',{name:'Français',exact:true}).click();
 await page.screenshot({path:'test-results/vigie-welcome-fr.png'});
 await page.getByRole('button',{name:'Vérifier un message',exact:true}).click();
 for(const label of ['Capture','Message','Lien','Transférer un email','Numéro','Prendre une photo'])await expect(page.getByRole('button',{name:label,exact:true})).toBeVisible();
 await page.screenshot({path:'test-results/vigie-choices-fr.png'});
 await page.getByRole('button',{name:'Transférer un email',exact:true}).click();
 await expect(page.getByText('Le transfert d’email n’est pas configuré. Collez le texte de l’email.',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Coller le texte de l’email',exact:true}).click();
 await expect(page.getByRole('textbox',{name:'Message',exact:true})).toBeVisible();
});

for(const [risk,label] of [['HIGH','Very likely a scam'],['MEDIUM','Use caution'],['LOW','Few suspicious signals'],['UNKNOWN','Not enough evidence']]){
 test(`result uses the ${risk} assessment and reporting stays opt-in`,async({page})=>{
  let reports=0;
  await page.route('**/api/config',r=>r.fulfill({json:{mode:'live',emailForwardAddress:''}}));
  await page.route('**/api/analyze/text',r=>r.fulfill({json:{id:'00000000-0000-4000-8000-000000000001',risk,confidence:risk==='UNKNOWN'?0.2:0.7,source:'DEMO',uncertain:true,threats:[risk==='HIGH'?'PAYMENT_REQUEST':'INSUFFICIENT_CONTEXT'],recommendations:[risk==='HIGH'?'DO_NOT_PAY':'VERIFY_OFFICIAL_CHANNEL'],similarReports:risk==='HIGH'?3:0,reportable:true}}));
  await page.route('**/api/reports',r=>{reports++;expect(r.request().postDataJSON().consent).toBe(true);return r.fulfill({json:{id:'report'}});});
  await page.goto('/');await page.getByRole('button',{name:'English',exact:true}).click();
  await page.getByRole('button',{name:'Check a message',exact:true}).click();await page.getByRole('button',{name:'Message',exact:true}).click();
  await page.getByRole('textbox',{name:'Message',exact:true}).fill('Example message for interface testing.');
  await page.getByRole('switch',{name:'I agree to this processing',exact:true}).check();await page.getByRole('button',{name:'Analyze securely',exact:true}).click();
  await expect(page.getByRole('heading',{name:label!,exact:true})).toBeVisible();
  await expect(page.getByText('An assessment, not a certainty.',{exact:true})).toBeVisible();
  if(risk!=='HIGH')await expect(page.getByText('No similar community reports yet.',{exact:true})).toBeVisible();
  if(risk==='HIGH')await expect(page.getByTestId('analysis-result')).toHaveCSS('background-color','rgb(185, 35, 24)');
  if(risk==='HIGH')await page.screenshot({path:'test-results/vigie-result-demo.png'});
  await page.getByRole('button',{name:'Why this result?',exact:true}).click();await expect(page.getByText('Detected signals',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Report to protect others',exact:true}).click();
  expect(reports).toBe(0);await expect(page.getByRole('button',{name:'Report to protect others',exact:true})).toBeDisabled();
  await page.getByRole('switch',{name:'Share only risk, hashed indicators and optional canton with the community.',exact:true}).check();
  await page.getByRole('button',{name:'Report to protect others',exact:true}).click();await expect(page.getByText('Thank you. Your report was recorded.',{exact:true})).toBeVisible();expect(reports).toBe(1);
 });
}
