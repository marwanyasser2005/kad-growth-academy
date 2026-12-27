import test,{before,after} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {DatabaseSync} from "node:sqlite";
import {createTeamServer} from "../backend/server.mjs";
import {openDatabase} from "../backend/db.mjs";
import {hashPassword} from "../backend/security.mjs";
import {academyQuestions,academyUnits} from "../src/data/academy.mjs";

const PASSWORD="Correct-horse-9!",dataDir=mkdtempSync(join(tmpdir(),"kad-api-"));
let team,base,admin,manager,learner,outsider;const logged=[];
class Client{
 cookie="";csrf="";
 async call(method,path,body,headers={}){
  const response=await fetch(base+path,{method,headers:{...(this.cookie?{cookie:this.cookie}:{}),...(this.csrf?{"x-csrf-token":this.csrf}:{}),...(body===undefined?{}:{"content-type":"application/json"}),...headers},body:body===undefined?undefined:typeof body==="string"?body:JSON.stringify(body)});
  return {status:response.status,headers:response.headers,data:await response.json()};
 }
 async login(email,password){
  const result=await this.call("POST","/api/auth/login",{email,password});
  if(result.status===200){this.cookie=result.headers.get("set-cookie").split(";")[0];this.csrf=result.data.csrfToken;this.user=result.data.user;}
  return result;
 }
}
const answersFor=(unitId,right=5)=>Object.fromEntries(academyQuestions[unitId].map((q,i)=>[q.id,i<right?q.correctId:q.options.find(o=>o.id!==q.correctId).id]));
async function person(email,extra={}){
 const made=await admin.call("POST","/api/admin/users",{email,name:email.split("@")[0],role:"learner",...extra});assert.equal(made.status,201);
 const client=new Client();assert.equal((await client.login(email,made.data.temporaryPassword)).status,200);
 assert.equal((await client.call("POST","/api/auth/password",{currentPassword:made.data.temporaryPassword,newPassword:PASSWORD})).status,200);
 client.id=made.data.user.id;client.temporary=made.data.temporaryPassword;return client;
}
before(async()=>{
 const {db,close}=openDatabase(dataDir),stamp=new Date().toISOString();
 db.prepare("INSERT INTO users(id,email,name,role,password_hash,must_change_password,active,created_at,updated_at) VALUES('admin','admin@test.example','Admin','admin',?,0,1,?,?)").run(await hashPassword(PASSWORD),stamp,stamp);close();
 team=createTeamServer({dataDir,log:error=>logged.push(error)});
 await new Promise(done=>team.server.listen(0,"127.0.0.1",done));base=`http://127.0.0.1:${team.server.address().port}`;
 admin=new Client();assert.equal((await admin.login("admin@test.example",PASSWORD)).status,200);
 manager=await person("manager@test.example",{role:"manager",department:"architecture"});
 learner=await person("learner@test.example",{managerId:manager.id,department:"mep",stage:"emerging"});
 outsider=await person("outsider@test.example");
});
after(async()=>{await team.close();rmSync(dataDir,{recursive:true,force:true});});

test("health and catalog are public and never contain answers",async()=>{
 const guest=new Client();assert.equal((await guest.call("GET","/api/health")).data.mode,"team");
 const catalog=await guest.call("GET","/api/catalog");assert.equal(catalog.data.tracks.flatMap(t=>t.units).length,academyUnits.length);
 assert(!/"(correctId|explanation)":/.test(JSON.stringify(catalog.data)));
});
test("malformed requests are client errors, not server errors",async()=>{
 const guest=new Client();
 assert.equal((await guest.call("GET","/api/me",undefined,{cookie:"kad_session=%E0%A4%A"})).status,401);
 assert.equal((await guest.call("POST","/api/auth/login","null")).status,400);
 assert.equal((await guest.call("POST","/api/auth/login","{")).status,400);
 assert.equal((await guest.call("GET","/%E0%A4%A")).status,400);
 assert.equal((await learner.call("PUT","/api/progress/%E0%A4%A",{})).status,400);
 assert.equal((await learner.call("PATCH","/api/me",{})).status,405);
 assert.equal((await learner.call("GET","/api/none")).status,404);
 assert.equal((await learner.call("PUT","/api/progress/lead-purpose","x".repeat(300000))).status,413);
 assert.equal((await guest.call("GET","/..%2f..%2fpackage.json")).status,404);
 assert.deepEqual(logged,[]);
});
test("writes need a session, the CSRF token and the same origin",async()=>{
 assert.equal((await new Client().call("PUT","/api/progress/lead-purpose",{})).status,401);
 assert.equal((await learner.call("PUT","/api/progress/lead-purpose",{},{"x-csrf-token":"wrong"})).status,403);
 assert.equal((await learner.call("PUT","/api/progress/lead-purpose",{},{origin:"https://evil.example"})).data.error.code,"ORIGIN");
 assert.equal((await learner.call("GET","/api/me")).data.csrfToken,learner.csrf,"a reload recovers the token");
});
test("a temporary password opens nothing except the password change",async()=>{
 const made=await admin.call("POST","/api/admin/users",{email:"new@test.example",name:"New Person",role:"manager"}),client=new Client();
 await client.login("new@test.example",made.data.temporaryPassword);
 for(const [method,path,body] of [["GET","/api/manager/team"],["PUT","/api/progress/lead-purpose",{}],["GET","/api/evidence"]])assert.equal((await client.call(method,path,body)).data.error.code,"PASSWORD_CHANGE_REQUIRED");
 assert.equal((await client.call("GET","/api/me")).data.user.mustChangePassword,true);
 assert.equal((await client.call("POST","/api/auth/password",{currentPassword:made.data.temporaryPassword,newPassword:"weak"})).data.error.code,"WEAK_PASSWORD");
 assert.equal((await client.call("POST","/api/auth/password",{currentPassword:made.data.temporaryPassword,newPassword:made.data.temporaryPassword})).data.error.code,"SAME_PASSWORD");
});
test("roles are enforced on the server",async()=>{
 for(const path of ["/api/manager/team","/api/manager/evidence","/api/manager/report","/api/admin/users","/api/admin/audit"])assert.equal((await learner.call("GET",path)).status,403,path);
 assert.equal((await manager.call("GET","/api/admin/users")).status,403);
 assert.equal((await manager.call("POST","/api/admin/users",{email:"x@y.example",name:"xx"})).status,403);
 assert.deepEqual((await manager.call("GET","/api/manager/team")).data.members.map(m=>m.id),[learner.id]);
 assert.equal((await manager.call("GET",`/api/manager/members/${outsider.id}`)).status,404);
 assert.equal((await manager.call("POST","/api/assignments",{userIds:[outsider.id],unitIds:["lead-purpose"]})).status,404);
});
test("quiz grading hides answers until a pass or the third attempt",async()=>{
 const path="/api/quizzes/connect-listen/attempts";
 assert.equal((await learner.call("POST",path,{})).data.error.code,"INCOMPLETE_QUIZ");
 for(const revealed of [false,false,true]){
  const result=await learner.call("POST",path,{answers:answersFor("connect-listen",2)});
  assert.equal(result.data.score,40);assert.equal(result.data.revealed,revealed);assert.equal(result.data.results.some(r=>"correctId" in r),revealed);
 }
 const passed=await learner.call("POST","/api/quizzes/solve-frame/attempts",{answers:answersFor("solve-frame",4)});assert(passed.data.passed&&passed.data.revealed);
});
test("completion needs all three steps and closes the assignment",async()=>{
 const made=await manager.call("POST","/api/assignments",{userIds:[learner.id],unitIds:["lead-purpose","lead-trust"],dueAt:"2020-01-05"});assert.deepEqual(made.data,{created:2,skipped:0});
 assert.deepEqual((await manager.call("POST","/api/assignments",{userIds:[learner.id],unitIds:["lead-purpose"]})).data,{created:0,skipped:1});
 assert.equal((await manager.call("GET","/api/manager/team")).data.members[0].overdue,2);
 await learner.call("PUT","/api/progress/lead-purpose",{application:"a".repeat(90)});
 await learner.call("PUT","/api/progress/lead-purpose",{readConfirmed:true});
 let me=(await learner.call("GET","/api/me")).data,row=me.progress.find(p=>p.unit_id==="lead-purpose");
 assert.equal(row.application.length,90,"saving one step keeps the other");assert.equal(row.completed_at,null);
 await learner.call("POST","/api/quizzes/lead-purpose/attempts",{answers:answersFor("lead-purpose")});
 me=(await learner.call("GET","/api/me")).data;assert(me.progress.find(p=>p.unit_id==="lead-purpose").completed_at);
 assert.equal(me.assignments.find(a=>a.unit_id==="lead-purpose").status,"completed");
 const open=me.assignments.find(a=>a.unit_id==="lead-trust");assert.equal((await manager.call("DELETE",`/api/assignments/${open.id}`)).status,200);
 assert.equal((await manager.call("POST","/api/assignments",{userIds:[learner.id],unitIds:["lead-trust"],dueAt:"next week"})).data.error.code,"INVALID_DATE");
});
test("evidence is private until shared, and reviews reach the learner",async()=>{
 const text="A specific action, on a named sheet, with a date.",made=await learner.call("POST","/api/evidence",{unitId:"lead-purpose",summary:text,result:text,nextStep:text});assert.equal(made.status,201);
 assert.equal((await manager.call("GET","/api/manager/evidence")).data.evidence.length,0);
 assert.equal((await manager.call("POST",`/api/reviews/${made.data.id}`,{decision:"acknowledged",comment:"Looks good to me"})).status,404);
 assert.equal((await outsider.call("PUT",`/api/evidence/${made.data.id}`,{shared:true})).status,404);
 await learner.call("PUT",`/api/evidence/${made.data.id}`,{shared:true});
 assert.equal((await manager.call("GET","/api/manager/evidence")).data.evidence.length,1);
 assert.equal((await manager.call("POST",`/api/reviews/${made.data.id}`,{decision:"revise",comment:"Please add the result"})).status,201);
 const mine=(await learner.call("GET","/api/evidence")).data.evidence[0];assert.equal(mine.reviews[0].decision,"revise");assert.equal(mine.reviews[0].reviewer,"manager");
 const detail=await manager.call("GET",`/api/manager/members/${learner.id}`);assert(!JSON.stringify(detail.data).includes("aaaa"),"application text stays private");
});
test("report totals match the visible team only",async()=>{
 const report=(await manager.call("GET","/api/manager/report")).data;assert.equal(report.people,1);
 assert.deepEqual(report.departments.map(d=>[d.department,d.people,d.completed]),[["mep",1,1]]);assert.equal(report.byUnit.find(u=>u.unitId==="lead-purpose").averageBest,100);
 assert.equal((await admin.call("GET","/api/manager/report")).data.people>=4,true);
});
test("administrators manage accounts without locking everyone out",async()=>{
 assert.equal((await admin.call("POST","/api/admin/users",{email:"learner@test.example",name:"Copy"})).status,409);
 assert.equal((await admin.call("POST","/api/admin/users",{email:"bad",name:"Bad"})).data.error.code,"INVALID_EMAIL");
 assert.equal((await admin.call("POST","/api/admin/users",{email:"r@test.example",name:"Role",role:"owner"})).data.error.code,"INVALID_ROLE");
 assert.equal((await admin.call("PATCH","/api/admin/users/admin",{active:false})).data.error.code,"OWN_ACCOUNT");
 assert.equal((await admin.call("PATCH",`/api/admin/users/${learner.id}`,{managerId:learner.id})).data.error.code,"INVALID_MANAGER");
 const temp=await person("temp@test.example"),reset=await admin.call("POST",`/api/admin/users/${temp.id}/reset-password`,{});
 assert.equal((await temp.call("GET","/api/me")).status,401,"reset ends open sessions");
 assert.equal((await new Client().login("temp@test.example",PASSWORD)).status,401);assert.equal((await new Client().login("temp@test.example",reset.data.temporaryPassword)).status,200);
 assert.equal((await admin.call("POST",`/api/admin/users/${temp.id}/erase`,{})).data.error.code,"STILL_ACTIVE");
 await admin.call("PATCH",`/api/admin/users/${temp.id}`,{active:false});assert.equal((await new Client().login("temp@test.example",reset.data.temporaryPassword)).status,401);
 assert.equal((await admin.call("POST",`/api/admin/users/${temp.id}/erase`,{})).status,200);
 assert(!JSON.stringify((await admin.call("GET","/api/admin/users")).data).includes("temp@test.example"));
 assert((await admin.call("GET","/api/admin/audit")).data.events.some(e=>e.type==="user_erased"));
});
test("import creates people, links managers and reports bad rows",async()=>{
 const result=await admin.call("POST","/api/admin/users/import",{rows:[{email:"i1@test.example",name:"Import One",department:"mep",managerEmail:"i2@test.example"},{email:"i2@test.example",name:"Import Two",role:"manager"},{email:"nope",name:"Bad"},null]});
 assert.equal(result.data.created.length,2);assert.equal(result.data.created[0].user.managerId,result.data.created[1].user.id);
 assert.deepEqual(result.data.errors.map(e=>e.row),[3,4]);
});
test("failed sign-ins are limited per account; successful ones are not counted",async()=>{
 for(let i=0;i<10;i++)assert.equal((await new Client().login("outsider@test.example",PASSWORD)).status,200);
 for(let i=0;i<8;i++)assert.equal((await new Client().login("ghost@test.example","x")).status,401);
 assert.equal((await new Client().login("ghost@test.example","x")).status,429);
 assert.equal((await new Client().login("outsider@test.example",PASSWORD)).status,200,"colleagues on the same network can still sign in");
});
test("a 2.1 database upgrades in place and keeps its data",async()=>{
 const dir=mkdtempSync(join(tmpdir(),"kad-old-")),old=new DatabaseSync(join(dir,"kad-elevate.sqlite"));
 old.exec(`CREATE TABLE users(id TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE COLLATE NOCASE,name TEXT NOT NULL,role TEXT NOT NULL,manager_id TEXT,password_hash TEXT NOT NULL,must_change_password INTEGER NOT NULL DEFAULT 1,active INTEGER NOT NULL DEFAULT 1,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);
 CREATE TABLE assignments(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,unit_id TEXT NOT NULL,due_at TEXT,assigned_by TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'assigned',created_at TEXT NOT NULL);
 INSERT INTO users VALUES('u','u@x.example','Old','admin',NULL,'h',0,1,'t','t');INSERT INTO assignments VALUES('a','u','lead-purpose',NULL,'u','assigned','t'),('b','u','lead-purpose',NULL,'u','assigned','t');`);old.close();
 for(let i=0;i<2;i++){const {db,close}=openDatabase(dir);assert.equal(db.prepare("SELECT department FROM users WHERE id='u'").get().department,"");assert.equal(db.prepare("SELECT COUNT(*) n FROM assignments WHERE status='assigned'").get().n,1);close();}
 rmSync(dir,{recursive:true,force:true});
});
