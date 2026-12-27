import test,{after,before} from "node:test";
import assert from "node:assert/strict";
import {startTeam} from "./helpers/team.mjs";
let t,e,m,h,hr;before(async()=>{t=await startTeam();({employee:e,manager:m,head:h,hr}=t.as);});after(()=>t.stop());
const day=n=>new Date(Date.now()+n*86400000).toISOString().slice(0,10),SECRET="A private sentence about a difficult talk with a colleague that nobody else should read.";
const evidence={unitId:"connect-listen",summary:"I repeated the concern of the client before the answer.",result:"The client confirmed it and the discussion took ten minutes.",nextStep:"I will do the same in the ceiling coordination on Tuesday."};

test("managers see direct reports, heads their department, HR everybody",async()=>{
  const names=async c=>(await c.get("/api/team")).data.items.map(p=>p.id).sort();
  assert.deepEqual(await names(m),["employee"]);assert.deepEqual(await names(h),["employee","manager"]);assert.equal((await names(hr)).length,9);
  assert.equal((await m.get("/api/team/people/outsider")).status,404);assert.equal((await m.get("/api/team/people/head")).status,404);
  for(const [method,path,body] of [["POST","/api/team/assign",{people:["outsider"],lessons:["connect-listen"]}],["POST","/api/team/people/outsider/skills",{skill:"listening",level:3,note:"I saw this in two different meetings."}]])assert.equal((await m.call(method,path,body)).status,404,path);
});
test("assignments: due dates, duplicates, finished lessons and withdrawal",async()=>{
  assert.deepEqual((await m.post("/api/team/assign",{people:["employee"],lessons:["connect-listen","lead-trust"],due:day(5)})).data,{created:2,skipped:0});
  assert.deepEqual((await m.post("/api/team/assign",{people:["employee"],lessons:["connect-listen"]})).data,{created:0,skipped:1});
  for(const due of [day(-2),"next week","2026-02-31"])assert.equal((await m.post("/api/team/assign",{people:["employee"],lessons:["solve-frame"],due})).code,"INVALID_DATE",due);
  assert.equal((await m.post("/api/team/assign",{people:["employee"],lessons:["nothing"]})).code,"LESSON_NOT_FOUND");
  t.run("UPDATE assignments SET due_at=? WHERE unit_id='lead-trust'",day(-3));assert.equal((await m.get("/api/team")).data.items[0].late,1);
  const list=(await e.get("/api/me")).data.assignments,open=list.find(a=>a.unit_id==="lead-trust");assert.equal(open.assigned_by,"Manager Person");
  assert.equal((await t.as.mentor.delete(`/api/assignments/${open.id}`)).status,403);assert.equal((await m.delete(`/api/assignments/${open.id}`)).status,200);assert.equal((await e.get("/api/me")).data.assignments.length,1);
  await t.finish(e,"connect-listen");assert.deepEqual((await m.post("/api/team/assign",{people:["employee"],lessons:["connect-listen"]})).data,{created:0,skipped:1});
});
test("evidence stays private until its owner shares it, and a review can verify a skill",async()=>{
  assert.equal((await e.post("/api/evidence",{...evidence,result:"too short"})).code,"INVALID_TEXT");const {id}=(await e.post("/api/evidence",evidence)).data;
  assert.equal((await m.get("/api/team/evidence")).data.items.length,0);assert.equal((await m.post(`/api/team/evidence/${id}/review`,{decision:"acknowledged",comment:"Good and concrete work."})).status,404);
  assert.equal((await t.as.outsider.put(`/api/evidence/${id}`,{shared:true})).status,404);assert.equal((await e.put(`/api/evidence/${id}`,{link:"javascript:alert(1)"})).code,"INVALID_LINK");await e.put(`/api/evidence/${id}`,{shared:true,link:"https://files.example.com/review.pdf"});
  assert.equal((await m.get("/api/team/evidence")).data.items[0].link,"https://files.example.com/review.pdf");
  assert.equal((await m.get("/api/team/evidence")).data.items.length,1);assert((await m.get("/api/notifications")).data.items.some(n=>n.title.includes("shared evidence")));
  assert.equal((await m.post(`/api/team/evidence/${id}/review`,{decision:"revise",comment:"Please add what the client said exactly."})).status,201);
  assert.equal((await e.get("/api/evidence")).data.items[0].reviews[0].decision,"revise");assert.equal(t.one("SELECT COUNT(*) n FROM skill_records").n,0);
  await m.post(`/api/team/evidence/${id}/review`,{decision:"acknowledged",comment:"Clear and complete now, thank you.",skill:"listening",level:3});
  const record=(await e.get("/api/me")).data.skillRecords[0];assert.deepEqual([record.skill,record.level,record.source],["listening",3,"evidence"]);
  assert.equal((await e.delete(`/api/evidence/${id}`)).status,200);assert.equal(t.one("SELECT COUNT(*) n FROM skill_records").n,1,"a verified level stays");
});
test("a manager cannot verify or review their own work",async()=>{
  t.run("UPDATE users SET manager_id='manager' WHERE id='manager'");
  assert.equal((await m.post("/api/team/people/manager/skills",{skill:"listening",level:5,note:"I think that I am very good at this."})).code,"OWN_RECORD");
  const {id}=(await m.post("/api/evidence",{...evidence,shared:true})).data;assert.equal((await m.post(`/api/team/evidence/${id}/review`,{decision:"acknowledged",comment:"Excellent, says the author."})).code,"OWN_EVIDENCE");t.run("UPDATE users SET manager_id='head' WHERE id='manager'");
});
test("skill levels need a reason and a real level",async()=>{
  const path="/api/team/people/employee/skills";assert.equal((await m.post(path,{skill:"listening",level:9,note:"Seen in two coordination meetings."})).code,"INVALID_LEVEL");assert.equal((await m.post(path,{skill:"listening",level:3,note:"ok"})).code,"INVALID_TEXT");assert.equal((await m.post(path,{skill:"flying",level:3,note:"Seen in two coordination meetings."})).code,"INVALID_CHOICE");
  assert.equal((await m.post(path,{skill:"communication",level:2,note:"Seen in two coordination meetings."})).status,201);
});
test("a plan is visible only while it is shared",async()=>{
  const plan={goals:[{id:"g1",text:"Lead one design review",skill:"communication",due:day(30),done:false,evidence:""}],interests:["lead","ai"],horizon:"90",targetRole:"senior",reviewAt:day(30),weekly:60};
  assert.equal((await m.get("/api/team/people/employee")).data.plan,null);await e.put("/api/plan",plan);const seen=(await m.get("/api/team/people/employee")).data.plan;assert.equal(seen.goals[0].text,"Lead one design review");assert.deepEqual(seen.interests,["lead","ai"]);
  await m.post("/api/team/people/employee/plan/comments",{text:"Good goal. Let us plan it together."});assert.equal((await e.get("/api/plan")).data.comments[0].author,"Manager Person");
  await e.delete("/api/plan");assert.equal((await m.get("/api/team/people/employee")).data.plan,null);assert.equal((await m.post("/api/team/people/employee/plan/comments",{text:"Still there?"})).status,404);
});
test("what a person writes in lessons stays private from everybody above them",async()=>{
  await e.put("/api/progress/lead-coach",{application:SECRET});const {id}=(await e.post("/api/evidence",{...evidence,summary:SECRET})).data;assert(id);
  for(const [name,c] of [["manager",m],["head",h],["hr",hr]])for(const path of ["/api/team","/api/team/people/employee","/api/team/evidence",...(name==="manager"?[]:["/api/analytics"])]){const r=await c.get(path);assert.equal(r.status,200,`${name} ${path}`);assert(!r.raw.toString("utf8").includes(SECRET),`${name} ${path}`);}
  assert.equal((await hr.get("/api/admin/audit")).status,403);assert(!(await t.as.admin.get("/api/admin/audit")).raw.toString("utf8").includes("private sentence"),"the audit log holds no texts");
  assert(!JSON.stringify(t.accessLog).includes("private sentence"));assert(!JSON.stringify(t.accessLog).includes(id),"the access log holds no identifiers");
});
test("external certificates count only after confirmation",async()=>{
  assert.equal((await e.post("/api/certifications",{name:"A course",issuer:"A school",issuedAt:"2026-05-01",link:"javascript:alert(1)"})).code,"INVALID_LINK");
  const {id}=(await e.post("/api/certifications",{name:"Project management basics",issuer:"Example institute",issuedAt:"2026-05-01",link:"https://example.com/c/1",skill:"planning-control"})).data;
  assert.equal((await t.as.outsider.delete(`/api/certifications/${id}`)).status,404);await m.post(`/api/certifications/${id}/decision`,{status:"confirmed",level:2});
  const records=(await e.get("/api/me")).data.skillRecords;assert(records.some(r=>r.skill==="planning-control"&&r.source==="certificate"&&r.level===2),JSON.stringify(records));assert.deepEqual(t.logged,[]);
});
