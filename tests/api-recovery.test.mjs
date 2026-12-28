// A forgotten password and a private calendar address: both depend on a secret link, so both are checked for misuse.
import test,{after,before} from "node:test";
import assert from "node:assert/strict";
import {existsSync,readFileSync,readdirSync} from "node:fs";
import {join} from "node:path";
import {deliveryConfig} from "../backend/lib/delivery.mjs";
import {PASSWORD,startTeam} from "./helpers/team.mjs";
let t;before(async()=>{t=await startTeam({delivery:deliveryConfig({KAD_MAIL:"outbox",KAD_ORIGIN:"https://academy.example.com"}),deliveryDelay:0});});after(()=>t.stop());
const box=()=>{const folder=join(t.dataDir,"outbox");return existsSync(folder)?readdirSync(folder).sort().map(f=>JSON.parse(readFileSync(join(folder,f),"utf8"))):[];};
const wait=async done=>{for(let i=0;i<50&&!done();i++)await new Promise(r=>setTimeout(r,10));},NEXT="four quiet paper boats";
const ask=async email=>{const guest=t.guest(),n=box().length,result=await guest.post("/api/auth/recover",{email});await wait(()=>box().length>n);return {result,mail:box()[n]};};

test("without email the page sends people to their administrator",async()=>{
  assert.equal((await t.guest().get("/api/health")).data.recovery,false);assert.equal((await t.guest().post("/api/auth/recover",{email:"employee@example.com"})).code,"NOT_AVAILABLE");
  await t.as.admin.put("/api/settings/features",{value:{mail:true}});assert.equal((await t.guest().get("/api/health")).data.recovery,true);
});
test("the answer never tells whether an account exists",async()=>{
  const unknown=await t.guest().post("/api/auth/recover",{email:"nobody@example.com"}),odd=await t.guest().post("/api/auth/recover",{email:42});t.run("UPDATE users SET active=0 WHERE id='outsider'");const inactive=await t.guest().post("/api/auth/recover",{email:"outsider@example.com"});t.run("UPDATE users SET active=1 WHERE id='outsider'");
  const known=await ask("Employee@example.com");for(const r of [unknown,odd,inactive,known.result])assert.deepEqual([r.status,r.data],[200,{ok:true}]);assert.equal(box().length,1);assert.equal(known.mail.to,"employee@example.com");
});
test("the link works once, needs a good password and ends every session",async()=>{
  const {mail}=await ask("employee@example.com"),key=/#\/signin\?reset=([\w-]+)/.exec(mail.text)[1],reset=(token,next)=>t.guest().post("/api/auth/reset",{token,next});assert(key.length>=40);assert(!JSON.stringify(t.all("SELECT * FROM password_resets")).includes(key),"only a fingerprint is stored");assert(!JSON.stringify(t.all("SELECT * FROM deliveries")).includes(key));
  assert.equal((await reset("wrong",NEXT)).code,"LINK_EXPIRED");assert.equal((await reset(key,"short")).code,"WEAK_PASSWORD");assert.equal((await t.as.employee.get("/api/evidence")).status,200);const n=box().length;assert.equal((await reset(key,NEXT)).status,200);
  assert.equal((await t.as.employee.get("/api/evidence")).status,401,"old sessions are gone");assert.equal((await reset(key,"another long password")).code,"LINK_EXPIRED");assert.equal((await t.guest().login("employee@example.com",PASSWORD)).status,401);assert.equal((await t.guest().login("employee@example.com",NEXT)).status,200);
  await wait(()=>box().length>n);assert.match(box().at(-1).subject,/تم تغيير|was changed/,"the person hears about it");assert.equal((await t.as.admin.get("/api/admin/audit?type=password_changed")).data.items[0].metadata.link,true);
});
test("an old link, and a link that was replaced, do nothing",async()=>{
  const first=/reset=([\w-]+)/.exec((await ask("manager@example.com")).mail.text)[1],second=/reset=([\w-]+)/.exec((await ask("manager@example.com")).mail.text)[1],reset=token=>t.guest().post("/api/auth/reset",{token,next:NEXT});assert.equal((await reset(first)).code,"LINK_EXPIRED");
  t.run("UPDATE password_resets SET expires_at='2020-01-01'");assert.equal((await reset(second)).code,"LINK_EXPIRED");t.team.api.housekeeping();assert.equal(t.one("SELECT COUNT(*) n FROM password_resets").n,0);assert.equal((await t.guest().login("manager@example.com")).status,200,"the old password still works");
});
test("nobody's mailbox can be flooded",async()=>{const before=box().length;for(let i=0;i<6;i++)assert.equal((await t.guest().post("/api/auth/recover",{email:"reviewer@example.com"})).status,200);await new Promise(r=>setTimeout(r,120));assert.equal(box().length-before,3);});

test("a calendar address is off by default, private and easy to remove",async()=>{
  const e=t.session("employee"),day=n=>new Date(Date.now()+n*86400000).toISOString();assert.equal((await e.get("/api/calendar/link")).code,"FEATURE_OFF");await t.as.admin.put("/api/settings/features",{value:{calendar:true}});assert.equal((await e.get("/api/calendar/link")).data.active,false);
  await t.approve("lead-trust");await t.as.manager.post("/api/team/assign",{people:["employee"],lessons:["lead-trust"],due:"2030-01-15"});const w=(await t.as.hr.post("/api/workshops",{title:"Read a clash report",description:"Bring one clash list without project names.",speaker:"",place:"Room 2",at:day(3),minutes:45,seats:10})).data.id;await e.post(`/api/workshops/${w}/registration`);
  const {path}=(await e.post("/api/calendar/link")).data,key=path.split("key=")[1];assert(!JSON.stringify(t.all("SELECT * FROM calendar_links")).includes(key));t.accessLog.length=0;const feed=await t.guest().get(path),text=feed.raw.toString("utf8");assert.equal(feed.status,200);assert.match(feed.headers.get("content-type"),/text\/calendar/);assert(!JSON.stringify(t.accessLog).includes(key),"the address does not appear in the log");
  assert.match(text,/DTSTART;VALUE=DATE:20300115\r\nDTEND;VALUE=DATE:20300116/);assert.match(text,/SUMMARY:Read a clash report/);assert.match(text,/DTSTART:\d{8}T\d{6}Z/);assert.equal((text.match(/BEGIN:VEVENT/g)||[]).length,2);assert(!text.includes("Bring one clash list"));
  assert.equal((await t.guest().get("/api/calendar/learning.ics?key=wrong")).status,404);assert.equal((await t.guest().get("/api/calendar/learning.ics")).status,404);assert((await e.get("/api/calendar/link")).data.lastUsedAt);
  const own=(await e.get("/api/me/export")).raw.toString("utf8");assert.match(own,/calendar_links/);assert(!own.includes("token_hash"),"the export leaves out what opens the address");
  const next=(await e.post("/api/calendar/link")).data.path;assert.equal((await t.guest().get(path)).status,404,"a new address replaces the old one");t.run("UPDATE users SET active=0 WHERE id='employee'");assert.equal((await t.guest().get(next)).status,404);t.run("UPDATE users SET active=1 WHERE id='employee'");assert.equal((await t.guest().get(next)).status,200);
  await t.as.admin.put("/api/settings/features",{value:{calendar:false}});assert.equal((await t.guest().get(next)).status,404);await t.as.admin.put("/api/settings/features",{value:{calendar:true}});await e.delete("/api/calendar/link");assert.equal((await t.guest().get(next)).status,404);assert.deepEqual(t.logged,[]);
});
