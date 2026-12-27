// Old databases are upgraded in place, nothing is lost, and the way back stays open.
import test from "node:test";
import assert from "node:assert/strict";
import {copyFileSync,existsSync,mkdtempSync,readFileSync,rmSync,statSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {DatabaseSync} from "node:sqlite";
import {createApi} from "../backend/api.mjs";
import {SCHEMA_VERSION,openDatabase} from "../backend/db.mjs";
const OLD=readFileSync(new URL("fixtures/release-3.0.sql",import.meta.url),"utf8"),IDS=JSON.parse(readFileSync(new URL("fixtures/release-3.0-ids.json",import.meta.url),"utf8")),TABLES=["users","unit_progress","quiz_attempts","assignments","evidence","reviews","preferences","audit_events"];
function folder(run){const dir=mkdtempSync(join(tmpdir(),"kad-old-"));try{return run(dir,join(dir,"kad-elevate.sqlite"));}finally{rmSync(dir,{recursive:true,force:true});}}
const write=(file,sql)=>{const db=new DatabaseSync(file);db.exec(sql);db.close();},shape=db=>JSON.stringify(db.prepare("SELECT type,name,sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY name").all());

test("a 3.0 database keeps every row and gets the new roles",()=>folder((dir,file)=>{
  write(file,OLD);const before=new DatabaseSync(file),rows=Object.fromEntries(TABLES.map(t=>[t,before.prepare(`SELECT * FROM ${t}`).all()]));before.close();
  const d=openDatabase(dir);assert.equal(d.upgradedFrom,1);assert.equal(d.one("PRAGMA user_version").user_version,SCHEMA_VERSION);
  for(const t of TABLES){const now=d.all(`SELECT * FROM ${t}`);assert.equal(now.length,rows[t].length,t);rows[t].forEach((row,i)=>{for(const [k,v] of Object.entries(row))assert.deepEqual(now[i][k],v,`${t}.${k}`);});}
  assert.deepEqual(d.all("SELECT user_id,role FROM user_roles ORDER BY user_id,role").map(r=>`${r.user_id} ${r.role}`),["u1 admin","u1 hr","u2 manager"]);assert.equal(d.one("PRAGMA integrity_check").integrity_check,"ok");assert.deepEqual(d.all("PRAGMA foreign_key_check"),[]);
  const api=createApi(d,{});assert(api.context.library.has("lead-trust")&&api.context.library.has("craft-brief"),"lessons of 3.0 still exist under their old names");d.close();
}));
test("everything that saved records of 3.0 refer to still exists under its old name",()=>folder(dir=>{
  const d=openDatabase(dir),library=createApi(d,{}).context.library,base=library.base,gone=(list,known)=>list.filter(id=>!known.includes(id)),names=list=>list.map(x=>x.id),lessons=names(library.catalog.lessons);d.close();assert.equal(IDS.units.length,40);
  assert.deepEqual(gone(IDS.units,lessons),[],"units");assert.deepEqual(gone(IDS.departments,names(base.departments)),[],"departments");assert.deepEqual(gone(IDS.sectors,names(base.sectors)),[],"sectors");assert.deepEqual(gone(IDS.tracks,names(base.tracks)),[],"tracks");
  assert.deepEqual(gone(IDS.videos,names(base.library.lessons)),[],"videos");assert.deepEqual(gone(IDS.cases,names(base.cases)),[],"cases");assert.deepEqual(gone(IDS.tools,names(base.templates)),[],"templates");
}));
test("an upgraded and a new database have the same shape",()=>{
  const fresh=folder(dir=>{const d=openDatabase(dir),s=shape(d.db);d.close();return s;}),upgraded=folder((dir,file)=>{write(file,OLD);const d=openDatabase(dir),s=shape(d.db);d.close();return s;}),names=s=>JSON.parse(s).map(x=>x.name);assert.deepEqual(names(upgraded),names(fresh));
});
test("the copy from before the upgrade opens the old way again",()=>folder((dir,file)=>{
  write(file,OLD);const d=openDatabase(dir),copy=d.upgradeCopy;d.close();assert(existsSync(copy));assert.equal(statSync(copy).mode&0o777,0o600);const old=new DatabaseSync(copy,{readOnly:true});assert.equal(old.prepare("PRAGMA user_version").get().user_version,1);assert.equal(old.prepare("SELECT COUNT(*) n FROM users").get().n,3);old.close();
  copyFileSync(copy,file);for(const end of ["-wal","-shm"])rmSync(file+end,{force:true});const again=openDatabase(dir);assert.equal(again.upgradedFrom,1);again.close();const third=openDatabase(dir);assert.equal(third.upgradedFrom,null,"the second start changes nothing");third.close();
}));
test("a copy that broke off is written again before the upgrade",()=>folder((dir,file)=>{
  write(file,OLD);const part=`${file.replace(/\.sqlite$/,"")}.before-v${SCHEMA_VERSION}.sqlite.part`;writeFileSync(part,"half a file");const d=openDatabase(dir),copy=d.upgradeCopy;d.close();
  assert.equal(`${copy}.part`,part);assert(!existsSync(part));const old=new DatabaseSync(copy,{readOnly:true});assert.equal(old.prepare("SELECT COUNT(*) n FROM users").get().n,3);old.close();
}));
test("a 2.1 database upgrades, too, and double assignments are closed",()=>folder((dir,file)=>{
  write(file,`CREATE TABLE users(id TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE COLLATE NOCASE,name TEXT NOT NULL,role TEXT NOT NULL,manager_id TEXT,password_hash TEXT NOT NULL,must_change_password INTEGER NOT NULL DEFAULT 1,active INTEGER NOT NULL DEFAULT 1,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);
  CREATE TABLE assignments(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,unit_id TEXT NOT NULL,due_at TEXT,assigned_by TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'assigned',created_at TEXT NOT NULL);
  INSERT INTO users VALUES('u','u@example.com','Old','admin',NULL,'h',0,1,'t','t');INSERT INTO assignments VALUES('a','u','lead-purpose',NULL,'u','assigned','t'),('b','u','lead-purpose',NULL,'u','assigned','t');`);
  const d=openDatabase(dir);assert.equal(d.one("SELECT department FROM users").department,"");assert.equal(d.one("SELECT COUNT(*) n FROM assignments WHERE status='assigned'").n,1);assert.equal(d.one("SELECT COUNT(*) n FROM assignments").n,2);d.close();
}));
test("a failed step leaves the database as it was",()=>folder((dir,file)=>{
  write(file,`${OLD}\nCREATE TABLE settings(something_else TEXT);`);assert.throws(()=>openDatabase(dir));const db=new DatabaseSync(file);assert.equal(db.prepare("PRAGMA user_version").get().user_version,1);assert.equal(db.prepare("SELECT COUNT(*) n FROM sqlite_master WHERE name='user_roles'").get().n,0);db.close();
}));
test("a database of a newer release is not touched",()=>folder((dir,file)=>{write(file,`${OLD}\nPRAGMA user_version=99;`);assert.throws(()=>openDatabase(dir),/newer release/);}));
