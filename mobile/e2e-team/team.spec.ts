import {test,expect} from '@playwright/test';

test('a phone number alone returns uncertainty instead of an AI error',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'English',exact:true}).click();
 await page.getByRole('button',{name:'Check a message',exact:true}).click();
 await page.getByRole('button',{name:'Number',exact:true}).click();
 await page.getByRole('textbox',{name:'Number',exact:true}).fill('+41 00 000 00 00');
 await page.getByRole('switch',{name:'I agree to this processing',exact:true}).check();
 const response=page.waitForResponse(r=>r.url().endsWith('/api/analyze/phone'));
 await page.getByRole('button',{name:'Analyze securely',exact:true}).click();
 const result=await response;expect(result.status()).toBe(200);
 expect(await result.json()).toMatchObject({risk:'UNKNOWN',source:'APERTUS',uncertain:true});
 await expect(page.getByText('Not enough evidence',{exact:true})).toBeVisible();
 await expect(page.getByText('Apertus analysis',{exact:true})).toBeVisible();
});
test('screenshot is redacted and reviewed before only the edited text reaches Apertus',async({page})=>{
 const analysisRequests:string[]=[];
 page.on('request',r=>{if(r.url().includes('/api/analyze/'))analysisRequests.push(r.url());});
 await page.goto('/');await page.getByRole('button',{name:'English',exact:true}).click();
 await page.getByRole('button',{name:'Check a message',exact:true}).click();
 const pixels=await page.evaluate(()=>{
  const canvas=document.createElement('canvas');canvas.width=1400;canvas.height=400;
  const g=canvas.getContext('2d')!;g.fillStyle='white';g.fillRect(0,0,1400,400);g.fillStyle='black';g.font='44px Arial';
  g.fillText('URGENT: Pay CHF 1.90 to release your parcel.',35,90);
  g.fillText('https://screenshot-demo.example/pay',35,190);
  g.fillText('Contact alice@example.org',35,290);
  return canvas.toDataURL('image/png').split(',')[1]!;
 });
 const chooser=page.waitForEvent('filechooser');await page.getByRole('button',{name:'Screenshot',exact:true}).click();
 await (await chooser).setFiles({name:'screenshot.png',mimeType:'image/png',buffer:Buffer.from(pixels,'base64')});
 await expect(page.getByRole('img',{name:'Image ready for analysis'})).toBeVisible();
 await page.getByRole('switch',{name:'I agree to the server reading this image',exact:true}).check();
 await page.getByRole('button',{name:'Read and mask text',exact:true}).click();
 const editor=page.getByRole('textbox',{name:'Text to review',exact:true});
 await expect(editor).toBeVisible();
 expect(await editor.inputValue()).toContain('[EMAIL]');
 expect(await editor.inputValue()).not.toContain('alice@example.org');
 expect(analysisRequests).toHaveLength(0);
 await expect(page.getByRole('button',{name:'Send reviewed text to Apertus',exact:true})).toBeDisabled();
 await page.screenshot({path:'test-results/team-review-screen.png'});
 const reviewed='Urgent: pay CHF 1.90 at https://reviewed-demo.example to release your parcel.';
 await editor.fill(reviewed);
 await page.getByRole('switch',{name:'I have checked this text and agree to send it to Public AI for Apertus analysis',exact:true}).check();
 const response=page.waitForResponse(r=>r.url().endsWith('/api/analyze/text'));
 await page.getByRole('button',{name:'Send reviewed text to Apertus',exact:true}).click();
 const result=await response;expect(result.status()).toBe(200);expect((await result.json()).source).toBe('APERTUS');
 expect(result.request().postDataJSON()).toEqual({text:reviewed,language:'en',consent:true});
 expect(analysisRequests).toHaveLength(1);
 await expect(page.getByText('Apertus analysis',{exact:true})).toBeVisible();
 await page.screenshot({path:'test-results/team-screenshot-result.png'});
});
test('four independent phone browser sessions can submit text at the same time',async({browser})=>{
 const contexts=await Promise.all(Array.from({length:4},()=>browser.newContext({viewport:{width:390,height:844}})));
 try{await Promise.all(contexts.map(async(context,index)=>{
  const page=await context.newPage();await page.goto(process.env.TEAM_TEST_URL||'http://localhost:8082');
  await page.getByRole('button',{name:'English',exact:true}).click();await page.getByRole('button',{name:'Check a message',exact:true}).click();
  await page.getByRole('button',{name:'Message',exact:true}).click();
  await page.getByRole('textbox',{name:'Message',exact:true}).fill(`Urgent payment requested at https://team-demo-${index}.example/pay. Send your password now.`);
  await page.getByRole('switch',{name:'I agree to this processing',exact:true}).check();
  await page.getByRole('button',{name:'Analyze securely',exact:true}).click();
  await expect(page.getByText('Apertus analysis',{exact:true})).toBeVisible({timeout:70000});
 }));}finally{await Promise.all(contexts.map(c=>c.close()));}
});
test('an unreadable screenshot shows an OCR explanation instead of a connection error',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'English',exact:true}).click();await page.getByRole('button',{name:'Check a message',exact:true}).click();
 const blank=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=400;c.height=300;const g=c.getContext('2d')!;g.fillStyle='white';g.fillRect(0,0,400,300);return c.toDataURL('image/png').split(',')[1]!;});
 const chooser=page.waitForEvent('filechooser');await page.getByRole('button',{name:'Screenshot',exact:true}).click();
 await (await chooser).setFiles({name:'blank.png',mimeType:'image/png',buffer:Buffer.from(blank,'base64')});
 await expect(page.getByRole('img',{name:'Image ready for analysis'})).toBeVisible();
 await page.getByRole('switch',{name:'I agree to the server reading this image',exact:true}).check();
 await page.getByRole('button',{name:'Read and mask text',exact:true}).click();
 await expect(page.getByText('No readable text was found. Crop around the message, use a sharper image, or paste the text.',{exact:true})).toBeVisible({timeout:40000});
});

test('editing resets AI consent; failed analysis preserves edits; discard clears the draft',async({page})=>{
 let analysisCalls=0;
 await page.route('**/api/prepare/image',route=>route.fulfill({json:{text:'Name missed by OCR [EMAIL] [URL domain=discard.example]'}}));
 await page.route('**/api/analyze/text',route=>{analysisCalls++;return route.fulfill({status:503,json:{code:'ANALYSIS_UNAVAILABLE'}});});
 await page.goto('/');await page.getByRole('button',{name:'English',exact:true}).click();await page.getByRole('button',{name:'Check a message',exact:true}).click();
 const png=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=400;c.height=300;return c.toDataURL('image/png').split(',')[1]!;});
 const chooser=page.waitForEvent('filechooser');await page.getByRole('button',{name:'Screenshot',exact:true}).click();
 await (await chooser).setFiles({name:'review.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
 await page.getByRole('switch',{name:'I agree to the server reading this image',exact:true}).check();
 await page.getByRole('button',{name:'Read and mask text',exact:true}).click();
 const editor=page.getByRole('textbox',{name:'Text to review',exact:true});
 const consent=page.getByRole('switch',{name:'I have checked this text and agree to send it to Public AI for Apertus analysis',exact:true});
 const send=page.getByRole('button',{name:'Send reviewed text to Apertus',exact:true});
 await consent.check();await editor.fill('Corrected content with private details removed');
 await expect(consent).not.toBeChecked();await expect(send).toBeDisabled();expect(analysisCalls).toBe(0);
 await consent.check();await send.click();
 await expect(page.getByText('The AI service could not complete the analysis. Retry later; this does not mean the content is safe.',{exact:true})).toBeVisible();
 await expect(editor).toHaveValue('Corrected content with private details removed');
 await expect(page.getByText('No text has been sent to Apertus yet.',{exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'Discard and return home',exact:true}).click();
 await page.getByRole('button',{name:'Message',exact:true}).click();
 await expect(page.getByRole('textbox',{name:'Message',exact:true})).toHaveValue('');
 await expect(page.getByRole('textbox',{name:'Text to review',exact:true})).toHaveCount(0);
 expect(analysisCalls).toBe(1);
});
