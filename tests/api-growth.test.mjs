// Onboarding, mentoring, workshops, records, ideas and the directory of colleagues.
import test,{after,before} from "node:test";
import assert from "node:assert/strict";
import {startTeam} from "./helpers/team.mjs";
let t,e,m,hr,mentor;before(async()=>{t=await startTeam();({employee:e,manager:m,hr,mentor}=t.as);});after(()=>t.stop());
const later=days=>new Date(Date.now()+days*86400000).toISOString();

test("onboarding: each step is confirmed by the person who is responsible for it",async()=>{
  const journey=t.library.base.journeys[0],tasks=journey.phases.flatMap(p=>p.tasks),kind=k=>tasks.find(x=>x.kind===k);
  assert.equal((await e.post("/api/onboarding",{userId:"employee",journey:journey.id,start:"2026-12-01"})).code,"FORBIDDEN");
  assert.equal((await m.post("/api/onboarding",{userId:"employee",journey:"nothing",start:"2026-12-01"})).code,"INVALID_CHOICE");
  const {id}=(await m.post("/api/onboarding",{userId:"employee",journey:journey.id,start:"2026-12-01",mentorId:"mentor"})).data;assert(id);
  const step=(c,k,done=true)=>c.post(`/api/onboarding/${id}/tasks/${kind(k).id}`,{done});
  assert.equal((await step(e,"self")).status,200);assert.equal((await step(e,"manager")).code,"FORBIDDEN");assert.equal((await step(mentor,"mentor")).status,200);assert.equal((await step(mentor,"self")).code,"FORBIDDEN");assert.equal((await step(m,"manager")).status,200);
  assert.equal((await t.as.outsider.post(`/api/onboarding/${id}/tasks/${kind("self").id}`,{done:true})).status,404);
  await mentor.post(`/api/onboarding/${id}/checkins`,{text:"First week went well. Next: the drawing standard."});
  const mine=(await e.get("/api/onboarding")).data.mine;assert.equal(mine.mentor,"Mentor Person");assert.equal(Object.keys(mine.done).length,3);assert.equal(mine.checkins[0].author,"Mentor Person");
  assert.equal((await mentor.get("/api/onboarding")).data.guiding[0].role,"mentor");assert.equal((await t.as.outsider.get("/api/onboarding")).data.guiding.length,0);
  await step(e,"self",false);assert.equal(Object.keys((await e.get("/api/onboarding")).data.mine.done).length,2);
});
test("mentoring: request, answer, meetings, end; strangers see nothing",async()=>{
  assert.equal((await e.post("/api/mentoring",{mentorId:"manager",goal:"I want to learn how to lead a review."})).code,"INVALID_MENTOR");
  await e.post("/api/mentoring",{mentorId:"mentor",goal:"I want to learn how to lead a design review."});assert.equal((await e.post("/api/mentoring",{mentorId:"mentor",goal:"I want to learn how to lead a design review."})).code,"ALREADY_ASKED");
  const {id}=(await mentor.get("/api/mentoring")).data.items[0];assert.equal((await e.post(`/api/mentoring/${id}/status`,{status:"active"})).code,"INVALID_STATUS","only the mentor accepts");
  assert.equal((await e.post(`/api/mentoring/${id}/sessions`,{at:later(3),topic:"First review"})).code,"INVALID_STATUS");await mentor.post(`/api/mentoring/${id}/status`,{status:"active"});
  assert.equal((await e.post(`/api/mentoring/${id}/sessions`,{at:later(3),topic:"First review"})).status,201);const session=(await e.get("/api/mentoring")).data.items[0].sessions[0];
  await mentor.put(`/api/mentoring/${id}/sessions/${session.id}`,{notes:"Agree on one decision per review."});assert.match((await e.get("/api/mentoring")).data.items[0].sessions[0].notes,/one decision/);
  assert.equal((await t.as.outsider.post(`/api/mentoring/${id}/status`,{status:"ended"})).status,404);assert.equal((await hr.get("/api/mentoring")).data.items.length,0,"HR does not read mentoring notes");
  assert.equal((await e.post(`/api/mentoring/${id}/status`,{status:"ended"})).status,200);
});
test("workshops: seats, waiting for changes, attendance",async()=>{
  const workshop={title:"Read a clash report",description:"Bring one real list without project names.",speaker:"Mentor Person",place:"Room 2",at:later(4),minutes:45,seats:1,lesson:"connect-listen"};
  assert.equal((await e.post("/api/workshops",workshop)).code,"FORBIDDEN");const {id}=(await hr.post("/api/workshops",workshop)).data;
  assert.equal((await e.post(`/api/workshops/${id}/registration`)).status,201);assert.equal((await e.post(`/api/workshops/${id}/registration`)).status,201,"twice is still one seat");assert.equal((await t.as.outsider.post(`/api/workshops/${id}/registration`)).code,"FULL");
  await hr.put(`/api/workshops/${id}`,{...workshop,at:later(5)});assert((await e.get("/api/notifications")).data.items.some(n=>n.title==="A workshop has a new time"));
  await hr.put(`/api/workshops/${id}/registrations`,{attended:["employee"]});assert.equal((await e.get("/api/workshops")).data.items[0].mine,"attended");await e.delete(`/api/workshops/${id}/registration`);assert.equal((await hr.get(`/api/workshops/${id}/registrations`)).data.items.length,1,"attendance is not deleted");
  const link={recording:"https://video.example.com/1"};assert.equal((await hr.put(`/api/workshops/${id}/recording`,link)).code,"INVALID_STATUS","nothing to watch before the workshop");t.run("UPDATE workshops SET at='2026-01-05T09:00:00.000Z' WHERE id=?",id);assert.equal((await e.put(`/api/workshops/${id}/recording`,link)).code,"FORBIDDEN");assert.equal((await hr.put(`/api/workshops/${id}/recording`,{recording:"http://video.example.com/1"})).code,"INVALID_LINK");
  await hr.put(`/api/workshops/${id}/recording`,link);assert.equal((await e.get("/api/workshops")).data.items.find(w=>w.id===id).recording,link.recording);assert((await e.get("/api/notifications")).data.items.some(n=>/recording/.test(n.title)));t.run("UPDATE workshops SET at=? WHERE id=?",later(5),id);
  await hr.post(`/api/workshops/${id}/cancel`);assert.equal((await t.as.outsider.post(`/api/workshops/${id}/registration`)).code,"CLOSED");
});
test("a completion record needs every lesson and the final test on the server; its code reveals no name",async()=>{
  const academy=t.library.academy("onboarding"),lessons=academy.modules.filter(x=>x.id!=="advanced").flatMap(x=>x.lessons);assert.equal((await e.post("/api/certificates",{academy:"onboarding"})).code,"NOT_READY");
  for(const lesson of lessons)await t.finish(e,lesson);assert.equal((await e.post("/api/certificates",{academy:"onboarding"})).code,"NOT_READY","the final test is still open");
  const final=(await e.post("/api/tests",{kind:"final",ref:"onboarding"})).data;await e.post(`/api/tests/${final.id}/submit`,{answers:t.answersTo(final.questions)});
  const {code}=(await e.post("/api/certificates",{academy:"onboarding"})).data;assert.match(code,/^KAD(-[2-9A-HJKMNP-Z]{4}){3}$/);assert.equal((await e.post("/api/certificates",{academy:"onboarding"})).data.code,code,"one record per academy");
  const seen=await t.guest().get(`/api/verify/${code.toLowerCase()}`);assert.equal(seen.data.valid,true);assert(!seen.raw.toString("utf8").includes("Employee Person"));assert.equal((await t.guest().get("/api/verify/KAD-AAAA-BBBB-CCCC")).data.valid,false);
  t.run("UPDATE certificates SET revoked_at='2026-12-27T00:00:00.000Z'");assert.deepEqual((await t.guest().get(`/api/verify/${code}`)).data,{valid:false,revoked:true});
});
test("a track needs all its lessons, a specialization needs every course with its final test",async()=>{
  const m=t.as.manager||mentor,track=t.library.base.tracks.find(x=>x.id==="solve"),spec=t.library.base.specializations.find(x=>x.id==="career-launch"),required=id=>t.library.academy(id).modules.filter(x=>x.id!=="advanced").flatMap(x=>x.lessons);
  for(const bad of ["track:nothing","spec:nothing","other:soft","track:","nothing"])assert.equal((await m.post("/api/certificates",{academy:bad})).status,404,bad);
  for(const lesson of track.lessons.slice(1))await t.finish(m,lesson);assert.equal((await m.post("/api/certificates",{academy:"track:solve"})).code,"NOT_READY");
  await t.finish(m,track.lessons[0]);const first=(await m.post("/api/certificates",{academy:"track:solve"}));assert.equal(first.status,201);assert.equal((await m.post("/api/certificates",{academy:"track:solve"})).data.code,first.data.code,"one certificate per track");
  assert.deepEqual((({kind,title,valid})=>({kind,title,valid}))((await t.guest().get(`/api/verify/${first.data.code}`)).data),{kind:"track",title:track.title,valid:true});
  for(const id of spec.courses){for(const lesson of required(id))await t.finish(m,lesson);assert.equal((await m.post("/api/certificates",{academy:"spec:career-launch"})).code,"NOT_READY",`the final test of ${id} is still open`);const final=(await m.post("/api/tests",{kind:"final",ref:id})).data;await m.post(`/api/tests/${final.id}/submit`,{answers:t.answersTo(final.questions)});}
  const big=(await m.post("/api/certificates",{academy:"spec:career-launch"})).data,seen=(await t.guest().get(`/api/verify/${big.code}`)).data;assert.equal(seen.kind,"spec");assert.deepEqual(seen.title,spec.title);assert.notEqual(big.code,first.data.code);
  assert.deepEqual((await m.get("/api/achievements")).data.certificates.map(c=>c.academy).sort(),["spec:career-launch","track:solve"]);
});
test("ideas: the author cannot decide, reasons are required, measured results stand apart from estimates",async()=>{
  const idea={title:"One form for door comments",problem:"Door comments arrive in emails, photos and marked files.",current:"Somebody copies them by hand.",proposal:"One shared form with door number, floor and photo.",benefits:"Fewer lost comments",effort:"small",saving:6};
  assert.equal((await e.post("/api/ideas",{...idea,problem:"short"})).code,"INVALID_TEXT");const {id}=(await e.post("/api/ideas",idea)).data;
  assert.equal((await e.post(`/api/ideas/${id}/stage`,{stage:"pilot"})).code,"FORBIDDEN");assert.equal((await hr.post(`/api/ideas/${id}/stage`,{stage:"implemented"})).code,"INVALID_STATUS");assert.equal((await hr.post(`/api/ideas/${id}/stage`,{stage:"info",note:"?"})).code,"INVALID_TEXT");
  await hr.post(`/api/ideas/${id}/stage`,{stage:"info",note:"How many comments arrive each week?"});assert.equal((await e.put(`/api/ideas/${id}`,{...idea,info:"About forty a week."})).status,200);await hr.post(`/api/ideas/${id}/stage`,{stage:"pilot",owner:"Mona"});
  assert.equal((await e.put(`/api/ideas/${id}`,idea)).code,"FORBIDDEN","no changes after the decision");assert.equal((await hr.post(`/api/ideas/${id}/stage`,{stage:"implemented"})).code,"INVALID_TEXT","an implemented idea needs its measured result");
  await hr.post(`/api/ideas/${id}/stage`,{stage:"implemented",measured:"Two hours less copying each week in one project.",measuredHours:8});const seen=(await t.as.outsider.get(`/api/ideas/${id}`)).data;assert.equal(seen.saving,6);assert.equal(seen.measuredHours,8);
  await t.as.outsider.post(`/api/ideas/${id}/comments`,{text:"We need this in MEP, too."});assert((await e.get("/api/notifications")).data.items.some(n=>n.title.includes("commented on your idea")));
  const own=(await hr.post("/api/ideas",idea)).data.id;assert.equal((await hr.post(`/api/ideas/${own}/stage`,{stage:"pilot"})).code,"OWN_IDEA");
});
test("the directory shows only people who want to be found",async()=>{
  assert.equal((await e.get("/api/people")).data.items.length,0);await mentor.put("/api/profile",{title:"MEP lead",about:"Ask me about shop drawings.",skills:["coordination","flying"],visible:true});
  const [found]=(await e.get("/api/people")).data.items;assert.deepEqual([found.name,found.skills],["Mentor Person",["coordination"]]);await mentor.put("/api/profile",{visible:false});assert.equal((await e.get("/api/people")).data.items.length,0);assert.deepEqual(t.logged,[]);
});
