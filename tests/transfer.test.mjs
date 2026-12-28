// Backups: what a file holds, joining without doubles, and the list of earlier lessons on the company server.
import test,{after,before} from "node:test";
import assert from "node:assert/strict";
import {backupPayload,combineRecords,freshState,validateImport} from "../src/core/state.mjs";
import {compare,earlierLessons} from "../src/core/transfer.mjs";
import {startTeam} from "./helpers/team.mjs";
let t;before(async()=>{t=await startTeam();});after(()=>t.stop());
const unit=(day,extra={})=>({readConfirmed:true,completedAt:`${day}T10:00:00.000Z`,...extra}),mine=()=>({...freshState(),unitProgress:{"lead-trust":unit("2026-01-02",{application:"mine"})},notes:[{id:"n1",text:"a"}],drafts:{x:"1"}}),file=()=>({...freshState(),unitProgress:{"lead-trust":unit("2026-01-02",{application:"mine"}),"connect-listen":unit("2026-02-03",{application:"SECRET reflection"})},notes:[{id:"n1",text:"a"},{id:"n2",text:"b"}],drafts:{y:"2"}});
test("a comparison before anything changes, and joining twice gives the same record",()=>{
  const c=compare(mine(),file());assert.deepEqual([c.added,c.shared,c.here.lessons,c.file.lessons,c.combined.lessons,c.combined.notes,c.combined.drafts],[1,1,1,2,2,2,2]);const once=combineRecords(mine(),file());assert.deepEqual(combineRecords(once,file()),once);assert.equal(once.unitProgress["lead-trust"].application,"mine");
  const back=validateImport(JSON.parse(JSON.stringify(backupPayload(file()))));assert.equal(compare(freshState(),back).added,2);const bad=backupPayload(file());bad.notes=[];assert.throws(()=>validateImport(bad),"a changed file is refused");assert.throws(()=>validateImport({...backupPayload(file()),schemaVersion:99}));
});
test("only lesson and day may travel, as a statement that counts nowhere",async()=>{
  const items=earlierLessons(file());assert.deepEqual(items.map(i=>Object.keys(i)),[["lesson","day"],["lesson","day"]]);assert(!JSON.stringify(items).includes("SECRET"));const e=t.as.employee,send=[...items,{lesson:"no-such-lesson",day:"2026-01-01"},{lesson:"lead-delegate",day:"2999-01-01"}];
  assert.deepEqual((await e.post("/api/me/earlier",{items:send,dryRun:true})).data,{dryRun:true,ready:2,double:0,unknown:2});assert.equal((await e.get("/api/me/earlier")).data.items.length,0);await e.post("/api/me/earlier",{items:send});assert.deepEqual((await e.post("/api/me/earlier",{items:send})).data,{dryRun:false,ready:0,double:2,unknown:2});
  assert.equal(t.one("SELECT COUNT(*) n FROM unit_progress WHERE user_id='employee'").n,0,"no progress");assert.equal((await e.post("/api/certificates",{academy:"soft"})).code,"NOT_READY");assert(!(await t.as.manager.get("/api/team/people/employee")).raw.toString("utf8").includes("2026-02-03"),"the manager does not see it");
  assert((await e.get("/api/me/export")).raw.toString("utf8").includes("earlier_learning"));await e.delete("/api/me/earlier");assert.equal((await e.get("/api/me/earlier")).data.items.length,0);
});
