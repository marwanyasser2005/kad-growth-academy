// Only approved content can be mandatory, on every way into an assignment. Nobody approves the own work.
import test,{after,before} from "node:test";
import assert from "node:assert/strict";
import {startTeam} from "./helpers/team.mjs";
let t,m,hr,author,reviewer,e;before(async()=>{t=await startTeam();({manager:m,hr,author,reviewer,employee:e}=t.as);});after(()=>t.stop());
const day=n=>new Date(Date.now()+n*86400000).toISOString().slice(0,10),item=(kind,ref)=>{const i=t.team.api.context.items.get(kind,ref);return {kind,ref,revision:i.revision};},step=(who,to,items,extra={})=>who.post("/api/approvals",{items:[].concat(items),to,...extra});
const assign=body=>m.post("/api/team/assign",{people:["employee"],...body}),mine=async()=>(await e.get("/api/me")).data.assignments,one=async(kind,ref)=>(await hr.get(`/api/approvals/${kind}/${ref}`)).data;

test("the way from draft to approved needs three people",async()=>{
  const x=item("lesson","lead-trust");assert.equal((await one("lesson","lead-trust")).item.status,"draft");
  assert.equal((await step(reviewer,"technical",x)).code,"INVALID_STATUS","a draft was never sent");assert.equal((await step(author,"review",x)).code,"INVALID_TEXT","the scope is missing");assert.equal((await step(author,"review",x,{scope:"Both languages, all questions",sources:"CCL",owner:"author"})).status,201);
  assert.equal((await step(author,"technical",x)).status,403);assert.equal((await step(hr,"approved",x,{nextReview:day(90)})).code,"INVALID_STATUS","the technical review is missing");
  assert.equal((await step(reviewer,"technical",x)).status,201);assert.equal((await step(hr,"approved",x)).code,"INVALID_DATE","a next review is needed");assert.equal((await step(hr,"approved",x,{nextReview:day(-1)})).code,"INVALID_DATE");assert.equal((await step(hr,"approved",x,{nextReview:day(90)})).status,201);
  const now=await one("lesson","lead-trust");assert.equal(now.item.valid,true);assert.deepEqual(now.history.map(h=>h.status),["approved","technical","review"]);assert.equal(now.history[2].scope,"Both languages, all questions");
});
test("nobody approves the own submission, not even with every role",async()=>{
  t.run("INSERT INTO user_roles(user_id,role) VALUES('hr','reviewer')");const all=t.session("hr"),x=item("lesson","lead-coach");await step(all,"review",x,{scope:"Everything in it"});assert.equal((await step(all,"technical",x)).code,"OWN_WORK");
  await step(reviewer,"technical",x);assert.equal((await step(all,"approved",x,{nextReview:day(30)})).code,"OWN_WORK","the submitter does not approve");
  // Somebody who reviewed the text does not approve it, too.
  const y=item("lesson","lead-change");await step(author,"review",y,{scope:"Everything in it"});await step(all,"technical",y);assert.equal((await step(all,"approved",y,{nextReview:day(30)})).code,"OWN_WORK");t.run("DELETE FROM user_roles WHERE user_id='hr' AND role='reviewer'");
});
test("the gate stands on every way: single, mixed, course, copy and direct calls",async()=>{
  const refused=async(body,what)=>{const before=t.one("SELECT COUNT(*) n FROM assignments").n,r=await assign(body);assert.equal(r.code,"NOT_APPROVED",what);assert.equal(r.status,409);assert(r.data.error.details.items.length>0);assert.equal(t.one("SELECT COUNT(*) n FROM assignments").n,before,`${what}: nothing is written`);};
  await refused({lessons:["solve-frame"]},"single");await refused({lessons:["lead-trust","solve-frame"]},"one of two");await refused({bundles:[{kind:"course",ref:"lead"}]},"course");await refused({bundles:[{kind:"track",ref:"connect"}]},"track");await refused({bundles:[{kind:"spec",ref:"team-leadership"}]},"specialization");await refused({bundles:[{kind:"lead",ref:"senior"}]},"level");await refused({lessons:["case:dd-freeze"]},"case");await refused({lessons:["solve-frame"],release:day(3)},"scheduled");
  assert.equal((await assign({lessons:["video:hyatt-regency"]})).code,"LESSON_NOT_FOUND");assert.equal((await assign({bundles:[{kind:"course",ref:"nothing"}]})).code,"LESSON_NOT_FOUND");
  assert.equal((await assign({lessons:["lead-trust"]})).data.created,1);
  assert.equal((await assign({lessons:["solve-frame"],kind:"suggested"})).data.created,1,"self-study stays possible");const list=await mine();assert.deepEqual(list.map(a=>[a.unit_id,a.kind,a.hold]).sort(),[["lead-trust","mandatory",false],["solve-frame","suggested",false]]);
  // Copying the open work of a person takes the suggestion along, so the gate stops it.
  t.run("UPDATE users SET manager_id='manager' WHERE id='outsider'");const copy=await m.post("/api/team/assign",{people:["outsider"],copyFrom:"employee"});assert.equal(copy.code,"NOT_APPROVED");assert.deepEqual(copy.data.error.details.items.map(i=>i.unit),["solve-frame"]);assert.equal((await m.post("/api/team/assign",{people:["outsider"],copyFrom:"employee",kind:"suggested"})).data.created,2);
});
test("a level covers both units, a case and a unit are finished on the server",async()=>{
  await t.approve("lead:intermediate","case:dd-freeze");assert.equal((await assign({bundles:[{kind:"lead",ref:"intermediate"}],lessons:["case:dd-freeze"],due:day(10),reason:"Preparation for the pilot"})).data.created,3);
  const c=t.library.base.studies.find(s=>s.id==="dd-freeze"),best=Object.values(c.steps).filter(s=>s.choices).map(s=>s.choices.findIndex(o=>o.points===2));
  assert.equal((await e.post("/api/practice",{ref:"case:dd-freeze",path:best.slice(0,1)})).code,"INCOMPLETE");assert.equal((await e.post("/api/practice",{ref:"case:none",path:[0]})).code,"ITEM_NOT_FOUND");assert.deepEqual((await e.post("/api/practice",{ref:"case:dd-freeze",path:best,requestId:"r1"})).data,{points:4,max:4});
  await e.post("/api/practice",{ref:"case:dd-freeze",path:best,requestId:"r1"});assert.equal(t.one("SELECT COUNT(*) n FROM practice_runs WHERE user_id='employee'").n,1,"a lost answer is not counted twice");
  const answers=Object.fromEntries(t.library.base.lead.units[0].check.map(q=>[q.id,t.library.base.lead.keys[q.id].answer]));assert.equal((await e.post("/api/practice",{ref:"lead:intermediate.handover",answers})).code,"INCOMPLETE");assert.deepEqual((await e.post("/api/practice",{ref:"lead:intermediate.handover",answers,complete:true})).data,{points:3,max:3});
  const list=await mine(),of=u=>list.find(a=>a.unit_id===u);assert.equal(of("case:dd-freeze").status,"completed");assert.equal(of("lead:intermediate.handover").status,"completed");assert.equal(of("lead:intermediate.delegation").status,"assigned");assert.equal(of("case:dd-freeze").title.en,"A late change after complete design development");assert.equal(of("case:dd-freeze").reason,"Preparation for the pilot");
  const person=(await m.get("/api/team/people/employee")).data;assert.equal(person.practice.find(p=>p.ref==="case:dd-freeze").points,4);
});
test("a withdrawn or expired approval lets open work rest and tells who assigned it",async()=>{
  assert.equal((await step(reviewer,"revision",item("lesson","lead-trust"))).code,"INVALID_TEXT","a reason is needed");await step(reviewer,"revision",item("lesson","lead-trust"),{note:"The example contradicts the new procedure."});
  assert.equal((await mine()).find(a=>a.unit_id==="lead-trust").hold,true);t.run("UPDATE assignments SET due_at='2020-01-01' WHERE user_id='employee' AND unit_id='lead-trust'");assert(t.one("SELECT 1 ok FROM notifications WHERE user_id='manager' AND title_en LIKE '%lost its approval%'"));assert.equal((await assign({lessons:["lead-trust"]})).code,"NOT_APPROVED");
  await t.approve("lesson:lead-trust".slice(7));assert.equal((await mine()).find(a=>a.unit_id==="lead-trust").hold,false);
  t.run("UPDATE content_approvals SET next_review='2020-01-01' WHERE ref='lead-trust' AND status='approved'");t.team.api.context.approvals.state("lesson","lead-trust");const fresh=await startTeam();try{await fresh.approve("lead-trust");fresh.run("UPDATE content_approvals SET next_review='2020-01-01' WHERE status='approved'");fresh.team.api.context.approvals.forget();const s=fresh.team.api.context.approvals.state("lesson","lead-trust");assert.deepEqual([s.status,s.expired,s.valid],["approved",true,false]);assert.equal((await fresh.as.manager.post("/api/team/assign",{people:["employee"],lessons:["lead-trust"]})).code,"NOT_APPROVED");}finally{await fresh.stop();}
});
test("a scheduled assignment appears on its day, and not when the approval is gone",async()=>{
  await t.approve("connect-updates","connect-meetings");const r=await assign({lessons:["connect-updates","connect-meetings"],release:day(3),due:day(20)});assert.equal(r.data.scheduled,true);assert(!(await mine()).some(a=>a.unit_id==="connect-updates"),"not visible yet");assert.equal((await m.get("/api/team/people/employee")).data.scheduled.length,2);
  await step(hr,"revision",item("lesson","connect-meetings"),{note:"Withdrawn before the release."});t.run("UPDATE assignments SET release_at=? WHERE release_at IS NOT NULL",day(0));const list=await mine();assert(list.some(a=>a.unit_id==="connect-updates"));assert(!list.some(a=>a.unit_id==="connect-meetings"));
  await mine();assert.equal(t.one("SELECT COUNT(*) n FROM notifications WHERE user_id='manager' AND title_en LIKE '%on hold%'").n,1,"told once");await t.approve("connect-meetings");assert((await mine()).some(a=>a.unit_id==="connect-meetings"),"it follows when the approval is back");
});
test("a changed text is a draft again: the approval belongs to one revision",async()=>{
  const id="connect-listen";await t.approve(id);const before=item("lesson",id),source=(await author.get(`/api/studio/lesson/${id}`)).data.data;source.title.en="Listen for the reason";
  await author.put(`/api/studio/lesson/${id}`,{data:source});assert.equal((await one("lesson",id)).item.valid,true,"a draft in the studio changes nothing for learners");
  await author.post(`/api/studio/lesson/${id}/status`,{status:"review"});await reviewer.post(`/api/studio/lesson/${id}/status`,{status:"approved"});assert.equal((await hr.post(`/api/studio/lesson/${id}/status`,{status:"published"})).status,200);
  const now=(await one("lesson",id)).item;assert.notEqual(now.revision,before.revision);assert.equal(now.status,"technical","the review in the studio counts, the approval of KAD is open");assert.equal((await assign({lessons:[id]})).code,"NOT_APPROVED");assert.equal((await step(hr,"approved",before,{nextReview:day(90)})).code,"CHANGED");
  await step(hr,"approved",item("lesson",id),{nextReview:day(90)});assert.equal((await one("lesson",id)).item.valid,true);
});
test("many items at once: each is decided on its own; the register can be exported",async()=>{
  const r=(await step(author,"review",[item("case","beam-duct"),item("template","rfi"),{kind:"case",ref:"none",revision:"x"}],{scope:"First ten cases"})).data;assert.equal(r.done.length,2);assert.equal(r.errors[0].code,"ITEM_NOT_FOUND");
  const list=(await hr.get("/api/approvals?kind=case")).data.items;assert.equal(list.length,12);assert.equal(list.find(i=>i.ref==="beam-duct").status,"review");const csv=(await hr.get("/api/approvals/export?lang=en")).raw.toString("utf8");assert(csv.includes("beam-duct"));assert(csv.split("\r\n").length>300);assert.equal((await e.get("/api/approvals")).status,403);
});
