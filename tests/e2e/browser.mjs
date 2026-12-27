// End-to-end checks in a real Chromium, against the built page. Run "npm run build" first.
// Needs playwright and, for the accessibility part, axe-core. See .github/workflows/ci.yml.
import {createRequire} from "node:module";
import {mkdtempSync,readFileSync,rmSync} from "node:fs";
import {createServer} from "node:http";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import assert from "node:assert/strict";
import {createTeamServer} from "../../backend/server.mjs";
import {openDatabase} from "../../backend/db.mjs";
import {hashPassword} from "../../backend/security.mjs";
import {academyQuestions,academyUnits} from "../../src/data/academy.mjs";
import {sectors} from "../../src/data/sectors.mjs";

const require=createRequire(import.meta.url),{chromium}=require("playwright");
const PASSWORD="Correct-horse-9!",dataDir=mkdtempSync(join(tmpdir(),"kad-e2e-")),page404={"content-type":"text/plain"};
const {db,close}=openDatabase(dataDir),stamp=new Date().toISOString();
db.prepare("INSERT INTO users(id,email,name,role,password_hash,must_change_password,active,created_at,updated_at) VALUES('admin','admin@test.example','Admin','admin',?,0,1,?,?)").run(await hashPassword(PASSWORD),stamp,stamp);close();
const team=createTeamServer({dataDir});await new Promise(done=>team.server.listen(0,"127.0.0.1",done));
const TEAM=`http://127.0.0.1:${team.server.address().port}`;
const html=readFileSync(resolve("dist/index.html")),fixed=createServer((req,res)=>{if(req.url==="/"){res.writeHead(200,{"content-type":"text/html; charset=utf-8"});res.end(html);}else{res.writeHead(404,page404);res.end("Not found");}});
await new Promise(done=>fixed.listen(0,"127.0.0.1",done));const STATIC=`http://127.0.0.1:${fixed.address().port}`;

const browser=await chromium.launch(),problems=[];
async function open(base,language="en",options={}){
 const context=await browser.newContext({viewport:{width:1360,height:850},reducedMotion:"reduce",...options});context.setDefaultTimeout(6000);
 const page=await context.newPage();page.on("pageerror",error=>problems.push(error.message));
 await page.goto(base);if(await page.locator("[data-action=choose-language]").count())await page.click(`[data-action=choose-language][data-lang=${language}]`);
 await page.waitForSelector("#main h1");return page;
}
const go=async(page,path)=>{await page.evaluate(p=>{location.hash=p;},path);await page.waitForTimeout(120);};
const text=(page,selector)=>page.locator(selector).first().innerText();
const answer=(page,unit,right)=>page.evaluate(([list,count])=>list.forEach(([id,good,bad],i)=>document.querySelector(`#unit-quiz-form [name="${id}"][value="${i<count?good:bad}"]`).closest("label").click()),[academyQuestions[unit].map(q=>[q.id,q.correctId,q.options.find(o=>o.id!==q.correctId).id]),right]);
const saved=(page,key="kad-growth.open.v1")=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||"null"),key);
async function signIn(page,email,password){await go(page,"/team");await page.waitForSelector("#team-email");await page.fill("#team-email",email);await page.fill("#team-password",password);await page.click("#team-login-form button[type=submit]");await page.waitForSelector("[data-action=team-logout]");}

let axe="";try{axe=readFileSync(require.resolve("axe-core/axe.min.js"),"utf8");}catch{console.log("axe-core is not installed: accessibility rules skipped");}
async function accessible(page,where){
 if(!axe)return;if(!await page.evaluate(()=>Boolean(globalThis.axe)))await page.evaluate(axe);
 const found=await page.evaluate(()=>globalThis.axe.run(document,{runOnly:["wcag2a","wcag2aa","wcag21aa","wcag22aa"],resultTypes:["violations"]}).then(r=>r.violations.map(v=>`${v.id} ${v.nodes[0].target}`)));
 assert.deepEqual(found,[],where);
}

const checks={
 async "a learner builds a plan and completes a unit in any order"(){
  const page=await open(STATIC),unit="craft-brief";
  await go(page,"/plan");await page.selectOption("#plan-department","mep");await page.selectOption("#plan-stage","emerging");await page.click("#plan-form button[type=submit]");
  assert.equal(await text(page,"h1"),"MEP Engineering");assert((await page.locator(".plan-item").count())>10);
  await page.locator('[data-skill="mep-s5"][value="1"]').evaluate(el=>el.closest("label").click());assert.match(await text(page,".plan-item"),/self-check/);
  await go(page,`/unit/${unit}`);const draft="On sheet A-101 I asked who uses the entrance and wrote three criteria with the team lead.";
  await page.fill("#unit-application",draft);await page.click("[data-action=language]");assert.equal(await page.inputValue("#unit-application"),draft,"language switch keeps the draft");
  await go(page,"/academy");await go(page,`/unit/${unit}`);await page.reload();await page.waitForSelector("#unit-application");assert.equal(await page.inputValue("#unit-application"),draft,"leaving and reloading keep the draft");
  await page.click("[data-action=language]");await page.click("#unit-application-form button[type=submit]");await page.check("#unit-read");
  await page.click("#unit-quiz-form button[type=submit]");assert.match(await text(page,"#unit-quiz-error"),/Answer all/);
  await answer(page,unit,2);await page.click("#unit-quiz-form button[type=submit]");
  assert.match(await text(page,"#unit-result"),/40%/);assert.equal(await page.locator(".wrong-option").count(),3);assert.equal(await page.locator(".correct-option").count(),2,"answers stay hidden after a first failure");
  await page.click("[data-action=retry-unit-quiz]");await answer(page,unit,4);await page.click("#unit-quiz-form button[type=submit]");
  assert.match(await text(page,".unit-done"),/Unit complete/);assert((await saved(page)).unitProgress[unit].completedAt);
 },
 async "a cleared or damaged browser record is restored"(){
  for(const damage of [null,"{broken"]){
   const page=await open(STATIC);await go(page,"/unit/lead-trust");await page.check("#unit-read");await page.waitForTimeout(700);
   await page.goto("about:blank");await page.goto(STATIC+"/missing");await page.evaluate(value=>value===null?localStorage.removeItem("kad-growth.open.v1"):localStorage.setItem("kad-growth.open.v1",value),damage);
   await page.goto(STATIC);await page.waitForSelector(".sidebar");assert.equal((await saved(page)).unitProgress["lead-trust"].readConfirmed,true);await page.context().close();
  }
 },
 async "reset really deletes, and a backup restores"(){
  const page=await open(STATIC);await go(page,"/unit/lead-trust");await page.check("#unit-read");await go(page,"/settings");
  const [download]=await Promise.all([page.waitForEvent("download"),page.click("[data-action=export-data]")]),file=await download.path();
  await page.click("[data-action=reset-data]");await page.click("#confirm-dialog");await page.waitForTimeout(700);await page.reload();await page.waitForSelector(".sidebar");
  assert.equal((await saved(page)).unitProgress["lead-trust"],undefined);
  await go(page,"/settings");await page.setInputFiles("#import-data",file);await page.click("[data-action=import-replace]");assert.equal((await saved(page)).unitProgress["lead-trust"].readConfirmed,true);
 },
 async "two tabs do not overwrite each other"(){
  const one=await open(STATIC),two=await one.context().newPage();await two.goto(STATIC);await two.waitForSelector(".sidebar");
  await go(one,"/unit/lead-trust");await one.check("#unit-read");await go(two,"/unit/lead-coach");await two.check("#unit-read");await one.close();await two.close({runBeforeUnload:true});
  const three=await two.context().newPage();await three.goto(STATIC);await three.waitForSelector(".sidebar");const progress=(await saved(three)).unitProgress;
  assert(progress["lead-trust"].readConfirmed&&progress["lead-coach"].readConfirmed);
 },
 async "search finds units, sectors and Arabic spelling variants"(){
  const page=await open(STATIC,"ar");
  for(const [query,href] of [["التفاوض","#/unit/connect-negotiate"],["الذكاء الاصطناعي","#/unit/adapt-responsible-ai"],["الاختلاف","#/unit/lead-conflict"],["ادارة","#/unit/lead-conflict"],["مستشفيات","#/sectors/healthcare"],["فندق","#/unit/craft-coordination"],["متاحف","#/sectors/culture"],["RFI","#/unit/craft-site"]]){
   await page.fill("#search-all",query);await page.press("#search-all","Enter");await page.waitForTimeout(120);assert((await page.locator(`main a[href="${href}"]`).count())>0,query);
  }
 },
 async "a static site says that Team mode is not connected"(){
  const page=await open(STATIC);await go(page,"/login");await page.waitForTimeout(300);assert.match(await text(page,"h1"),/not connected/);assert.equal(await page.locator("input[type=password]").count(),0);
 },
 async "sector checks give feedback"(){
  const page=await open(STATIC);await go(page,"/sectors/healthcare");const check=sectors.find(s=>s.id==="healthcare").check;
  await page.evaluate(list=>list.forEach(([id,option])=>document.querySelector(`[name="${id}"][value="${option}"]`).closest("label").click()),check.map(q=>[q.id,q.correctId]));
  await page.click("#sector-form button[type=submit]");assert.match(await text(page,"#sector-check .stage-meta"),/100%/);
 },
 async "Team mode works from account to review"(){
  const admin=await open(TEAM);await signIn(admin,"admin@test.example",PASSWORD);await go(admin,"/team/accounts");
  const add=async(name,email,role,manager)=>{
   await admin.click("[data-action=new-account]");await admin.fill("#account-name",name);await admin.fill("#account-email",email);await admin.selectOption("#account-role",role);await admin.selectOption("#account-department","mep");if(manager)await admin.selectOption("#account-manager",{label:manager});
   await admin.click("#account-form button[type=submit]");const password=await text(admin,".secret-list code");await admin.click(".modal .btn-red");return password;
  };
  const managerTemp=await add("Mona Manager","mona@test.example","manager"),learnerTemp=await add("Omar <b>Learner</b>","omar@test.example","learner","Mona Manager");
  const enter=async(email,temporary)=>{const page=await open(TEAM);await signIn(page,email,temporary);await page.fill("#password-current",temporary);await page.fill("#password-new",PASSWORD);await page.click("#team-password-form button[type=submit]");await page.waitForSelector(".admin-tabs");return page;};
  const manager=await enter("mona@test.example",managerTemp);await go(manager,"/team/members");assert.match(await text(manager,"tbody tr"),/Omar <b>Learner<\/b>/,"names are shown as text");
  await manager.locator('[name=userIds]').check();await manager.locator('[name=unitIds][value="craft-site"]').check();await manager.click("#assign-form button[type=submit]");await manager.waitForSelector("#toast.visible");
  const learner=await enter("omar@test.example",learnerTemp);assert.match(await text(learner,".lesson-row h3"),/Support the site/);
  await go(learner,"/unit/craft-site");await learner.reload();await learner.waitForSelector("#unit-read");await learner.waitForTimeout(400);
  await learner.check("#unit-read");await learner.context().setOffline(true);
  await learner.fill("#unit-application","I answered one RFI with the sheet number, the clause and a clear decision, then logged it.");await learner.click("#unit-application-form button[type=submit]");await learner.waitForTimeout(200);
  assert(Object.values(await learner.evaluate(()=>Object.entries(localStorage).filter(([k])=>k.includes(".account.")).map(([,v])=>JSON.parse(v).teamQueue.length)))[0]>0,"offline work waits");
  await learner.context().setOffline(false);await learner.waitForTimeout(500);await answer(learner,"craft-site",5);await learner.click("#unit-quiz-form button[type=submit]");await learner.waitForTimeout(400);
  const row=team.database.db.prepare("SELECT p.* FROM unit_progress p JOIN users u ON u.id=p.user_id WHERE u.email='omar@test.example' AND unit_id='craft-site'").get();
  assert(row.completed_at,"work done after a reload and offline reaches the server");
  await go(learner,"/team/evidence?unit=craft-site");await learner.fill("#evidence-result","The contractor continued the same day without a call.");await learner.fill("#evidence-nextStep","Use the same three parts for submittal replies.");await learner.click("#evidence-form button[type=submit]");await learner.waitForSelector(".evidence-card");
  await go(manager,"/team/reviews");await manager.fill(".review-form textarea","Clear reference. Add the response time next.");await manager.click(".review-form [value=revise]");await manager.waitForTimeout(400);
  await go(manager,"/team/report");await manager.waitForSelector("[data-action=report-csv]");assert.match(await text(manager,"tbody tr"),/MEP Engineering/);
  await learner.reload();await learner.waitForSelector(".evidence-card .review-line");assert.match(await text(learner,".review-line"),/Changes requested/);
  await go(learner,"/team/accounts");assert.match(await text(learner,"h1"),/not|Not/);
  await learner.context().newPage().then(async second=>{await second.goto(TEAM);await second.waitForTimeout(500);await go(second,"/unit/lead-trust");await second.check("#unit-read");await second.waitForTimeout(400);assert(team.database.db.prepare("SELECT 1 FROM unit_progress p JOIN users u ON u.id=p.user_id WHERE u.email='omar@test.example' AND unit_id='lead-trust' AND read_confirmed=1").get(),"a second tab can save");await second.close();});
  await go(learner,"/team");await learner.click("[data-action=team-logout]");await learner.click("#confirm-dialog");await learner.waitForSelector("#team-email");
  assert.equal(await learner.evaluate(()=>Object.keys(localStorage).filter(k=>k.includes(".account.")).length),0,"a shared device keeps nothing");
  await admin.waitForTimeout(3100);
  for(const [tab,ready] of [["","h2"],["/evidence","#evidence-form"],["/members","#assign-form"],["/reviews",".review-form, .plan-done"],["/report","[data-action=report-csv]"],["/accounts","[data-action=new-account]"]]){await go(admin,`/team${tab}`);await admin.waitForSelector(ready);await accessible(admin,`team${tab}`);}
  await admin.click("[data-action=new-account]");await accessible(admin,"account dialog");await admin.keyboard.press("Escape");
  await go(admin,"/team/audit");await admin.waitForSelector("tbody tr");await accessible(admin,"team/audit");assert((await admin.locator("tbody tr").count())>10);
 },
 async "every page fits, renders and passes automated accessibility checks"(){
  const routes=["/","/plan","/academy","/sectors","/search?q=cost","/library","/leadership","/learn/what-is-leadership","/practice","/practice/case-1","/toolkit","/toolkit/manual","/assessment","/progress","/notes","/capstone","/achievements","/certificate","/profile","/settings","/team","/admin","/admin/content","/admin/questions","/admin/reports","/help","/about","/sources","/privacy","/terms",...["lead","craft"].map(id=>`/academy/${id}`),...sectors.map(s=>`/sectors/${s.id}`),...academyUnits.map(u=>`/unit/${u.id}`)];
  await Promise.all([["ar","light",1360],["en","light",390],["ar","dark",390],["en","dark",1360]].map(async([language,colorScheme,width])=>{
   const page=await open(STATIC,language,{colorScheme,viewport:{width,height:850}});
   for(const route of routes){
    await page.evaluate(r=>{location.hash=r;},route);await page.waitForTimeout(40);const where=`${language} ${colorScheme} ${width} ${route}`;
    assert.equal(await page.locator("main h1").count(),1,`${where}: one main heading`);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)<=1,`${where}: no sideways scrolling`);
    assert(!/undefined|\[object|NaN/.test(await page.locator("main").innerText()),`${where}: no broken text`);
    // Units and sectors share one template each, so rules run on the first of each kind.
if(!/^\/(unit|sectors)\/./.test(route)||["/unit/lead-purpose","/sectors/communities"].includes(route))await accessible(page,where);
   }
  }));
 }
};
const only=process.argv[2]||"";let failed=0;
for(const [name,run] of Object.entries(checks)){
 if(!name.includes(only))continue;const started=Date.now();
 try{await run();console.log(`ok    ${name} (${((Date.now()-started)/1000).toFixed(1)}s)`);}catch(error){failed++;console.log(`FAIL  ${name}\n      ${String(error.message).slice(0,900)}`);}
 await Promise.all(browser.contexts().map(context=>context.close()));
}
if(problems.length){failed++;console.log("FAIL  page errors:\n      "+[...new Set(problems)].join("\n      "));}
await browser.close();fixed.close();await team.close();rmSync(dataDir,{recursive:true,force:true});
process.exit(failed?1:0);
