// Explicit smoke test for internal mode and certificate samples.
import {startTeam,PASSWORD} from '../helpers/team.mjs';
import {chromium,browserKit,go,settle,assert,staticSite} from './kit.mjs';
const browser=await chromium.launch({executablePath:process.env.KAD_TEST_CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const problems=[],kit=browserKit(browser,problems);process.env.KAD_STAFF='local';const t=await startTeam(),site=await staticSite();
try{
 const hr=await kit.open(t.base,{user:'hr',password:PASSWORD});await go(hr,'/positions');
 await hr.selectOption('#job-person','employee');await settle(hr);await hr.selectOption('#job-group','ai-digital');await settle(hr);await hr.selectOption('#job','ai-digital_ai-expert');await hr.selectOption('#job-grade','junior');await hr.click('[data-action="view-job"]');await settle(hr);
 assert.equal((await t.as.employee.get('/api/me')).data.user.pathway.job,'ai-digital_ai-expert');
 await hr.locator('[data-change="job-custom"]').check();await settle(hr);
 await hr.locator('[data-change="job-course"][value="practice"]').check();await settle(hr);
 await hr.click('[data-action="view-job"]');await settle(hr);assert((await t.as.employee.get('/api/me')).data.user.pathway.courses.includes('practice'));
 await hr.locator('[data-change="job-custom"]').uncheck();await settle(hr);await hr.click('[data-action="view-job"]');await settle(hr);assert(!(await t.as.employee.get('/api/me')).data.user.pathway.courses.includes('practice'));
 const emp=await kit.open(t.base,{user:'employee',password:PASSWORD});await go(emp,'/positions');await emp.waitForSelector('a[href="#/lesson/ai-accountability"]');await go(emp,'/lesson/ai-what');await emp.waitForSelector('#main h1');assert.match(await emp.locator('#main h1').innerText(),/What AI/);
 await go(emp,'/lesson/craft-brief');assert.match(await emp.locator('#main h1').innerText(),/Your role/);
 if(process.env.KAD_SAMPLE_DIR){
  for(const lang of ['en','ar']){
   const p=await kit.open(site.url,{language:lang});await go(p,'/certificate/spec.career-launch');await p.locator('.cert-sheet svg').first().screenshot({path:process.env.KAD_SAMPLE_DIR+'/KAD_Certificate_Sample_'+lang.toUpperCase()+'.png'});await p.close();
  }
 }
 console.log('STAFF SMOKE OK',problems);
}finally{await site.close();await t.stop();await browser.close();}
