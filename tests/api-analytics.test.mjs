import test,{after,before} from "node:test";
import assert from "node:assert/strict";
import {unzipOne} from "../backend/lib/extract.mjs";
import {startTeam} from "./helpers/team.mjs";
let t,hr,head;const day=n=>new Date(Date.now()-n*86400000).toISOString();
before(async()=>{
  t=await startTeam();({hr,head}=t.as);const {run}=t,add=(user,lesson,best,done,at=day(3))=>run("INSERT INTO unit_progress(user_id,unit_id,read_confirmed,application,best_score,completed_at,updated_at) VALUES(?,?,1,?,?,?,?)",user,lesson,"a".repeat(90),best,done?at:null,at);
  add("employee","connect-listen",100,true);add("employee","lead-trust",60,false);add("manager","connect-listen",80,true,day(40));add("outsider","solve-frame",90,true);
  run("INSERT INTO assignments(id,user_id,unit_id,due_at,assigned_by,status,created_at) VALUES('a1','employee','connect-listen',?,'manager','completed',?),('a2','employee','lead-coach',?,'manager','assigned',?)",day(1).slice(0,10),day(9),day(2).slice(0,10),day(9));
});
after(()=>t.stop());
test("the numbers equal the records",async()=>{
  const d=(await hr.get("/api/analytics")).data;assert.equal(d.scope,"all");assert.equal(d.people,9);assert.equal(d.active,3);assert.equal(d.completions,3);assert.equal(d.learners,3);assert.equal(d.average,Math.round((100+60+80+90)/4));
  assert.deepEqual([d.assignments.total,d.assignments.done,d.assignments.onTime,d.assignments.late],[2,1,1,1]);const soft=d.academies.find(a=>a.id==="soft");assert.equal(soft.completed,3);assert.equal(d.months.length,12);assert.equal(d.months.reduce((n,m)=>n+m.completed,0),3);
});
test("a head sees only the own department",async()=>{
  const d=(await head.get("/api/analytics")).data;assert.equal(d.scope,"department");assert(d.rows.every(r=>r.department==="architecture"));assert(!JSON.stringify(d).includes("Outsider"));assert(!(await head.get("/api/analytics/export?format=csv")).raw.toString("utf8").includes("Outsider"));
});
test("groups under five people are never shown alone",async()=>{
  const d=(await hr.get("/api/analytics")).data;assert(!d.departments.some(x=>x.id==="mep"),"two people in MEP");assert(d.departments.every(x=>x.people>=5||x.id==="small"),JSON.stringify(d.departments));assert(d.skills.every(s=>s.people>=5||s.average===null));
});
test("filters narrow the result",async()=>{
  const get=async q=>(await hr.get(`/api/analytics?${q}`)).data;assert.equal((await get(`from=${day(10).slice(0,10)}`)).completions,2);assert.equal((await get("department=mep")).completions,1);assert.equal((await get("stage=intermediate")).people,1);assert.equal((await get("academy=lead")).completions,0);assert((await get("status=late")).rows.every(r=>r.status==="late"));
  assert.equal((await hr.get("/api/analytics?from=yesterday")).code,"INVALID_DATE");
});
test("CSV and Excel files are correct and safe",async()=>{
  t.run("UPDATE users SET name='=HYPERLINK(\"http://x\")' WHERE id='outsider'");const csv=await hr.get("/api/analytics/export?format=csv&lang=en"),text=csv.raw.toString("utf8");assert(text.startsWith("\ufeff"));assert(text.includes("'=HYPERLINK"),"a name cannot run as a formula");
  const xlsx=(await hr.get("/api/analytics/export?format=xlsx&lang=ar")).raw;assert.equal(xlsx.toString("latin1",0,2),"PK");const sheet=unzipOne(xlsx,"xl/worksheets/sheet2.xml").toString("utf8");assert(sheet.includes("rightToLeft"));assert(!/<f>/.test(sheet));assert(unzipOne(xlsx,"[Content_Types].xml"));assert(unzipOne(xlsx,"xl/workbook.xml").toString("utf8").includes("الملخص"));
  assert.deepEqual(t.logged,[]);
});
