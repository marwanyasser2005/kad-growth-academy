import {chromium,staticSite,browserKit,go,assert} from './kit.mjs';
const browser=await chromium.launch(process.env.KAD_TEST_CHROMIUM?{executablePath:process.env.KAD_TEST_CHROMIUM,args:['--no-sandbox']}:{}),site=await staticSite(),problems=[],kit=browserKit(browser,problems);
try{
 for(const language of ['ar','en']){
  const p=await kit.open(site.url,{language,viewport:{width:language==='ar'?360:1366,height:820}});
  await p.route('https://*.supabase.co/**',r=>r.fulfill({status:404,json:{code:'PGRST205'}}));
  await go(p,'/journey');
  for(const path of ['student','graduate','employee']){
   const openPreview=p.locator('[data-action=road-preview]');await p.locator('[data-action=road-preview], [data-form=road-profile]').first().waitFor();if(await openPreview.count())await openPreview.click();
   const form=p.locator('[data-form="road-profile"]');await form.waitFor();assert.equal(await form.locator('[name=division]').isDisabled(),true);
   const choose=(name,value)=>form.locator(`[name=${name}]`).selectOption(value);
   await choose('kind',path==='employee'?'employee':'trainee');
   if(path!=='employee')await choose('education',path);
   if(path==='student')await choose('duration','30');
   assert.equal(await p.locator('#road-duration').isVisible(),path==='student');
   assert.equal(await p.locator('#road-grade').isVisible(),path==='employee');
   assert.equal(await form.locator('option[value=leadership]').count(),path==='employee'?1:0);
   await choose('division','business');await choose('department','bd');await form.locator('option[value=bd_bd-specialist]').waitFor({state:'attached'});
   assert.equal(await form.locator('option[value=bd_department-head]').count(),path==='employee'?1:0);
   if(path==='employee'){
    await choose('job','bd_department-head');await form.locator('[name=grade] option[value=department-manager]').waitFor({state:'attached'});
    assert.equal(await form.locator('[name=grade]').inputValue(),'department-manager');assert.equal(await form.locator('[name=grade] option[value=junior]').count(),0);
   }else{await choose('job','bd_bd-specialist');assert.equal(await form.locator('[name=grade]').isVisible(),false);}
   await choose('division','technology');await form.locator('[name=department] option[value=ai-digital]').waitFor({state:'attached'});
   assert.equal(await form.locator('[name=job]').inputValue(),'');assert.equal(await form.locator('option[value=bd_department-head]').count(),0);
   await choose('department','ai-digital');await choose('job','ai-digital_ai-expert');
   if(path==='employee')await choose('grade','junior');
   await choose('goal','ai');await form.locator('button[type=submit]').click();
   const confirm=p.locator('[data-form=road-confirm]');await confirm.waitFor();
   await p.locator('[data-action=road-edit]').click();await form.waitFor();assert.equal(await form.locator('[name=job]').inputValue(),'ai-digital_ai-expert');
   await form.locator('button[type=submit]').click();await confirm.locator('button[type=submit]').click();await p.locator('#main progress').waitFor();
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
   assert.equal(await p.locator('[data-action=road-done]').count(),0);
   await p.locator('[data-action=road-reset]').click();
  }
  await p.close();
 }
 assert.deepEqual(problems,[]);console.log('Bilingual hierarchical roadmap registration, resets, grade restrictions and review OK');
}finally{await site.close();await browser.close();}
