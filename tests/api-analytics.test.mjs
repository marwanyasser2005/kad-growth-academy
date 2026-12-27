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
test("results: before and after, what stays after a week, and verified levels against targets",async()=>{
  const exam=(user,kind,ref,percent,days,passed=0)=>t.run("INSERT INTO test_sessions(id,user_id,kind,ref,questions,started_at,submitted_at,percent,correct,total,passed,wrong) VALUES(?,?,?,?,'[]',?,?,?,5,10,?,'[]')",`x-${user}-${kind}-${ref}-${days}`,user,kind,ref,day(days),day(days),percent,passed);
  exam("employee","base","security",40,30);exam("employee","base","security",90,20);exam("employee","final","security",70,10);exam("employee","final","security",90,5,1);exam("manager","base","security",50,30);exam("employee","review","connect-listen.7",67,1);exam("manager","review","connect-listen.7",100,1);exam("manager","review","connect-listen.30",33,1);
  t.run("INSERT INTO quiz_attempts(id,user_id,unit_id,score,answer_count,created_at) VALUES('q1','employee','lead-trust',40,5,?),('q2','employee','lead-trust',100,5,?)",day(4),day(3));t.run("INSERT INTO skill_records(id,user_id,skill,level,source,by_user,created_at) VALUES('s1','employee','coordination',1,'manager','manager',?),('s2','employee','coordination',5,'manager','manager',?)",day(9),day(2));
  const d=(await hr.get("/api/analytics")).data;assert.deepEqual(d.improvement,{pairs:1,before:40,after:90},"first baseline against best final test, only for people with both");assert.deepEqual(d.retention,[{days:7,checks:2,average:84},{days:30,checks:1,average:33}]);assert.deepEqual(d.firstTry,{checks:1,average:40});
  const gap=d.gaps.find(g=>g.skill==="coordination"),level=d.levels.find(l=>l.skill==="coordination");assert.equal(gap.reached,1);assert.equal(gap.below,0,"the latest record counts");assert.equal(gap.people,gap.reached+gap.below+gap.open);assert.deepEqual(level.counts,[0,0,0,0,1]);
  assert.equal(d.hours,Math.round(d.rows.filter(r=>r.status==="completed").reduce((n,r)=>n+t.library.card(r.lesson).minutes,0)/6)/10);assert.deepEqual(d.readiness.map(r=>r.area),["ai","digital","security"]);assert(!(await head.get("/api/analytics")).data.levels.length,"a head sees no distribution for fewer than five people");
  assert.equal((await hr.get("/api/analytics?academy=lead")).data.improvement.pairs,0);
});
test("the team page names skills to work on without self-ratings",async()=>{
  const d=(await t.as.manager.get("/api/team")).data;assert.equal(d.months.length,6);assert(d.gaps.length&&d.gaps.length<=8);assert(d.gaps.every(g=>g.reached<g.people));assert(!/self/i.test(JSON.stringify(d.gaps)));assert.equal((await t.as.employee.get("/api/team")).code,"FORBIDDEN");
});
