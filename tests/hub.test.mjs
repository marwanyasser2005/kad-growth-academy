// The knowledge hub: shelves, samples, time zones, and the way from a workshop to an approved article.
import test,{after,before} from "node:test";
import assert from "node:assert/strict";
import {startTeam} from "./helpers/team.mjs";
import {GUIDE_SHELF,SHELVES,TEMPLATE_SHELF,freshness,shelfOf} from "../src/core/shelves.mjs";
import {ZONES,fromZone,inZone,validZone} from "../src/core/zones.mjs";
let t,e,hr,m,x,rv;before(async()=>{t=await startTeam();({hr,employee:e,manager:m,outsider:x}=t.as);rv=t.session("author");});after(()=>t.stop());

test("twelve shelves, everything has a place, and no shelf is empty",()=>{
  const b=t.library.base;assert.equal(SHELVES.length,12);for(const s of SHELVES){const n=b.samples.filter(q=>q.section===s.id).length+b.templates.filter(q=>TEMPLATE_SHELF[q.id]===s.id).length+b.articles.filter(q=>GUIDE_SHELF[q.id]===s.id).length;assert(n>=1,`${s.id} is empty`);assert(s.title.ar&&s.text.ar);}
  assert(b.samples.length>=24);assert.equal(shelfOf({category:"mistake"}),"lessons");assert.equal(shelfOf({category:"mistake",section:"qaqc"}),"qaqc");assert.equal(shelfOf({section:"virus"}),"lessons");assert.deepEqual([freshness("","2026-05-01"),freshness("2026-05-01","2026-05-01"),freshness("2026-04-30","2026-05-01")],["open","ok","due"]);
});
test("samples: both languages, the same open places, no real contact data, proposed until approved",()=>{
  for(const s of t.library.base.samples){for(const l of s.lines){assert(l.en&&l.ar,s.id);assert.equal(l.en.startsWith("# "),l.ar.startsWith("# "),`${s.id}: heading in one language only`);const n=p=>(p.match(/\[/g)||[]).length;assert.equal(n(l.en),n(l.ar),`${s.id}: ${l.en}`);}assert(!/@|\+?\d{9,}|https?:/.test(JSON.stringify(s.lines)),s.id);}
  assert.equal(t.one("SELECT COUNT(*) n FROM content_approvals WHERE kind='sample'").n,0);
});
test("times belong to the place of the session, also on days when clocks change",()=>{
  assert.equal(fromZone("2027-01-31","13:00","Africa/Cairo"),"2027-01-31T11:00:00.000Z");assert.equal(fromZone("2027-07-15","13:00","Africa/Cairo"),"2027-07-15T10:00:00.000Z","summer time in Egypt");assert.equal(fromZone("2027-01-31","13:00","Asia/Riyadh"),"2027-01-31T10:00:00.000Z");
  for(const zone of ZONES)for(const day of ["2027-03-28","2027-04-30","2027-10-28","2027-10-31","2027-12-31"])for(const time of ["05:00","09:00","22:30"]){const seen=inZone(fromZone(day,time,zone),zone);assert.deepEqual(seen,{day,time},`${zone} ${day} ${time}`);}
  assert.equal(inZone(fromZone("2027-04-30","00:30","Africa/Cairo"),"Africa/Cairo").day,"2027-04-30","an hour that the clock skips stays on its day");
  assert(!validZone("Mars/Base")&&!validZone(""));
});
const past="2026-05-05T10:00:00.000Z",later=n=>new Date(Date.now()+n*86400000).toISOString();
test("a session ends in knowledge: notes for insiders, follow-ups, quiet feedback, a draft that others approve",async()=>{
  const plan={title:"Handover without gaps",description:"One real handover, checked together.",kind:"transfer",objectives:["Name the decision owner"],facilitators:"HR Person",zone:"Asia/Riyadh",department:"architecture",at:later(3),minutes:60,seats:9,lesson:"deliver-handover"};
  assert.equal((await hr.post("/api/workshops",{...plan,zone:"Mars/Base"})).status,400);const {id}=(await hr.post("/api/workshops",plan)).data,path=`/api/workshops/${id}`;const v=(await e.get(path)).data;assert.deepEqual([v.workshop.kind,v.workshop.zone,v.workshop.objectives],["transfer","Asia/Riyadh",["Name the decision owner"]]);
  await e.post(`${path}/registration`);await x.post(`${path}/registration`);assert.equal((await hr.put(`${path}/notes`,{notes:"too early"})).code,"INVALID_STATUS");assert.equal((await hr.post(`${path}/article`,{language:"en"})).code,"INVALID_STATUS");t.run("UPDATE workshops SET at=? WHERE id=?",past,id);
  await hr.put(`${path}/registrations`,{attended:["employee"]});const secret="Three of five handovers had no decision owner. We now write the owner first.";await hr.put(`${path}/notes`,{notes:secret});assert.equal((await e.put(`${path}/notes`,{notes:"x"})).status,403);
  assert.equal((await e.get(path)).data.notes,secret);for(const c of [x,m])assert(!(await c.get(path)).raw.toString("utf8").includes("Three of five"),"not for people who were not there");
  const a=(await hr.post(`${path}/actions`,{text:"Add the owner to the form",owner:"manager",due:"2026-12-01"})).data.id;assert((await m.get("/api/notifications")).data.items.some(n=>/follow-up/.test(n.title)));assert.equal((await m.get(path)).data.notes,secret,"who follows up may read why");assert.equal((await e.put(`${path}/actions/${a}`,{done:true})).status,404);assert.equal((await m.put(`${path}/actions/${a}`,{done:true})).status,200);
  assert.equal((await x.put(`${path}/feedback`,{score:1})).code,"NOT_ATTENDED");await e.put(`${path}/feedback`,{score:2,text:"Too short"});const seen=(await hr.get(path)).data.feedback;assert.deepEqual([seen.count,seen.average,seen.texts],[1,null,[]],"one answer would name the person");
  const made=await hr.post(`${path}/article`,{language:"en",section:"handover"});assert.equal(made.status,201);const key=made.data.id;assert.equal((await hr.post(`${path}/article`,{language:"en"})).code,"EXISTS");const go=(c,status)=>c.post(`/api/knowledge/${key}/status`,{status});
  // Until publication nobody else finds the draft: not by address, list, search, workshop or profile export.
  const hidden=async c=>{assert.equal((await c.get(`/api/knowledge/${key}`)).status,404);for(const u of ["/api/knowledge","/api/knowledge?q=handover%20gaps",path,"/api/me"])assert(!(await c.get(u)).raw.toString("utf8").includes(key),u);};await hidden(e);await hidden(x);await go(hr,"review");await hidden(e);assert.equal((await go(hr,"approved")).status,403,"not by the author");
});
test("the article of the workshop reaches the department only, on its shelf, with feedback",async()=>{
  const reviewer=[...Object.values(t.as),rv];const id=t.one("SELECT article_id id FROM workshops WHERE article_id IS NOT NULL").id,shop=t.one("SELECT id FROM workshops WHERE article_id=?",id).id;let done=false;for(const c of reviewer){const r=await c.post(`/api/knowledge/${id}/status`,{status:"approved"});if(r.status===200){done=true;assert.equal((await c.post(`/api/knowledge/${id}/status`,{status:"published"})).status,200);break;}}assert(done,"a second reviewer approved");
  const seen=(await e.get(`/api/knowledge/${id}`)).data;assert.deepEqual([seen.article.section,seen.article.lesson,seen.article.audience],["handover","deliver-handover",["architecture"]]);assert.equal((await e.get(`/api/workshops/${shop}`)).data.article.id,id);
  assert.equal((await x.get(`/api/knowledge/${id}`)).status,404);assert.equal((await x.get(`/api/workshops/${shop}`)).data.article,null);assert(!(await x.get("/api/knowledge?q=handover")).raw.toString("utf8").includes(id));
  assert.equal((await hr.put(`/api/knowledge/${id}/feedback`,{useful:true})).code,"OWN_ARTICLE");await e.put(`/api/knowledge/${id}/feedback`,{useful:false,text:"An example is missing"});await e.put(`/api/knowledge/${id}/feedback`,{useful:false,text:"An example is missing"});assert.equal((await x.put(`/api/knowledge/${id}/feedback`,{useful:true})).status,404);
  const f=(await hr.get(`/api/knowledge/${id}`)).data.feedback;assert.deepEqual([f.useful,f.not,f.texts],[0,1,["An example is missing"]]);assert.deepEqual((await m.get(`/api/knowledge/${id}`)).data.feedback.texts,[],"colleagues see numbers only");
});
