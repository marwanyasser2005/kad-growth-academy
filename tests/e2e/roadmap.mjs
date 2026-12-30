import {chromium,staticSite,browserKit,go,assert} from "./kit.mjs";
const browser=await chromium.launch(process.env.KAD_TEST_CHROMIUM?{executablePath:process.env.KAD_TEST_CHROMIUM,args:["--no-sandbox"]}:{}),site=await staticSite(),problems=[],kit=browserKit(browser,problems);
try{
 for(const language of ["ar","en"]){
  const p=await kit.open(site.url,{language,expected:[new RegExp("404 GET /rest/v1/kad_journeys$")],viewport:{width:language==="ar"?360:1366,height:820}});
  await p.route("https://*.supabase.co/**",r=>r.fulfill({status:404,json:{code:"PGRST205"}}));
  await go(p,"/journey");
  for(const path of ["student","graduate","employee"]){
   const form=p.locator('[data-form="road-profile"]');
   await form.waitFor();
   if(path==="employee")await form.locator("[name=kind]").selectOption("employee");
   else await form.locator("[name=education]").selectOption(path);
   assert.equal(await p.locator("#road-days").isVisible(),path==="student");
   assert.equal(await p.locator("#road-grade").isVisible(),path==="employee");
   await form.locator("[name=job]").selectOption("ai-digital_ai-expert");
   await form.locator("button").click();await p.locator("#main progress").waitFor();
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
   assert.equal(await p.locator('[data-action="road-done"]').count(),0);
   await p.locator('[data-action="road-reset"]').click();
  }
  await p.close();
 }
 assert.deepEqual(problems,[]);console.log("Roadmap previews OK");
}finally{await site.close();await browser.close();}
