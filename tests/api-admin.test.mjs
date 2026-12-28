import test,{after,before} from "node:test";
import assert from "node:assert/strict";
import {Client,PASSWORD,startTeam} from "./helpers/team.mjs";
let t,admin,hr,e;before(async()=>{t=await startTeam();({admin,hr,employee:e}=t.as);});after(()=>t.stop());
const user=async id=>(await admin.get("/api/admin/users")).data.items.find(u=>u.id===id);

test("accounts: checks, temporary password, roles take effect at once",async()=>{
  for(const [body,code] of [[{email:"employee@example.com",name:"Copy"},"EMAIL_EXISTS"],[{email:"bad",name:"Bad"},"INVALID_EMAIL"],[{email:"r@example.com",name:"Role",roles:["owner"]},"INVALID_ROLE"],[{email:"d@example.com",name:"Dep",department:"moon"},"INVALID_DEPARTMENT"],[{email:"s@example.com",name:"Stage",stage:"king"},"INVALID_STAGE"],[{email:"m@example.com",name:"Man",managerId:"nobody"},"INVALID_MANAGER"],[{email:"n@example.com",name:""},"INVALID_NAME"]])assert.equal((await admin.post("/api/admin/users",body)).code,code);
  const made=(await admin.post("/api/admin/users",{email:"New@Example.com",name:"New Person",department:"mep",stage:"junior",managerId:"manager"})).data;assert.equal(made.user.email,"new@example.com");
  const c=new Client(t.base);assert.equal((await c.login("new@example.com",made.temporaryPassword)).status,200);assert.equal((await c.get("/api/team")).code,"PASSWORD_CHANGE_REQUIRED");
  await admin.patch(`/api/admin/users/${made.user.id}`,{roles:["manager"]});assert.equal((await c.get("/api/notifications")).status,401,"a role change ends open sessions");
  assert(!(await admin.get("/api/admin/users")).raw.toString("utf8").includes("scrypt"));
});
test("nobody locks everyone out, and managers cannot form a circle",async()=>{
  assert.equal((await admin.patch("/api/admin/users/admin",{active:false})).code,"OWN_ACCOUNT");assert.equal((await admin.patch("/api/admin/users/admin",{roles:[]})).code,"OWN_ACCOUNT");
  t.run("INSERT INTO user_roles(user_id,role) VALUES('hr','admin')");const second=t.session("hr");t.run("UPDATE users SET active=0 WHERE id='admin'");assert.equal((await second.patch("/api/admin/users/hr",{roles:["hr"]})).code,"OWN_ACCOUNT");t.run("UPDATE users SET active=1 WHERE id='admin'");t.run("DELETE FROM user_roles WHERE user_id='hr' AND role='admin'");
  assert.equal((await admin.patch("/api/admin/users/employee",{managerId:"employee"})).code,"INVALID_MANAGER");assert.equal((await admin.patch("/api/admin/users/head",{managerId:"employee"})).code,"INVALID_MANAGER");
});
test("import creates people, links managers and names bad lines",async()=>{
  const r=(await admin.post("/api/admin/users/import",{rows:[{email:"i1@example.com",name:"Import One",department:"mep",manager:"i2@example.com"},{email:"i2@example.com",name:"Import Two",roles:"manager mentor"},{email:"nope",name:"Bad"},null,{email:"i3@example.com",name:"Import Three",manager:"ghost@example.com"}]})).data;
  assert.equal(r.created.length,3);assert.equal(r.created[0].user.managerId,r.created[1].user.id);assert.deepEqual(r.created[1].user.roles.sort(),["manager","mentor"]);assert.deepEqual(r.errors.map(x=>x.row).sort(),[3,4,5]);
  assert.equal((await admin.post("/api/admin/users/import",{rows:[]})).code,"INVALID_IMPORT");
});
test("reset, sign out, deactivate and erase",async()=>{
  const c=new Client(t.base);await c.login("outsider@example.com");await admin.post("/api/admin/users/outsider/sign-out");assert.equal((await c.get("/api/notifications")).status,401);
  const {temporaryPassword}=(await admin.post("/api/admin/users/outsider/reset-password")).data;assert.equal((await new Client(t.base).login("outsider@example.com",PASSWORD)).status,401);assert.equal((await new Client(t.base).login("outsider@example.com",temporaryPassword)).status,200);
  assert.equal((await admin.post("/api/admin/users/outsider/erase")).code,"STILL_ACTIVE");await admin.patch("/api/admin/users/outsider",{active:false});assert.equal((await new Client(t.base).login("outsider@example.com",temporaryPassword)).status,401);
  t.run("INSERT INTO unit_progress(user_id,unit_id,application,updated_at) VALUES('outsider','lead-trust','personal text','t')");const file=await admin.get("/api/admin/users/outsider/export"),body=JSON.parse(file.raw.toString("utf8"));assert.equal(body.data.unit_progress[0].application,"personal text");assert(!("password_hash" in body.account));assert(!file.raw.toString("utf8").includes("scrypt$"));
  await admin.post("/api/admin/users/outsider/erase");assert.equal(await user("outsider"),undefined);assert.equal(t.one("SELECT COUNT(*) n FROM unit_progress WHERE user_id='outsider'").n,0);assert(!JSON.stringify(t.all("SELECT * FROM users")).includes("outsider@example.com"));
  const events=(await admin.get("/api/admin/audit?type=user_erased")).data.items;assert.equal(events.length,1);
});
test("erasing covers every table that points to a person",()=>{
  const tables=t.all("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'chunk_index%'").map(r=>r.name),pointing=[];
  for(const table of tables)for(const f of t.all(`PRAGMA foreign_key_list(${table})`))if(f.table==="users")pointing.push(`${table}.${f.from}`);
  // After erasure these may keep the anonymous account: who assigned, reviewed, approved or wrote company content.
  const kept=new Set(["users.manager_id","assignments.assigned_by","reviews.reviewer_id","audit_events.actor_id","skill_records.by_user","plan_comments.author_id","articles.author_id","articles.approved_by","article_versions.by_user","article_events.by_user","content_items.author_id","content_items.reviewer_id","content_versions.by_user","content_events.by_user","documents.uploaded_by","documents.approved_by","settings.updated_by","workshops.created_by","onboarding.mentor_id","onboarding.created_by","onboarding_tasks.done_by","certifications.decided_by","idea_events.by_user","feedback.closed_by"]);
  const left=pointing.filter(x=>!kept.has(x)).filter(x=>{const [table,column]=x.split(".");return t.one(`SELECT COUNT(*) n FROM ${table} WHERE ${column}='outsider'`).n>0;});assert.deepEqual(left,[]);
});
test("settings: HR edits the company, only administrators switch features",async()=>{
  assert.equal((await hr.get("/api/settings/features")).code,"FORBIDDEN");assert.equal((await hr.put("/api/settings/features",{value:{ai:true}})).code,"FORBIDDEN");assert.equal((await admin.get("/api/settings/secrets")).status,404);
  assert.equal((await hr.put("/api/settings/company",{value:{policies:[{title:{en:"Leave"},url:"http://intranet"}]}})).code,"INVALID_LINK");
  await hr.put("/api/settings/company",{value:{onboarding:{welcome:{en:"Welcome",ar:"أهلًا"}},policies:[{title:{en:"Leave",ar:"الإجازات"},url:"https://intranet.example.com/leave"}],evil:"x"}});const company=(await e.get("/api/me")).data.company;assert.equal(company.onboarding.welcome.en,"Welcome");assert(!("evil" in company));
  await admin.put("/api/settings/features",{value:{ideas:false}});assert.equal((await e.get("/api/ideas")).code,"FEATURE_OFF");assert.equal((await e.get("/api/me")).data.features.ideas,false);await admin.put("/api/settings/features",{value:{ideas:true}});
  assert.equal((await admin.put("/api/settings/features",{value:{ai:true}})).code,"AI_NOT_CONFIGURED");
});
test("departments and targets can be changed without code",async()=>{
  await hr.put("/api/settings/departments",{value:{changes:{mep:{title:{en:"Building services",ar:"خدمات المباني"},confirmed:true},moon:{hidden:true}},added:[{id:"acoustics",title:{en:"Acoustics",ar:"الصوتيات"},skills:["coordination","flying"],technical:["connect-listen","nothing"]}]}});
  const d=(await e.get("/api/me")).data.departments;assert.equal(d.changes.mep.title.en,"Building services");assert(!d.changes.moon);assert.deepEqual([d.added[0].skills,d.added[0].technical],[["coordination"],["connect-listen"]]);assert.equal((await admin.patch("/api/admin/users/employee",{department:"acoustics"})).status,200);await admin.patch("/api/admin/users/employee",{department:"architecture"});
  await hr.put("/api/settings/departments",{value:{changes:{mep:{skills:["coordination","flying"],technical:["connect-listen","nothing"],ai:[]}},added:[]}});const own=(await e.get("/api/me")).data.departments.changes.mep;assert.deepEqual([own.skills,own.technical,own.ai,own.digital],[["coordination"],["connect-listen"],[],undefined],"a path keeps only known lessons and skills");
  assert.equal((await hr.put("/api/settings/departments",{value:{added:[{id:"mep",title:{en:"X",ar:"س"}}]}})).code,"INVALID_DEPARTMENT");
  await hr.put("/api/settings/skillTargets",{value:{intermediate:{coordination:4,listening:0,flying:5,quality:9}}});assert.deepEqual((await t.session("employee").get("/api/me")).data.skillTargets,{coordination:4,listening:0});
});
test("overview and audit log",async()=>{
  const o=(await admin.get("/api/admin/overview")).data;assert.equal(o.release,"5.0");assert.equal(o.ai.configured,false);assert(o.databaseSize>0&&o.people>=9);
  const first=(await admin.get("/api/admin/audit")).data;assert(first.items.length>10&&first.types.includes("setting_changed"));const older=(await admin.get(`/api/admin/audit?before=${first.items[3].id}`)).data.items;assert(older[0].id<first.items[3].id);
  const csv=(await admin.get("/api/admin/audit/export"));assert.match(csv.headers.get("content-type"),/text\/csv/);assert(csv.raw.toString("utf8").split("\r\n").length>10);assert.deepEqual(t.logged,[]);
});
test("people download their own data, and learn when an administrator does it",async()=>{
  t.run("INSERT INTO unit_progress(user_id,unit_id,application,updated_at) VALUES('employee','lead-coach','my own words','t')");const own=JSON.parse((await e.get("/api/me/export")).raw.toString("utf8"));assert.equal(own.account.email,"employee@example.com");assert.equal(own.data.unit_progress[0].application,"my own words");assert(!("password_hash" in own.account)&&own.data.sessions.length&&!own.data.sessions.some(s=>"id_hash" in s||"csrf_hash" in s));assert(own.data.activity.some(a=>a.event_type==="personal_data_exported"));for(const name of ["reviews","mentor_sessions","onboarding_tasks","idea_events","evidence","skill_records"])assert(Array.isArray(own.data[name]),name);
  assert(!(await e.get("/api/notifications")).data.items.some(n=>/downloaded/.test(n.title)));await admin.get("/api/admin/users/employee/export");assert((await e.get("/api/notifications")).data.items.some(n=>/downloaded a copy of your data/.test(n.title)));
});
test("career stages can be renamed, hidden and given other lessons, but never all disappear",async()=>{
  await hr.put("/api/settings/departments",{value:{stages:{senior:{title:{en:"Principal",ar:"رئيسي"},lessons:["connect-listen","nothing"]},intern:{hidden:true},moon:{hidden:true}}}});
  const {stages}=(await e.get("/api/me")).data.departments;assert.deepEqual(stages.senior,{title:{en:"Principal",ar:"رئيسي"},hidden:false,lessons:["connect-listen"]});assert.equal(stages.intern.hidden,true);assert(!("moon" in stages));
  const all=Object.fromEntries(["intern","junior","intermediate","senior","team-leader","section-head","department-manager","director"].map(id=>[id,{hidden:true}]));assert.equal((await hr.put("/api/settings/departments",{value:{stages:all}})).code,"INVALID_STAGE");await hr.put("/api/settings/departments",{value:{}});
});
test("test rules: pass mark, answers and waiting time follow the company; finished lessons stay finished",async()=>{
  assert.deepEqual((await e.get("/api/me")).data.testRules,{pass:80,reveal:3,wait:0});assert.equal((await e.put("/api/settings/tests",{value:{pass:50}})).code,"FORBIDDEN");
  const lesson="craft-brief",text="I turned three client wishes into criteria that we can test, and the client confirmed them in writing.";await e.put(`/api/progress/${lesson}`,{readConfirmed:true,application:text});const first=await e.post(`/api/quizzes/${lesson}/attempts`,{answers:t.answers(lesson,3)});assert.deepEqual([first.data.passed,first.data.score],[false,60]);
  const row=()=>t.one("SELECT completed_at FROM unit_progress WHERE user_id='employee' AND unit_id=?",lesson);assert(!row().completed_at);
  const saved=(await hr.put("/api/settings/tests",{value:{pass:10,reveal:1,wait:99999}})).data.value;assert.deepEqual(saved,{pass:50,reveal:1,wait:168},"values outside the limits move to the limit");
  await hr.put("/api/settings/tests",{value:{pass:60,reveal:1,wait:0}});assert(row().completed_at,"a lower pass mark completes lessons that fulfil it");
  await hr.put("/api/settings/tests",{value:{pass:100,reveal:1,wait:24}});assert(row().completed_at,"a higher one takes nothing away");const strict=(await e.post(`/api/quizzes/${lesson}/attempts`,{answers:t.answers(lesson,3)})).data;assert.equal(strict.passed,false);assert.equal(strict.revealed,true,"answers appear after the first attempt now");
  const start=()=>e.post("/api/tests",{kind:"final",ref:"onboarding"}),open=(await start()).data;await e.post(`/api/tests/${open.id}/submit`,{answers:t.answersTo(open.questions,1)});const wait=await start();assert.deepEqual([wait.status,wait.code],[409,"WAIT"]);assert.equal((await e.post("/api/tests",{kind:"module",ref:"soft.communicate"})).status,201,"only the final test waits");
  await hr.put("/api/settings/tests",{value:{}});assert.equal((await start()).status,201);
});
test("retention: administrators set the periods, old entries go, and the log says so",async()=>{
  assert.equal((await hr.get("/api/settings/retention")).code,"FORBIDDEN");assert.deepEqual((await admin.put("/api/settings/retention",{value:{notifications:5,audit:7,aiUsage:400}})).data.value,{notifications:30,audit:90,aiUsage:400},"short periods are raised to a safe minimum");
  const old=new Date(Date.now()-100*86400000).toISOString();t.run("INSERT INTO audit_events(event_type,target_type,created_at) VALUES('login_success','session',?)",old);t.run("INSERT INTO notifications(id,user_id,kind,title_en,title_ar,created_at,read_at) VALUES('old-read','employee','content','x','س',?,?)",old,old);t.run("INSERT INTO notifications(id,user_id,kind,title_en,title_ar,created_at) VALUES('old-unread','employee','content','x','س',?)",old);
  t.team.api.housekeeping();assert.equal(t.one("SELECT COUNT(*) n FROM audit_events WHERE created_at=?",old).n,0);assert.equal(t.one("SELECT COUNT(*) n FROM notifications WHERE id='old-read'").n,0);assert.equal(t.one("SELECT COUNT(*) n FROM notifications WHERE id='old-unread'").n,1,"unread notices stay");assert.equal(t.one("SELECT COUNT(*) n FROM audit_events WHERE event_type='retention_applied'").n,1);
});
