import test,{after,before} from "node:test";
import assert from "node:assert/strict";
import {startTeam} from "./helpers/team.mjs";
let t,e;before(async()=>{t=await startTeam();e=t.as.employee;});after(()=>t.stop());
const APPLICATION="In the Tuesday meeting I repeated the client's concern first. They confirmed it, and we changed one line in the brief.";

test("a lesson is complete only after reading, application and a passed check, in any order",async()=>{
  await t.approve("connect-listen");await t.as.manager.post("/api/team/assign",{people:["employee"],lessons:["connect-listen"]});
  assert.equal((await e.put("/api/progress/connect-listen",{application:APPLICATION})).data.progress.completed_at,null);
  assert.equal((await e.post("/api/quizzes/connect-listen/attempts",{answers:t.answers("connect-listen")})).data.passed,true);
  let row=(await e.get("/api/me")).data.progress.find(p=>p.unit_id==="connect-listen");assert.equal(row.completed_at,null);assert.equal(row.application,APPLICATION,"saving one step keeps the other");
  assert((await e.put("/api/progress/connect-listen",{readConfirmed:true})).data.progress.completed_at);
  const me=(await e.get("/api/me")).data;assert.equal(me.assignments.find(a=>a.unit_id==="connect-listen").status,"completed","the assignment closes by itself");
  assert.equal((await e.put("/api/progress/no-such-lesson",{readConfirmed:true})).code,"LESSON_NOT_FOUND");
});
test("the check hides right answers until a pass or the third attempt",async()=>{
  const path="/api/quizzes/connect-negotiate/attempts";assert.equal((await e.post(path,{answers:{}})).code,"INCOMPLETE");
  for(const revealed of [false,false,true]){
    const r=(await e.post(path,{answers:t.answers("connect-negotiate",2)})).data;assert.equal(r.passed,false);assert.equal(r.revealed,revealed);assert.equal(r.correct,2);
    assert.equal(r.results.some(x=>"answer" in x),revealed);assert(r.results.every(x=>x.explanation.en&&x.explanation.ar),"the explanation always helps");
  }
  const best=(await e.post("/api/quizzes/solve-frame/attempts",{answers:t.answers("solve-frame")})).data;assert(best.passed&&best.revealed&&best.score===100);
});
test("the same attempt sent twice counts once",async()=>{
  const body={answers:t.answers("lead-trust",1),requestId:"request-1"};for(let i=0;i<3;i++)await e.post("/api/quizzes/lead-trust/attempts",body);
  assert.equal(t.one("SELECT COUNT(*) n FROM quiz_attempts WHERE unit_id='lead-trust'").n,1);
});
test("module, final and starting tests are drawn and graded on the server",async()=>{
  const made=await e.post("/api/tests",{kind:"module",ref:"soft.communicate"});assert.equal(made.status,201,JSON.stringify(made.data));assert.equal(made.data.questions.length,10);assert(!JSON.stringify(made.data).includes("why"));
  assert.equal((await e.post("/api/tests",{kind:"module",ref:"soft.communicate"})).data.id,made.data.id,"an open test continues");
  assert.equal((await t.as.outsider.post(`/api/tests/${made.data.id}/submit`,{answers:{}})).status,404);
  const first=(await e.post(`/api/tests/${made.data.id}/submit`,{answers:t.answersTo(made.data.questions,5)})).data;assert.equal(first.percent,50);assert.equal(first.passed,false);assert.equal(first.revealed,false);
  assert.deepEqual((await e.post(`/api/tests/${made.data.id}/submit`,{answers:t.answersTo(made.data.questions)})).data,first,"a graded test cannot be graded again");
  const wrong=first.items.filter(i=>!i.correct).map(i=>i.id),again=(await e.post("/api/tests",{kind:"module",ref:"soft.communicate"})).data;assert(wrong.every(id=>again.questions.includes(id)),"questions that were wrong come back");
  const base=(await e.post("/api/tests",{kind:"base",ref:"ai"})).data,result=(await e.post(`/api/tests/${base.id}/submit`,{answers:t.answersTo(base.questions,3)})).data;
  assert.equal(result.passed,null);assert(!result.items.some(i=>"answer" in i||"why" in i),"a starting check never shows its key");
  const final=(await e.post("/api/tests",{kind:"final",ref:"ai"})).data;assert.equal(final.questions.length,12);assert.equal((await e.post("/api/tests",{kind:"final",ref:"nothing"})).status,404);
  const tests=(await e.get("/api/me")).data.tests;assert.equal(tests["module:soft.communicate"].best,50);
});
test("review checks accept only questions of their lesson",async()=>{
  const ids=t.library.lesson("connect-listen").check.slice(0,3).map(q=>q.id),r=await e.post("/api/tests/review",{ref:"connect-listen.7",ids,answers:t.answersTo(ids)});assert.equal(r.data.percent,100);
  assert.equal((await e.post("/api/tests/review",{ref:"connect-listen.7",ids:[t.library.lesson("lead-trust").check[0].id],answers:{}})).code,"INCOMPLETE");assert.equal((await e.post("/api/tests/review",{ref:"connect-listen.8",ids})).status,404);
});
test("sector and video self-checks answer at once and count for nothing",async()=>{
  const sector=t.library.base.sectors[0],ids=sector.check.map(q=>q.id),before=t.one("SELECT COUNT(*) n FROM quiz_attempts").n,r=(await e.post("/api/checks",{ids,answers:t.answersTo(ids)})).data;assert.equal(r.percent,100);assert(r.items.every(i=>i.answer));
  assert.equal((await e.post("/api/checks",{ids:[t.library.lesson("lead-trust").check[0].id]})).status,404,"lesson questions are not answered here");assert.equal(t.one("SELECT COUNT(*) n FROM quiz_attempts").n,before);
});
test("answer keys never travel to the browser",async()=>{
  const text=JSON.stringify((await e.get("/api/me")).data);for(const word of ["\"key\"","\"keys\"","correctId"])assert(!text.includes(word),word);
  const lesson=t.library.keys("connect-listen"),value=Object.values(lesson)[0].why.en;assert(!text.includes(value));
});
test("reports, notices and preferences",async()=>{
  assert.equal((await e.post("/api/feedback",{lesson:"connect-listen",text:"short"})).code,"INVALID_TEXT");assert.equal((await e.post("/api/feedback",{lesson:"connect-listen",text:"Step two is not clear for site teams."})).status,201);
  const notices=(await t.as.hr.get("/api/notifications")).data.items;assert(notices.some(n=>n.kind==="feedback"));
  await t.as.hr.post("/api/notifications/read",{ids:notices.map(n=>n.id)});assert((await t.as.hr.get("/api/notifications")).data.items.every(n=>n.read_at));
  const id=(await e.get("/api/notifications")).data.items[0]?.id;await t.as.outsider.post("/api/notifications/read",{ids:[id]});assert.equal((await e.get("/api/notifications")).data.items.find(n=>n.id===id).read_at,null,"nobody marks the notices of others");
  assert.equal((await e.put("/api/preferences",{language:"fr"})).code,"INVALID_CHOICE");await e.put("/api/preferences",{language:"ar"});assert.equal((await e.get("/api/me")).data.preferences.language,"ar");
});
test("text is stored without control characters and within its limit",async()=>{
  await e.put("/api/progress/lead-coach",{application:`a\u0000b\u0007${"x".repeat(9000)}`});const text=(await e.get("/api/me")).data.progress.find(p=>p.unit_id==="lead-coach").application;assert(text.startsWith("abx"));assert.equal(text.length,4000);assert.deepEqual(t.logged,[]);
});
