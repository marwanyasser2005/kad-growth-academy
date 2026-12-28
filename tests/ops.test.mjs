// Running the service: settings that are refused, log files, backups, the restore drill and the status check.
// Everything happens in temporary folders with invented people.
import test,{after} from "node:test";
import assert from "node:assert/strict";
import {execFile} from "node:child_process";
import {existsSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import {parseEnv,promisify} from "node:util";
import {DatabaseSync} from "node:sqlite";
import {checkEnvironment,fileLog} from "../backend/lib/environment.mjs";
import {describe as look,differences,drill} from "../backend/drill.mjs";
import {databaseFile} from "../backend/db.mjs";
import {startTeam} from "./helpers/team.mjs";
const root=resolve(import.meta.dirname,".."),folders=[],folder=()=>{const f=mkdtempSync(join(tmpdir(),"kad-ops-"));folders.push(f);return f;};after(()=>folders.forEach(f=>rmSync(f,{recursive:true,force:true})));
const program=(file,args,env)=>promisify(execFile)(process.execPath,["--disable-warning=ExperimentalWarning",file,...args],{cwd:root,env:{...process.env,...env}}).then(r=>({code:0,out:r.stdout+r.stderr}),e=>({code:e.code,out:e.stdout+e.stderr}));

test("production and staging refuse settings that expose people or lose data",()=>{
  const good={KAD_ENVIRONMENT:"production",KAD_ORIGIN:"https://a.example.com",KAD_COOKIE_SECURE:"true",KAD_TRUST_PROXY:"true",KAD_DATA_DIR:"/var/lib/kad"},n=x=>checkEnvironment({...good,...x}).problems.length;assert.equal(n({}),0);
  for(const bad of [{KAD_ORIGIN:"http://a.example.com"},{KAD_COOKIE_SECURE:"false"},{KAD_DATA_DIR:""},{KAD_DATA_DIR:"data"},{KAD_DATA_DIR:join(root,"backend/data")},{KAD_OIDC_ALLOW_HTTP:"true"},{KAD_ENVIRONMENT:"prod"}])assert.equal(n(bad),1,JSON.stringify(bad));
  assert.equal(n({KAD_ENVIRONMENT:"staging",KAD_MAIL:"smtp"}),1);assert.equal(checkEnvironment({KAD_ENVIRONMENT:"development",KAD_TEAM_HOST:"0.0.0.0"}).problems.length,1,"a development server never answers the network");assert.deepEqual(checkEnvironment({}),{name:"",problems:[],warnings:[]});assert.equal(checkEnvironment({KAD_TEAM_HOST:"0.0.0.0"}).warnings.length,1);
  for(const name of ["development","staging","production"]){const env=parseEnv(readFileSync(join(root,`deploy/env/${name}.env.example`),"utf8"));assert.deepEqual(checkEnvironment(env).problems,[],name);assert(!/PASSWORD|SECRET|API_KEY/.test(JSON.stringify(env)));}
});
test("the service itself stops with a reason",async()=>{const r=await program("backend/server.mjs",[],{KAD_ENVIRONMENT:"production",KAD_DATA_DIR:folder()});assert.equal(r.code,1);assert.match(r.out,/did not start[\s\S]*https:\/\//);});
test("one log file a day, and old ones go",()=>{const dir=folder();let day="2026-01-01";const line=fileLog(dir,2,()=>new Date(`${day}T10:00:00Z`));writeFileSync(join(dir,"other.txt"),"keep");line("a");line("b");for(day of ["2026-01-02","2026-01-05"])line("c");assert.deepEqual(readdirSync(dir).sort(),["kad-elevate-2026-01-05.log","other.txt"]);});

test("backup, drill and status from the command line, without a change to the live database",async()=>{
  const dir=folder(),env={KAD_DATA_DIR:dir,KAD_TEAM_PORT:"3999"},none=await program("backend/backup.mjs",[],env);assert.equal(none.code,1,"no database, no quiet success");assert.equal(JSON.parse(readFileSync(join(dir,"last-backup.json"),"utf8")).ok,false);
  const t=await startTeam();t.run("INSERT INTO notifications(id,user_id,kind,title_en,title_ar,created_at) VALUES('n1','employee','content','x','x','2026-01-01')");await t.approve("lead-trust");const at="2026-01-01T00:00:00.000Z";t.run("INSERT INTO unit_progress(user_id,unit_id,read_confirmed,application,best_score,completed_at,updated_at) VALUES('employee','lead-trust',1,'text',90,?,?)",at,at);new DatabaseSync(databaseFile(t.dataDir),{readOnly:true}).prepare("VACUUM INTO ?").run(databaseFile(dir));await t.stop();
  const before=look(databaseFile(dir)),made=await program("backend/backup.mjs",["--keep","2"],env);assert.equal(made.code,0,made.out);const files=readdirSync(join(dir,"backups"));assert.equal(files.length,1);
  const live=await program("backend/drill.mjs",[],env);assert.equal(live.code,0,live.out);assert.match(live.out,/can be restored[\s\S]*9 active accounts/);assert(!/@example\.com|Person/.test(live.out),"no personal data in the report");const old=await program("backend/drill.mjs",[join(dir,"backups",files[0])],env);assert.equal(old.code,0,old.out);assert.deepEqual(look(databaseFile(dir)),before);
  const status=await program("backend/status.mjs",[],env);assert.equal(status.code,1);assert.match(status.out,/does not answer on port 3999/);assert(!/backup/.test(status.out),"the backup is fresh");
});
test("the drill finds what is missing",async()=>{
  const t=await startTeam(),dir=folder(),copy=databaseFile(dir);new DatabaseSync(databaseFile(t.dataDir),{readOnly:true}).prepare("VACUUM INTO ?").run(copy);await t.stop();const good=look(copy),db=new DatabaseSync(copy);db.exec("PRAGMA foreign_keys=OFF; DELETE FROM users WHERE id='employee'; DELETE FROM user_roles WHERE role='admin'; DROP INDEX idx_followups");const worse=look(copy);db.close();
  const diff=differences(good,worse);assert(diff.some(d=>/^users: 9 rows became 8/.test(d))&&diff.some(d=>/idx_followups/.test(d)),diff.join());assert(worse.brokenLinks===0||worse.brokenLinks>0);const r=await drill({source:copy});assert.equal(r.ok,false);assert(r.problems.some(p=>/administrator/.test(p)));writeFileSync(copy,"not a database");await assert.rejects(drill({source:copy}));
});
test("the files for Windows and Linux point to things that exist",()=>{
  const files=["linux/kad-elevate.service","linux/kad-elevate-backup.service","windows/install.ps1"].map(f=>readFileSync(join(root,"deploy",f),"utf8")).join("\n");for(const f of new Set(files.match(/backend[\\/][a-z]+\.mjs/g)))assert(existsSync(join(root,f.replace("\\","/"))),f);assert(!/0\.0\.0\.0/.test(files));const scripts=JSON.parse(readFileSync(join(root,"package.json"),"utf8")).scripts;for(const s of ["team:drill","team:status","team:backup","team:restore"])assert(scripts[s],s);
});
