// KAD Mentor: fixed rules that know their limits, a search with rights, and an AI service that is asked only on request.
import test,{after,before} from "node:test";
import assert from "node:assert/strict";
import {REPLY,SITUATIONS,checkEmail,checkReply,coachingPlan,intent,needsPerson} from "../src/core/mentor.mjs";
import {mask} from "../src/core/prompt-check.mjs";
import {aiConfig} from "../backend/lib/ai.mjs";
import {mockAi} from "./helpers/mocks.mjs";
import {startTeam} from "./helpers/team.mjs";
let t,mock,e,x,hr;before(async()=>{mock=await mockAi();t=await startTeam({ai:aiConfig({KAD_AI_PROVIDER:"openai-compatible",KAD_AI_MODEL:"m",KAD_AI_BASE_URL:`${mock.url}/v1`,KAD_AI_LABEL:"Test"})});({employee:e,outsider:x,hr}=t.as);});after(async()=>{await t.stop();await mock.close();});

test("every strong example passes its own rules in both languages, and a poor answer does not",()=>{
  const talks=t.library.base.talks;assert.equal(talks.length,8);for(const k of ["client","feedback","negotiation","objection"])assert.equal(talks.filter(q=>q.kind===k).length,2);
  for(const q of talks)for(const [i,turn] of q.turns.entries())for(const l of ["en","ar"]){const r=checkReply(turn.model[l],turn.want);assert.equal(r.found,r.total,`${q.id} turn ${i+1} ${l}: ${r.points.filter(p=>!p.ok).map(p=>p.id)}`);assert(!r.long);assert.deepEqual(r.risks,[]);}
  for(const poor of ["No.","You always do that, it is your fault.","أنت دائمًا هكذا"])for(const q of talks)for(const turn of q.turns)assert(checkReply(poor,turn.want).found<turn.want.length,`${q.id}: ${poor}`);assert.equal(checkReply("",["question"]).found,0);
});
test("each rule fires on its own sign and stays quiet otherwise",()=>{
  const cases={question:["ما الموعد المناسب لك؟","سأرسل الملف"],date:["نلتقي يوم الثلاثاء القادم","نلتقي قريبًا إن شاء الله"],reason:["لأن الموقع ينتظر الرسم","الموقع ينتظر الرسم الآن"],limit:["لا أستطيع تأكيد السعر الآن","السعر مناسب جدًا لك"],noblame:["تأخر الملف مرتين هذا الشهر","أنت دائمًا متأخر في الملفات"],owner:["سأرسل لك الملف بنفسي","الملف جاهز الآن هنا"]};
  for(const [id,[yes,no]] of Object.entries(cases)){assert(REPLY[id].test(yes),`${id}: ${yes}`);assert(!REPLY[id].test(no),`${id}: ${no}`);}
});
test("an email: what is there, what is missing, vague words and private data",()=>{
  const ok=id=>r=>r.points.find(p=>p.id===id).ok,good=checkEmail("Subject: Areas of rooms 1.14 and 1.15, needed by Tuesday\nGood morning,\nplease send the areas of rooms 1.14 and 1.15 by Tuesday, 10 am, because the ventilation is sized on that day.");assert.equal(good.points.every(p=>p.ok),true,good.points.filter(p=>!p.ok).map(p=>p.id).join());
  const bad=checkEmail("Hi, as you know there were various things. The plan is old. It is always the same with your team. Write to me at someone@example.com asap.");for(const id of ["subject","date","noblame"])assert.equal(ok(id)(bad),false,id);assert(bad.vague.includes("asap"));assert.equal(bad.risks[0].id,"email");
  const arabic=checkEmail("الموضوع: مساحات غرف العيادة قبل الثلاثاء\nصباح الخير، أرجو إرسال المساحات قبل يوم الثلاثاء لأن الحساب ينتظرها.");assert.equal(arabic.points.every(p=>p.ok),true,arabic.points.filter(p=>!p.ok).map(p=>p.id).join());assert.equal(checkEmail("  ").empty,true);
});
test("what somebody wants, and what only a responsible person may decide",()=>{
  for(const [q,want] of [["راجع الإيميل ده","email"],["حضّر اجتماع عميل","talk"],["ماذا أتعلم بعد ذلك","next"],["مساري المهني","career"],["what should I learn next","next"],["what is an RFI",""]])assert.equal(intent(q),want,q);
  for(const [q,who] of [["ينفع أشيل عمود من الدور الأرضي؟","structure"],["Is this beam safe?","structure"],["هل أفصل الموظف ده؟","people"],["Should I promote him","people"],["Is the contract valid?","contract"],["How do I check a beam schedule",""],["ما هي ترقية البرنامج",""]])assert.equal(needsPerson(q),who,q);
  for(const s of Object.keys(SITUATIONS)){const p=coachingPlan({situation:s,skill:{en:"Listening",ar:"الاستماع"},behaviors:[{en:"Repeats",ar:"يعيد"}]});assert.equal(p.reduce((n,i)=>n+i.minutes,0),15);}assert.equal(coachingPlan({situation:"none",skill:null}),null);
});
test("private data is masked",()=>{const m=mask("Write to a@example.com or 0100 123 4567, password: Secret1, a@example.com again");assert.deepEqual(m.found.sort(),["email","password","phone"]);assert(!/a@example|0100|Secret1/.test(m.text));assert.equal(mask("Beam B-12 is 600 mm deep.").text,"Beam B-12 is 600 mm deep.");});

const ask=(c,question,extra={})=>c.post("/api/mentor/ask",{question,language:"en",...extra}),article=async(title,audience=[],publish=true)=>{const {id}=(await hr.post("/api/knowledge",{title,summary:"About the shaft key procedure of the office.",body:"The shaft key hangs in the archive. Sign the list before you take the shaft key.\n\nReturn it on the same day.",category:"procedure",language:"en",tags:["shaft key"],audience})).data;if(publish)for(const [c,status] of [[hr,"review"],[t.as.reviewer,"approved"],[t.as.reviewer,"published"]])assert.equal((await c.post(`/api/knowledge/${id}/status`,{status})).status,200);return id;};
test("the search respects rights and names version and approval; drafts stay out for everybody",async()=>{
  const open=await article("Shaft key: where it is"),closed=await article("Shaft key for architects",["architecture"]),draft=await article("Shaft key draft, not ready",[],false);
  const mine=(await ask(e,"shaft key")).data,other=(await ask(x,"shaft key")).data,ids=r=>r.sources.map(s=>s.path.split("/").at(-1));assert(ids(mine).includes(open)&&ids(mine).includes(closed));assert(ids(other).includes(open)&&!ids(other).includes(closed));for(const c of [e,x,hr])assert(!ids((await ask(c,"shaft key")).data).includes(draft));
  const s=mine.sources.find(q=>q.path.endsWith(open));assert.deepEqual([s.version,s.approved,s.kind],[1,true,"article"]);assert.match(s.date,/^\d{4}-/);assert.match(s.text,/Sign the list/);const lesson=(await ask(e,"how to write an RFI")).data.sources.find(q=>q.kind==="lesson");assert.equal(lesson.approved,false);assert.equal(mock.requests.length,0);
});
test("the AI service: off by default, only on request, never without sources or for a person's decision",async()=>{
  assert.equal((await ask(e,"shaft key",{ai:true})).data.answer,"");assert.equal(mock.requests.length,0,"switched off");await t.as.admin.put("/api/settings/features",{value:{ai:true}});await ask(e,"shaft key");assert.equal(mock.requests.length,0,"not asked for");
  assert.equal((await ask(e,"zzzqqq xxyyzz",{ai:true})).data.reason,"nothing");assert.equal((await ask(e,"Is this beam safe with a shaft key?",{ai:true})).data.reason,"person");assert.equal(mock.requests.length,0);
  assert.equal((await ask(e,"how to write an RFI",{ai:true})).data.reason,"unapproved","lessons that KAD has not approved are shown, not sent");assert.equal(mock.requests.length,0);
  mock.behave(()=>({text:"Sign the list first [1]."}));const r=(await ask(e,"shaft key, my mail is me@example.com",{ai:true})).data;assert.equal(r.answer,"Sign the list first [1].",JSON.stringify(r).slice(0,600));const sent=JSON.stringify(mock.requests.at(-1).body);assert(!sent.includes("me@example.com")&&sent.includes("[email]"));assert(!sent.includes("not ready"));
  mock.behave(()=>({text:"Trust me."}));const bad=(await ask(e,"shaft key",{ai:true})).data;assert.deepEqual([bad.answer,bad.reason],["","uncited"]);mock.behave(()=>({status:500}));const down=(await ask(e,"shaft key",{ai:true})).data;assert.equal(down.reason,"AI_FAILED");assert(down.sources.length,"the sources stay");
});
test("one retry and not more, a monthly budget, and a stop that ends the request",async()=>{
  const m=t.as.manager,talk=c=>c.post("/api/ai/assistant",{messages:[{role:"user",text:"Hello there"}],language:"en"});let n=mock.requests.length,first=true;mock.behave(()=>first?(first=false,{status:503}):{text:"Fine."});assert.equal((await talk(m)).data.text,"Fine.");assert.equal(mock.requests.length-n,2);
  n=mock.requests.length;mock.behave(()=>({status:503}));assert.equal((await talk(m)).code,"AI_BUSY");assert.equal(mock.requests.length-n,2,"two calls at most");
  // The person presses Stop: the call to the provider ends too, and nothing is counted as an answer.
  mock.behave(()=>({hang:true}));const stop=new AbortController(),waiting=fetch(`${t.base}/api/ai/assistant`,{method:"POST",signal:stop.signal,headers:{cookie:m.cookie,"x-csrf-token":m.csrf,"content-type":"application/json"},body:JSON.stringify({messages:[{role:"user",text:"Hello there"}]})}).catch(q=>q.name);await new Promise(d=>setTimeout(d,150));stop.abort();assert.equal(await waiting,"AbortError");
  for(let i=0;i<40&&!t.one("SELECT 1 ok FROM ai_usage WHERE status='stopped'");i++)await new Promise(d=>setTimeout(d,25));assert(t.one("SELECT 1 ok FROM ai_usage WHERE status='stopped'"));
  await t.as.admin.put("/api/settings/ai",{value:{dailyLimit:40,monthlyTokens:10}});n=mock.requests.length;mock.behave(()=>({text:"Fine."}));assert.equal((await talk(t.as.head)).code,"AI_BUDGET");assert.equal(mock.requests.length,n);
});
