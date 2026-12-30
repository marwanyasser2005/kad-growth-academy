// Generate real PDFs/PNGs through the same UI/export code as the public academy.
import {chromium,staticSite,browserKit,go,settle,assert,content} from './kit.mjs';
import {mkdir,readFile} from 'node:fs/promises';
const root=process.env.KAD_SAMPLE_DIR||'tmp/certificates',browser=await chromium.launch({executablePath:process.env.KAD_TEST_CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage']}),site=await staticSite(),problems=[],kit=browserKit(browser,problems);
await mkdir(root,{recursive:true});
const auditSvg=async(svg,lang,ref)=>{const audit=await svg.evaluate(e=>{const g=e.querySelector('g[transform^="scale"]'),rtl=e.dataset.certLang==='ar',txt=[...g.querySelectorAll('text')],outside=[],mixed=[],overlap=[],positions={};for(const t of txt){const b=t.getBBox(),r=t.dataset.certRole;if(b.x<20||b.x+b.width>1664||b.y<20||b.y+b.height>1170)outside.push(t.textContent);if(r!=='certificate-id'&&(rtl?/[A-Za-z]/.test(t.textContent):/[\u0600-\u06ff]/.test(t.textContent)))mixed.push(t.textContent);if(r)(positions[r]??=[]).push([b.y,b.y+b.height]);}
const bounds=r=>{const p=positions[r];return p&&[Math.min(...p.map(v=>v[0])),Math.max(...p.map(v=>v[1]))];};
for(const [a,b] of [['heading','subtitle'],['recipient-label','recipient'],['completion-label','program-title'],['program-title','course-list'],['program-title','skills'],['metric-label','metric-value'],['id-label','certificate-id']]){const x=bounds(a),y=bounds(b);if(x&&y&&x[1]>y[0]+2)overlap.push([a,b,x[1]-y[0]]);}
if(bounds('recipient')?.[1]>529)overlap.push('name below divider');if(bounds('program-title')?.[1]>725)overlap.push('title below its area');if(bounds('course-list')?.[1]>814)overlap.push('list below its area');return {outside,mixed,overlap};});assert.deepEqual(audit,{outside:[],mixed:[],overlap:[]},lang+' '+ref);};
try{
 for(const lang of ['ar','en']){
  const page=await kit.open(site.url,{language:lang});
  for(const [kind,ref] of [['Course','lead'],['Track','track.lead'],['Specialization','spec.team-leadership'],['Leadership','leadership']]){
   await go(page,'/certificate/'+ref);await settle(page);
   const svg=page.locator('.cert-sheet svg').first();await svg.waitFor();const info=await svg.textContent();
   assert.equal(await svg.getAttribute('data-cert-lang'),lang);
   await auditSvg(svg,lang,ref);
   assert(info.includes(lang==='en'?'SAMPLE':'نموذج'));assert(!await page.locator('[data-action="cert-pdf"]').count());
   for(const type of ['pdf','png']){
    const [download]=await Promise.all([page.waitForEvent('download'),page.click('[data-action="cert-sample-'+type+'"]')]);
    const target=root+'/KAD_'+kind+'_'+lang.toUpperCase()+'.'+type;await download.saveAs(target);const bytes=await readFile(target);
    assert(bytes.length>5000);assert(type==='pdf'?bytes.subarray(0,4).toString()==='%PDF':bytes.subarray(1,4).toString()==='PNG');
   }
  }
  // Audit the full current catalog, not only the 4 screenshots.
  for(const ref of [...content.academies.map(x=>x.id),...content.tracks.map(x=>'track.'+x.id),...content.specializations.map(x=>'spec.'+x.id)]){
   await go(page,'/certificate/'+ref);await settle(page);await auditSvg(page.locator('.cert-sheet svg').first(),lang,ref);
  }
  await page.close();
  const name=lang==='ar'?'عبد الرحمن محمد أحمد محمود مصطفى السيد إبراهيم عبد العزيز عبدالرحيم حسن':'Alexander Christopher Benjamin Montgomery Samuel Harrison Nathaniel Edward';
  const state={schemaVersion:3,language:lang,profile:{name,department:"",role:"",weeklyGoal:60,sectors:[]},drafts:{'name:ar':'عبد الرحمن محمد أحمد محمود مصطفى السيد إبراهيم عبد العزيز عبدالرحيم حسن','name:en':'Alexander Christopher Benjamin Montgomery Samuel Harrison Nathaniel Edward'},unitProgress:{},tests:{},prefs:{sidebar:"open",textSize:"normal",streak:false,setup:true},notices:{read:['award:onboarding'],off:[]}};
  for(const id of content.academies.find(a=>a.id==='onboarding').modules.flatMap(m=>m.lessons))state.unitProgress[id]={readConfirmed:true,bestScore:100,application:'A practical note for the learning record.',attempts:[],completedAt:'2026-12-01T00:00:00.000Z'};
  state.tests['final:onboarding']={attempts:[],best:92,passedAt:'2026-12-02T00:00:00.000Z'};
  const earned=await kit.open(site.url,{state});await go(earned,'/certificate/onboarding');await settle(earned);await earned.locator('[data-close]').first().click({timeout:1000}).catch(()=>{});await earned.locator('[data-change="cert-sign"]').check();await settle(earned);
  const real=earned.locator('#certificate svg');await auditSvg(real,lang,'earned long name');assert((await real.locator('text[data-cert-role=recipient]').allTextContents()).join(' ').includes(name));await earned.close();
 }
 assert.deepEqual(problems,[]);console.log('CERTIFICATE GALLERY OK: full catalog in both languages, 2 long names, 8 PDFs + 8 PNGs');
}finally{await site.close();await browser.close();}
