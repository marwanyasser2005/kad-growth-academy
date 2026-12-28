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
  await t.approve("connect-listen","lead-trust","solve-frame");assert.deepEqual((await m.post("/api/team/assign",{people:["employee"],lessons:["connect-listen","lead-trust"],due:day(5)})).data,{created:2,skipped:0,scheduled:false});
  assert.deepEqual((await m.post("/api/team/assign",{people:["employee"],lessons:["connect-listen"]})).data,{created:0,skipped:1,scheduled:false});
  for(const due of [day(-2),"next week","2026-02-31"])assert.equal((await m.post("/api/team/assign",{people:["employee"],lessons:["solve-frame"],due})).code,"INVALID_DATE",due);
  assert.equal((await m.post("/api/team/assign",{people:["employee"],lessons:["nothing"]})).code,"LESSON_NOT_FOUND");
  t.run("UPDATE assignments SET due_at=? WHERE unit_id='lead-trust'",day(-3));assert.equal((await m.get("/api/team")).data.items[0].late,1);
  const list=(await e.get("/api/me")).data.assignments,open=list.find(a=>a.unit_id==="lead-trust");assert.equal(open.assigned_by,"Manager Person");
  assert.equal((await t.as.mentor.delete(`/api/assignments/${open.id}`)).status,403);assert.equal((await m.delete(`/api/assignments/${open.id}`)).status,200);assert.equal((await e.get("/api/me")).data.assignments.length,1);
  await t.finish(e,"connect-listen");assert.deepEqual((await m.post("/api/team/assign",{people:["employee"],lessons:["connect-listen"]})).data,{created:0,skipped:1,scheduled:false});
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

const DONE={summary:"I handed over the ceiling drawings with all four points in one message.",result:"The colleague started within ten minutes and asked nothing back.",nextStep:"I will use the same form for the shaft drawings next week.",shared:true},send=async(who,unitId,more={})=>(await who.post("/api/evidence",{unitId,...DONE,...more})).data.id,ALL=[true,true,true,true];
test("technical and acting reviewers see shared work of their people, and nothing else",async()=>{
  const {mentor,admin,reviewer}=t.as;assert.deepEqual((await mentor.get("/api/team/evidence")).data.items,[]);const own=await send(e,"lead:intermediate.handover");await e.post("/api/evidence",{unitId:"craft-brief",...DONE,shared:false});
  assert.equal((await mentor.post(`/api/team/evidence/${own}/review`,{decision:"acknowledged",comment:"Looks complete to me."})).status,404,"not named yet");
  await admin.patch("/api/admin/users/employee",{reviewerId:"mentor",actingId:"reviewer",actingUntil:day(3)});const seen=(await mentor.get("/api/team/evidence")).data.items;assert(seen.some(i=>i.id===own));assert(seen.every(i=>i.shared));assert.equal((await mentor.get("/api/team/people/employee")).status,403,"no access to progress");
  assert((await reviewer.get("/api/team/evidence")).data.items.some(i=>i.id===own));t.run("UPDATE users SET acting_until=? WHERE id='employee'",day(-1));assert.deepEqual((await reviewer.get("/api/team/evidence")).data.items,[],"the stand-in ends on its day");
  const next=await send(e,"case:beam-duct");for(const who of ["mentor","manager"])assert(t.one("SELECT 1 ok FROM notifications WHERE user_id=? AND title_en LIKE '%shared evidence%'",who),who);assert(next);
  await admin.patch("/api/admin/users/employee",{reviewerId:"",actingId:""});assert.deepEqual((await mentor.get("/api/team/evidence")).data.items,[],"taken back at once");
});
test("the handover rubric decides: three points, the decision owner, no overreach; a second opinion changes nothing",async()=>{
  const id=await send(e,"lead:intermediate.delegation"),review=(who,body)=>who.post(`/api/team/evidence/${id}/review`,{comment:"Clear and usable in our project.",...body});
  assert.equal((await review(m,{decision:"acknowledged",rubric:[true,true,false,true]})).code,"RUBRIC");assert.equal((await review(m,{decision:"acknowledged",rubric:ALL,overreach:true})).code,"RUBRIC");assert.equal((await review(m,{decision:"acknowledged",rubric:[true,false,true,true],updatedAt:"2020-01-01"})).code,"CHANGED");
  assert.deepEqual((await review(m,{decision:"acknowledged",rubric:[true,false,true,true],nextBehavior:"Name the effect in days."})).data,{ok:true,second:false});assert.deepEqual((await review(h,{decision:"revise",rubric:[false,false,true,true]})).data,{ok:true,second:true});
  const mine=(await e.get("/api/evidence")).data.items.find(i=>i.id===id);assert.deepEqual(mine.reviews.map(r=>[r.decision,r.second]),[["acknowledged",false],["revise",true]]);assert.equal(mine.reviews[0].nextBehavior,"Name the effect in days.");assert.deepEqual(mine.reviews[0].rubric.points,[true,false,true,true]);
});
test("two reviewers at the same moment: one decides, the other is kept as a second opinion",async()=>{
  const id=await send(e,"case:dd-freeze"),all=await Promise.all([m,h,hr].map((who,i)=>who.post(`/api/team/evidence/${id}/review`,{decision:i%2?"revise":"acknowledged",comment:"Sent in the same second."})));assert.deepEqual(all.map(r=>r.data.second).sort(),[false,true,true]);assert.equal(t.one("SELECT COUNT(*) n FROM reviews WHERE evidence_id=? AND second=0",id).n,1);
});
test("accepted work is looked at again after 30, 60 and 90 days; no opportunity is not a failure",async()=>{
  const id=await send(e,"lead-trust");await m.post(`/api/team/evidence/${id}/review`,{decision:"revise",comment:"Please add who decided."});assert.equal(t.one("SELECT COUNT(*) n FROM followups WHERE evidence_id=?",id).n,0);
  await e.put(`/api/evidence/${id}`,{result:"The client decided in the same meeting and signed the minutes."});await m.post(`/api/team/evidence/${id}/review`,{decision:"acknowledged",comment:"Complete now, thank you.",skill:"communication",level:3});await m.post(`/api/team/evidence/${id}/review`,{decision:"acknowledged",comment:"A corrected comment."});
  const list=(await e.get("/api/followups")).data.items.filter(f=>f.unit==="lead-trust");assert.deepEqual(list.map(f=>f.day),[30,60,90],"created once");assert.equal(list[0].due,day(30));assert.equal(list[0].skill,"communication");
  assert.equal((await e.post(`/api/followups/${list[0].id}`,{status:"used",answer:"I use it in every weekly meeting now."})).code,"TOO_EARLY");t.run("UPDATE followups SET due_on=? WHERE evidence_id=?",day(0),id);
  assert.equal((await e.post(`/api/followups/${list[0].id}`,{status:"used",answer:"short"})).code,"INVALID_TEXT");assert.equal((await e.post(`/api/followups/${list[0].id}`,{status:"used",answer:"I use it in every weekly meeting now."})).status,200);assert.equal((await e.post(`/api/followups/${list[1].id}`,{status:"no_opportunity"})).status,200);
  assert.equal((await t.as.outsider.post(`/api/followups/${list[2].id}`,{status:"used",answer:"Somebody else tries to answer this."})).status,404);const shown=(await m.get("/api/team/evidence")).data.followups;assert.deepEqual(shown.filter(f=>f.unit==="lead-trust").map(f=>f.status).sort(),["no_opportunity","used"]);
  assert.equal((await t.as.outsider.post(`/api/team/followups/${list[0].id}/review`,{comment:"Not my person"})).status,404);assert.equal((await m.post(`/api/team/followups/${list[0].id}/review`,{comment:"Good. Teach it to Lina."})).status,200);assert.equal((await e.post(`/api/followups/${list[0].id}`,{status:"not_used",answer:"I try to change it afterwards."})).code,"CLOSED");
});
test("after a change of manager the old one loses the view and the new one gets it",async()=>{
  const id=await send(e,"case:late-input");t.run("UPDATE users SET manager_id='mentor' WHERE id='employee'");assert.equal((await m.post(`/api/team/evidence/${id}/review`,{decision:"revise",comment:"I am no longer in charge."})).status,404);t.run("INSERT INTO user_roles(user_id,role) VALUES('mentor','manager')");assert((await t.session("mentor").get("/api/team/evidence")).data.items.some(i=>i.id===id));t.run("DELETE FROM user_roles WHERE user_id='mentor' AND role='manager'");t.run("UPDATE users SET manager_id='manager' WHERE id='employee'");
});

test("the individual plan: shared without self-ratings, versions, agreed targets with a reason",async()=>{
  const idp={made:"2026-01-01",rows:[{skill:"communication",target:4,reason:"Leads client meetings from May",priority:1,lessons:["connect-listen","nothing"],practice:"case:beam-duct",task:"Lead one coordination meeting",reviewer:"Technical lead",due:day(40),milestone:day(20),status:"open",self:2,now:2},{skill:"unknown",target:3}]};
  assert.equal((await e.put("/api/plan",{goals:[],idp})).status,200);assert.equal((await e.put("/api/plan",{goals:[],idp:{rows:[{skill:"communication",due:"soon"}]}})).code,"INVALID_DATE");await e.put("/api/plan",{goals:[]});
  const seen=(await m.get("/api/team/people/employee")).data;assert.deepEqual(seen.plan.idp.rows.map(r=>[r.skill,r.lessons,r.practice]),[["communication",["connect-listen"],"case:beam-duct"]]);assert(!/"self"|"now"/.test(JSON.stringify(seen.plan.idp)),"only known fields are stored");assert.equal((await e.get("/api/plan")).data.versions.length>=2,true);
  assert.equal((await m.post("/api/team/people/employee/targets",{skill:"communication",level:5,reason:"short"})).code,"INVALID_TEXT");assert.equal((await e.post("/api/team/people/employee/targets",{skill:"communication",level:5,reason:"I want this for myself"})).status,403);assert.equal((await m.post("/api/team/people/outsider/targets",{skill:"communication",level:3,reason:"Not my person at all"})).status,404);
  await m.post("/api/team/people/employee/targets",{skill:"communication",level:3,reason:"First lead one meeting, then more."});const me=(await e.get("/api/me")).data;assert.deepEqual([me.agreedTargets.at(-1).level,me.agreedTargets.at(-1).reason],[3,"First lead one meeting, then more."]);
});
