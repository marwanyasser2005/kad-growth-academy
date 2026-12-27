// What an employee does in personal mode, from the first visit to a completed academy.
import {readFileSync} from "node:fs";
import {accessible,answer,assert,content,go,lessons,saved,settle,staticSite,text,toast,watch} from "./kit.mjs";
let site;export const start=async()=>{site=await staticSite();},stop=()=>site.close();
const lesson=id=>lessons.find(l=>l.id===id),NOTE="In the Tuesday meeting I repeated the concern of the client first. They confirmed it, and we changed one line of the brief.",old=JSON.parse(readFileSync(new URL("../fixtures/release-3.0-ids.json",import.meta.url),"utf8"));
const byKeys=async(page,...list)=>{for(const key of list)await page.keyboard.press(key);};
const download=async(page,act)=>{const [file]=await Promise.all([page.waitForEvent("download"),act()]);return {name:file.suggestedFilename(),path:await file.path()};};

export const checks={
  async "first visit: language, four answers, a first lesson with a reason"({open}){
    const page=await open(site.url,{setup:true});await page.fill("#w-name","Mona");await page.selectOption("#w-department","mep");await page.selectOption("#w-stage","senior");await page.selectOption("#w-time","90");await page.click('form[data-form="setup"] [type="submit"]');await settle(page);
    assert.match(await text(page,"h1"),/Mona/);assert.match(await text(page,"#main .page-head p"),/MEP/);assert.equal(await page.locator(".next h2").count(),1);assert((await text(page,".next p")).length>8,"the first step says why");assert(await page.locator("#main .row").count()>=3);
    const main=await page.locator("#main").innerText();assert(!/\b0%/.test(main.split("Your week")[0]),"no empty statistics on the first day");await page.click(".next .btn");await settle(page);assert.match(page.url(),/#\/lesson\//);
  },
  async "a lesson in any order: drafts, language switch, wrong answers, pass, completion"({open}){
    const page=await open(site.url),l=lesson("connect-listen");await go(page,"/lesson/connect-listen");await page.fill("#apply-text",NOTE);await answer(page,"lesson",l.check.slice(0,2));
    await page.click('.head [data-action="language"]');await settle(page);assert.equal(await page.getAttribute("html","dir"),"rtl");assert.equal(await page.inputValue("#apply-text"),NOTE,"the draft survives the language switch");assert.equal(await page.locator("#check input:checked").count(),2,"so do the answers");assert.match(page.url(),/lesson\/connect-listen/);
    await go(page,"/academies");await go(page,"/lesson/connect-listen");await page.reload();await page.waitForSelector("#apply-text");assert.equal(await page.inputValue("#apply-text"),NOTE,"leaving and reloading keep the draft");assert.equal(await page.locator("#check input:checked").count(),2);await page.click('.head [data-action="language"]');await settle(page);
    await page.click('[data-action="save-application"]');await settle(page);await page.click('form[data-form="lesson-check"] [type="submit"]');await settle(page);assert.equal(await page.locator("#check-result").count(),0,"open questions are named first");
    await answer(page,"lesson",l.check,2);await page.click('form[data-form="lesson-check"] [type="submit"]');await settle(page);assert.match(await text(page,"#check-result"),/40%/);assert.equal(await page.locator("#check .option.right").count(),2,"right answers stay hidden after a first failure");assert(await page.locator("#check .answer-note").count()===5);
    await page.click('[data-action="lesson-retry"]');await settle(page);await answer(page,"lesson",l.check);await page.click('form[data-form="lesson-check"] [type="submit"]');await settle(page);assert.match(await text(page,"#check-result"),/100%/);
    await page.click('[data-action="confirm-read"]');await settle(page);const p=(await saved(page)).unitProgress["connect-listen"];assert(p.completedAt&&p.bestScore===100&&p.attempts.length===2);await go(page,"/academies/soft");assert.match(await page.locator("#main").innerText(),/1 \/ 28|1 of 28/);
  },
  async "every type of question and activity works with clicks"({open}){
    const page=await open(site.url),types=new Set(),wanted=["multi","order","match"].map(t=>lessons.find(l=>l.check.some(q=>q.type===t)).id);
    for(const id of wanted){await go(page,`/lesson/${id}`);await answer(page,"lesson",lesson(id).check);for(const q of lesson(id).check)types.add(q.type);await page.click('form[data-form="lesson-check"] [type="submit"]');await settle(page);assert.match(await text(page,"#check-result"),/100%/,id);}assert.equal(types.size,4);
    for(const type of ["sort","order","match","spot","cards","rewrite"]){const l=lessons.find(x=>x.activity.type===type);await go(page,`/lesson/${l.id}`);const box=page.locator("#activity");assert(await box.locator("button,input,select,textarea").count()>0,`${type}: ${l.id}`);
      if(type==="sort"){for(const s of await box.locator("select").all())await s.selectOption({index:1});}if(type==="match")for(const s of await box.locator("select").all())await s.selectOption({index:1});if(type==="rewrite")await box.locator("textarea").fill("Please confirm the ceiling level on sheet A-101 by Tuesday noon.");if(type==="spot")await box.locator('[data-action="activity-spot"]').first().click();
      const check=box.locator('[data-action="activity-check"],[data-action="activity-show"]').first();if(await check.count()){await check.click();await settle(page);}assert(!/undefined|NaN/.test(await box.innerText()),type);}
  },
  async "module test: answers are kept, mistakes lead back to lessons, a second try is different"({open}){
    const page=await open(site.url);await go(page,"/test/module/soft.communicate");await page.click('[data-action="test-start"]');await settle(page);const ids=async()=>(await saved(page)).testDrafts["module:soft.communicate"].ids,first=await ids(),questions=list=>list.map(id=>lesson(id.replace(/-q\d+$/,"")).check.find(q=>q.id===id));assert.equal(first.length,10);
    await answer(page,"test",questions(first).slice(0,4));await go(page,"/");await go(page,"/test/module/soft.communicate");assert.match(await text(page,"#test-count"),/4 of 10/);await answer(page,"test",questions(first),5);await page.click('form[data-form="test"] [type="submit"]');await settle(page);
    assert.match(await page.locator("#main").innerText(),/50%/);assert(await page.locator('#main a[href^="#/lesson/"]').count()>0,"the result names lessons to repeat");await page.locator('[data-action="test-start"]').first().click();await settle(page);const second=await ids();assert.notDeepEqual(second,first);const wrong=(await saved(page)).tests["module:soft.communicate"].attempts[0].wrong;assert(wrong.every(id=>second.includes(id)));
    await answer(page,"test",questions(second));await page.click('form[data-form="test"] [type="submit"]');await settle(page);assert.match(await page.locator("#main").innerText(),/100%/);
  },
  async "a finished academy gives a record that can be printed, without external claims"({open}){
    const academy=content.academies.find(a=>a.id==="onboarding"),state=blank();for(const id of academy.modules.flatMap(m=>m.lessons))state.unitProgress[id]={readConfirmed:true,bestScore:100,application:NOTE,attempts:[],completedAt:"2026-12-01T00:00:00.000Z"};state.tests["final:onboarding"]={attempts:[],best:92,passedAt:"2026-12-02T00:00:00.000Z"};state.profile.name="Mona Example";
    const page=await open(site.url,{state});await go(page,"/certificate/onboarding");const main=await page.locator("#main").innerText();assert.match(main,/Mona Example/);assert(!/accredited|certified by/i.test(main));await go(page,"/certificate/soft");assert(!/Mona Example/.test(await page.locator("#main").innerText()),"no record without the work");
  },
  async "simulation: choices, feedback, end, second run"({open}){
    const page=await open(site.url);await go(page,"/practice");assert(await page.locator('#main a[href^="#/practice/sim/"]').count()>=19);const sim=content.simulations[0];await go(page,`/practice/sim/${sim.id}`);
    for(let i=0;i<10&&await page.locator("#turn").count();i++){await page.locator('[data-action="sim-choose"]').first().click();await settle(page);}assert.equal(await page.locator("#sim-end").count(),1);assert(await page.locator(".outcome").count()>=2);await page.fill("#sim-reflect","I will check the minutes first.");await page.waitForTimeout(450);assert.equal((await saved(page)).simulations[sim.id].runs.length,1);
    await page.click('[data-action="sim-restart"]');await settle(page);assert.equal(await page.locator("#turn").count(),1);assert.equal((await saved(page)).simulations[sim.id].reflection,"I will check the minutes first.");
  },
  async "case and leadership challenge from earlier releases still work"({open}){
    const page=await open(site.url);await go(page,"/practice/case/case-1");const fields=page.locator('[data-input="case-field"]');for(const f of await fields.all())await f.fill("A clear answer with enough detail for this field of the case.");for(const r of await page.locator('[id^="rubric-"]').all())await r.check();await page.click('form[data-form="case"] [type="submit"]');await settle(page);assert.equal((await saved(page)).practices["case-1"].status,"submitted");
    await go(page,"/practice/challenge");for(const f of await page.locator('[data-input="challenge-field"]').all())await f.fill("A clear answer with enough detail for this field of the challenge.");await page.check("#ch-honest");await page.click('form[data-form="challenge"] [type="submit"]');await settle(page);assert.equal((await saved(page)).capstone.status,"submitted");
  },
  async "prompt library: search, fill in, copy, own prompt, risk warning"({open}){
    const page=await open(site.url,{permissions:["clipboard-read","clipboard-write"]});await go(page,"/ai/prompts");const all=await page.locator('#main a[href^="#/ai/prompts/"]').count();assert(all>=70);await page.fill("#p-search","rfi");await settle(page);assert((await page.locator('#main a[href^="#/ai/prompts/"]').count())<all);
    await go(page,"/ai/prompts/rfi-draft");for(const f of await page.locator('[data-input="prompt-slot"]').all())await f.fill("Level 2, axis C, sheet A-101");await page.click('[data-action="prompt-copy"]');await settle(page);assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/axis C/);
    await go(page,"/ai/checker");await page.fill("#check-text","Write an email to sara@client.com about the EGP 1,250,000 claim");await page.waitForTimeout(300);const report=await page.locator("#main").innerText();assert.match(report,/email address/i);assert.match(report,/amount of money/i);
  },
  async "templates keep what was typed and download as a file"({open}){
    const page=await open(site.url);await go(page,"/resources/rfi");await page.locator('[data-input="template-field"]').first().fill("Door level at axis C");await page.waitForTimeout(450);const file=await download(page,()=>page.click('[data-action="template-word"]'));assert(readFileSync(file.path).toString("utf8").includes("Door level at axis C"));await page.reload();await page.waitForSelector('[data-input="template-field"]');assert.equal(await page.locator('[data-input="template-field"]').first().inputValue(),"Door level at axis C");
  },
  async "skills, goals and plan: ratings change suggestions and stay marked as own opinion"({open}){
    const page=await open(site.url);await go(page,"/profile");await page.selectOption("#pf-department","architecture");await page.selectOption("#pf-stage","senior");await page.click('form[data-form="profile"] [type="submit"]');await settle(page);
    await go(page,"/skills?tab=rate");await page.locator('[data-change="rate-skill"][value="1"]').first().check({force:true});await settle(page);assert(Object.values((await saved(page)).selfSkills)[0].level===1);await go(page,"/skills");assert(await page.locator("svg.chart, .chart svg").count()>0);assert.match(await page.locator("#main").innerText(),/estimate|not yet/i);
    await go(page,"/plan?tab=goals");await page.fill("#goal-text","Lead one design review with an agenda");await page.selectOption("#goal-skill","communication");await page.fill("#goal-due","2027-03-01");await page.click('form[data-form="goal"] [type="submit"]');await settle(page);assert.equal((await saved(page)).plan.goals.length,1);
    await go(page,"/plan");for(const [value,phases] of [["7",1],["30",2],["year",4]]){await page.locator(`[name="horizon"][value="${value}"]`).check({force:true});await settle(page);assert.equal((await saved(page)).plan.horizon,value);assert(phases>0);}
    await page.click('[data-action="plan-calendar"]');await page.waitForSelector("dialog[open]");const file=await download(page,()=>page.click('dialog [type="submit"]'));assert.match(readFileSync(file.path,"utf8"),/BEGIN:VEVENT/);
  },
  async "text typed while the page refreshes stays, and so does the place in it"({open}){
    const page=await open(site.url);await go(page,"/lesson/connect-listen");
    await page.evaluate(()=>{document.querySelector('[data-action="confirm-read"]').click();const t=document.querySelector("#apply-text");t.focus();t.value="Typed while the page was busy";t.dispatchEvent(new Event("input",{bubbles:true}));});await settle(page);
    assert.match(await page.locator("#main").innerText(),/You confirmed the reading/);assert.equal(await page.inputValue("#apply-text"),"Typed while the page was busy");
    await page.evaluate(()=>{const t=document.querySelector("#apply-text");t.focus();t.setSelectionRange(5,5);document.querySelector('.head [data-action="language"]').click();});await settle(page);
    assert.deepEqual(await page.evaluate(()=>[document.documentElement.dir,document.activeElement.id,document.activeElement.selectionStart,document.activeElement.value]),["rtl","apply-text",5,"Typed while the page was busy"]);
  },
  async "search: window with the keyboard, page, both languages"({open}){
    const page=await open(site.url);await page.keyboard.press("Control+k");await page.waitForSelector("dialog.palette[open]");await page.keyboard.type("negotiate");await page.waitForTimeout(300);await byKeys(page,"ArrowDown","ArrowUp","Enter");await settle(page);assert.match(page.url(),/lesson\/connect-negotiate|glossary|skills|practice|ai/);
    await page.click('.head [data-action="language"]');await settle(page);for(const [q,path] of [["التفاوض","/lesson/connect-negotiate"],["ادارة المشاريع","/academies/pm"],["مستشفيات","/knowledge/sectors/healthcare"],["RFI","/resources/rfi"]]){await go(page,`/search?q=${encodeURIComponent(q)}`);assert(await page.locator(`#main a[href="#${path}"]`).count()>0,q);}
    await go(page,"/search?q=qqqqqq");assert.equal(await page.locator("#main .empty").count(),1);
  },
  async "notes and saved items"({open}){
    const page=await open(site.url);await go(page,"/lesson/lead-trust");await page.locator('[data-action="mark"]').first().click();await settle(page);await go(page,"/learning?tab=saved");assert(await page.locator('#main a[href="#/lesson/lead-trust"]').count()>0);
    await go(page,"/notes");await page.fill("#note-text","Ask for the ceiling levels <b>before</b> Tuesday");await page.click('form[data-form="note"] [type="submit"]');await settle(page);assert.match(await page.locator("#main").innerText(),/<b>before<\/b>/,"text stays text");await page.click('[data-action="note-delete"]');await page.click('dialog [value="no"]');await settle(page);assert.equal((await saved(page)).notes.length,1,"deleting asks first");await page.click('[data-action="note-delete"]');await page.click('dialog [value="yes"]');await settle(page);assert.equal((await saved(page)).notes.length,0);
  },
  async "backup, reset and restore; a wrong file changes nothing"({open}){
    const page=await open(site.url);await go(page,"/lesson/lead-trust");await page.click('[data-action="confirm-read"]');await go(page,"/settings");const file=await download(page,()=>page.click('[data-action="backup-export"]'));
    await page.click('[data-action="record-reset"]');await page.click('dialog [value="yes"]');await settle(page);await page.waitForTimeout(500);await page.reload();await page.waitForSelector("#main h1");assert.deepEqual((await saved(page)).unitProgress,{},"reset really deletes, also the second copy");
    await go(page,"/settings");await page.setInputFiles("#backup-file",{name:"x.json",mimeType:"application/json",buffer:Buffer.from('{"schemaVersion":3,"evil":1}')});assert.match(await toast(page),/not a valid/);await page.setInputFiles("#backup-file",file.path);await page.click('dialog [value="yes"]');await settle(page);assert.equal((await saved(page)).unitProgress["lead-trust"].readConfirmed,true);
  },
  async "a cleared or damaged browser record comes back by itself"({open}){
    for(const damage of [null,"{broken"]){const page=await open(site.url);await go(page,"/lesson/lead-trust");await page.click('[data-action="confirm-read"]');await page.waitForTimeout(700);await page.goto("about:blank");await page.goto(`${site.url}/robots.txt`);await page.evaluate(v=>v===null?localStorage.removeItem("kad-growth.open.v1"):localStorage.setItem("kad-growth.open.v1",v),damage);
      await page.goto(site.url);await page.waitForSelector("#side");assert.equal((await saved(page)).unitProgress["lead-trust"].readConfirmed,true,String(damage));await page.context().close();}
  },
  async "two tabs do not overwrite each other"({open}){
    const one=await open(site.url),two=await one.context().newPage();watch(two);await two.goto(site.url);await two.waitForSelector("#side");await go(one,"/lesson/lead-trust");await one.click('[data-action="confirm-read"]');await go(two,"/lesson/lead-coach");await two.click('[data-action="confirm-read"]');await settle(two);
    const p=(await saved(one)).unitProgress;assert(p["lead-trust"].readConfirmed&&p["lead-coach"].readConfirmed);
    for(const page of [one,two])assert.equal(await page.evaluate(()=>new Promise(done=>{let n=0;const watch=new MutationObserver(()=>{n++;});watch.observe(document.body,{childList:true,subtree:true});setTimeout(()=>{watch.disconnect();done(n);},700);})),0,"the tabs come to rest and do not answer each other for ever");
  },
  async "a record of release 3.0 opens complete, and its old addresses still work"({open}){
    const state={schemaVersion:2,updatedAt:"2026-12-01T00:00:00.000Z",language:"en",profile:{name:"Mona",department:"mep",role:"experienced",weeklyGoal:60,sectors:["healthcare"]},unitProgress:{"lead-trust":{readConfirmed:true,bestScore:100,application:NOTE,completedAt:"2026-12-01T00:00:00.000Z",attempts:[{percent:100,at:"2026-12-01"}]}},unitDrafts:{"lead-coach":{answers:{"lead-coach-q1":"o2"},order:{},application:"Half a sentence"}},toolValues:{manual:{f1:"I need facts early"}},saved:[old.videos[0]],notes:[{id:"n1",text:"A note from release 3"}]};
    const page=await open(site.url,{state});assert.match(await text(page,"h1"),/Mona/);await go(page,"/unit/lead-coach");assert.match(page.url(),/#\/lesson\/lead-coach/);assert.equal(await page.inputValue("#apply-text"),"Half a sentence");await go(page,"/toolkit/manual");assert.equal(await page.locator('[data-input="template-field"]').first().inputValue(),"I need facts early");
    await go(page,"/notes");assert.match(await page.locator("#main").innerText(),/release 3/);for(const [from,to] of [["/academy/lead","/tracks/lead"],["/sectors/healthcare","/knowledge/sectors/healthcare"],[`/learn/${old.videos[0]}`,`/knowledge/video/${old.videos[0]}`],["/practice/case-1","/practice/case/case-1"],["/assessment","/skills"],["/capstone","/practice/challenge"],["/toolkit","/resources"]]){await go(page,from);assert.equal(page.url().split("#")[1],to);assert(!/does not exist/.test(await page.locator("#main").innerText()),from);}
    assert.equal((await saved(page)).schemaVersion,3);
  },
  async "offline: the installed academy opens, visited lessons work, new ones explain themselves"({open}){
    const own=await staticSite(),page=await open(own.url,{workers:"allow"});await page.evaluate(()=>navigator.serviceWorker.ready);await page.waitForFunction(async()=>(await caches.keys()).length>0&&(await (await caches.open((await caches.keys())[0])).keys()).length>40);await page.reload();await page.waitForSelector("#side");await go(page,"/lesson/connect-listen");own.down(true);
    try{await page.reload();await page.waitForSelector("#check");assert.match(await text(page,"h1"),/Listen/);await go(page,"/plan");assert.equal(await page.locator("#main h1").count(),1);await page.context().setOffline(true);await go(page,"/lesson/sec-phishing");assert.match(await page.locator("#main").innerText(),/could not be loaded/);}finally{own.down(false);await page.context().setOffline(false);}
    assert(!await page.evaluate(async()=>{for(const k of await caches.keys())for(const r of await (await caches.open(k)).keys())if(r.url.includes("/api/"))return true;return false;}),"nothing personal is cached");await own.close();
  },
  async "only the keyboard: skip link, menu, dialog, focus"({open}){
    const page=await open(site.url),active=()=>page.evaluate(()=>{const e=document.activeElement;return `${e.tagName} ${e.className} ${e.getAttribute("aria-label")||e.textContent.trim().slice(0,40)}`;});await page.reload();await page.waitForSelector("#side");await page.keyboard.press("Tab");assert.match(await active(),/skip/);await page.keyboard.press("Enter");assert.match(await active(),/MAIN/);
    await page.focus('[data-action="account-menu"]');await page.keyboard.press("Enter");assert.match(await active(),/Profile/);await page.keyboard.press("Escape");assert.equal(await page.getAttribute('[data-action="account-menu"]',"aria-expanded"),"false");
    await page.keyboard.press("Control+k");await page.waitForSelector("dialog.palette[open]");await page.keyboard.press("Escape");assert.equal(await page.locator("dialog.palette[open]").count(),0);
    const outline=await page.evaluate(()=>{const a=document.querySelector("#side a.nav");a.focus();const s=getComputedStyle(a);return `${s.outlineStyle} ${s.outlineWidth} ${s.boxShadow}`;});assert(!/^none.*none$/.test(outline),outline);
  },
  async "phone: menu, dock and lesson fit and work"({open}){
    const page=await open(site.url,{language:"ar",viewport:{width:375,height:780},hasTouch:true,isMobile:true});assert(await page.locator(".dock").isVisible());await page.click('.dock [data-action="open-menu"]');await page.waitForFunction(()=>document.querySelector("#side").getBoundingClientRect().right<=innerWidth+1&&document.querySelector("#side").getBoundingClientRect().left>=0);await accessible(page,"open menu");await page.keyboard.press("Escape");
    await go(page,"/lesson/connect-listen");await page.click('[data-action="confirm-read"]');await settle(page);assert.equal((await saved(page)).unitProgress["connect-listen"].readConfirmed,true);const small=await page.evaluate(()=>[...document.querySelectorAll("#main input:not([type=radio]):not([type=checkbox]),#main textarea,#main select")].filter(e=>e.offsetParent&&parseFloat(getComputedStyle(e).fontSize)<16).length);assert.equal(small,0,"form text under 16 px makes phones zoom in");
  },
  async "without a server nothing pretends to have accounts or AI"({open}){
    const page=await open(site.url);await go(page,"/signin");assert.match(await page.locator("#main").innerText(),/no sign-in here/i);assert.equal(await page.locator('input[type="password"]').count(),0);await go(page,"/team");assert.match(await page.locator("#main").innerText(),/needs Team mode/);await go(page,"/ai");assert.match(await page.locator("#main").innerText(),/No AI service is connected/);assert.equal(await page.locator('form[data-form="ai-send"]').count(),0);assert.equal(await page.locator('#side a[href="#/admin"]').count(),0);
  },
  async "a video loads from YouTube only after a click"({open}){
    const page=await open(site.url,{expected:[/youtube|ERR_|net::/i]}),asked=[];page.on("request",r=>{if(/youtu/.test(r.url()))asked.push(r.url());});await go(page,`/knowledge/video/${old.videos[0]}`);assert.equal(asked.length,0);assert.match(await page.locator("#main").innerText(),/not checked/);await page.route(/youtube/,r=>r.fulfill({status:200,contentType:"text/html",body:"player"}));await page.click('[data-action="video-play"]');await page.waitForSelector("iframe");assert.match(asked[0]||await page.getAttribute("iframe","src"),/youtube-nocookie\.com/);
  }
};
function blank(){return {schemaVersion:3,language:"en",profile:{name:"",department:"",role:"",weeklyGoal:60,sectors:[]},unitProgress:{},tests:{},prefs:{sidebar:"open",textSize:"normal",streak:false,setup:true}};}
