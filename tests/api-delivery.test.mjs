// Email and Teams: off by default, two switches, retries, and nothing private in a message. Only local stand-ins are used.
import test,{after,before} from "node:test";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {existsSync,readFileSync,readdirSync} from "node:fs";
import {join} from "node:path";
import {createServer as createSocket} from "node:net";
import {deliveryConfig} from "../backend/lib/delivery.mjs";
import {startTeam} from "./helpers/team.mjs";
const listen=server=>new Promise(done=>server.listen(0,"127.0.0.1",()=>done(server.address().port)));
let t,hook,posts=[],broken=0;
before(async()=>{
  hook=createServer((req,res)=>{let body="";req.on("data",c=>body+=c);req.on("end",()=>{if(broken>0){broken--;res.writeHead(500);res.end();return;}posts.push(JSON.parse(body));res.writeHead(202);res.end();});});const port=await listen(hook);
  t=await startTeam({delivery:deliveryConfig({KAD_MAIL:"outbox",KAD_TEAMS_WEBHOOK:`http://127.0.0.1:${port}/hook`,KAD_ORIGIN:"https://academy.example.com"}),deliveryDelay:0});
});
after(async()=>{await t.stop();hook.close();});
const flush=()=>t.team.api.deliver(),box=()=>{const folder=join(t.dataDir,"outbox");return existsSync(folder)?readdirSync(folder).sort().map(f=>JSON.parse(readFileSync(join(folder,f),"utf8"))):[];},on=value=>t.as.admin.put("/api/settings/features",{value});
const assign=async lesson=>{await t.approve(lesson);return t.as.manager.post("/api/team/assign",{people:["employee"],lessons:[lesson],due:"2030-01-15"});};

test("the settings are checked before the service starts",()=>{
  assert.deepEqual([deliveryConfig({}).mail,deliveryConfig({}).teams],["",""]);assert.throws(()=>deliveryConfig({KAD_MAIL:"pigeon"}),/outbox/);assert.throws(()=>deliveryConfig({KAD_MAIL:"smtp",KAD_ORIGIN:"https://a.example.com"}),/KAD_SMTP_URL/);assert.throws(()=>deliveryConfig({KAD_MAIL:"outbox"}),/KAD_ORIGIN/);assert.throws(()=>deliveryConfig({KAD_TEAMS_WEBHOOK:"http://example.com/x",KAD_ORIGIN:"https://a.example.com"}),/https/);
});
test("nothing leaves the academy until an administrator switches it on",async()=>{
  assert.equal((await assign("connect-listen")).status,201);await flush();assert.deepEqual(box(),[]);assert.equal(t.one("SELECT COUNT(*) n FROM deliveries").n,0);
  assert.equal((await t.as.hr.put("/api/settings/features",{value:{mail:true}})).code,"FORBIDDEN");assert.equal((await on({mail:true,teams:true})).status,200);
});
test("important notices become an email in the language of the person, without private details",async()=>{
  await t.as.employee.put("/api/preferences",{language:"en"});await assign("lead-trust");await flush();const [mail,...more]=box();assert.equal(more.length,0);assert.equal(mail.to,"employee@example.com");assert.match(mail.subject,/assigned/i);assert.match(mail.text,/https:\/\/academy\.example\.com\/#\//);assert.match(mail.text,/switch email off/);
  const {id}=(await t.as.employee.post("/api/evidence",{unitId:"lead-trust",summary:"I promised the door schedule for Sunday and delivered it.",result:"The contractor confirmed the schedule without a call.",nextStep:"I will add a check date to every promise this month.",shared:true})).data;await flush();
  await t.as.manager.post(`/api/team/evidence/${id}/review`,{decision:"acknowledged",comment:"A confidential remark about the salary talk."});await flush();const all=box();assert(all.length>=2);assert(!JSON.stringify(all).includes("confidential remark"),"the comment stays in the academy");assert(!JSON.stringify(all).includes("contractor confirmed"));
});
test("people choose, and what was read inside is not sent",async()=>{
  const count=()=>box().filter(m=>m.to==="employee@example.com").length,start=count();await t.as.employee.put("/api/preferences",{mail:"off"});await assign("solve-frame");await flush();assert.equal(count(),start);assert.equal((await t.as.employee.put("/api/preferences",{mail:"loud"})).status,400);
  await t.as.employee.put("/api/preferences",{mail:"important"});await assign("solve-options");const notes=(await t.as.employee.get("/api/notifications")).data.items;await t.as.employee.post("/api/notifications/read",{ids:notes.map(n=>n.id)});await flush();assert.equal(count(),start,"read in the academy first");assert.equal((await t.as.employee.get("/api/me")).data.preferences.mail,"important");
});
test("Teams gets company news without names, and a failure is tried again",async()=>{
  broken=1;const made=await t.as.hr.post("/api/workshops",{title:"Read a clash report",description:"Bring one clash list without project names.",speaker:"Somebody Private",place:"Room 2",at:"2030-02-01T10:00:00.000Z",minutes:45,seats:10});assert.equal(made.status,201);await flush();assert.equal(posts.length,0);const row=()=>t.one("SELECT * FROM deliveries WHERE channel='teams' ORDER BY id DESC");assert.deepEqual([row().status,row().attempts],["waiting",1]);assert(t.logged.some(e=>e.delivery));t.logged.length=0;
  await flush();assert.equal(posts.length,0,"it waits before the next try");t.run("UPDATE deliveries SET next_at='2020-01-01' WHERE id=?",row().id);await flush();assert.equal(row().status,"sent");const text=JSON.stringify(posts);assert.match(text,/Read a clash report/);assert(!text.includes("Somebody Private"));assert.equal(posts[0].attachments[0].contentType,"application/vnd.microsoft.card.adaptive");
  for(let i=0;i<6;i++){broken=9;if(!i)t.run("INSERT INTO deliveries(channel,data,next_at,created_at) VALUES('teams','{}','2020-01-01','2020-01-01')");t.run("UPDATE deliveries SET next_at='2020-01-01' WHERE status='waiting'");await flush();}broken=0;assert.equal(row().status,"failed","after six tries it gives up");t.logged.length=0;assert.equal((await t.as.admin.get("/api/admin/overview")).data.delivery.failed,1);
});
test("reminders for due dates go out once a day",async()=>{
  const day=n=>new Date(Date.now()+n*86400000).toISOString().slice(0,10);t.run("INSERT INTO assignments(id,user_id,unit_id,due_at,assigned_by,status,created_at,released_at) VALUES('d1','manager','lead-coach',?,'hr','assigned','2026-01-01','2026-01-01')",day(2));t.run("INSERT INTO preferences(user_id,language,updated_at) VALUES('manager','ar','x') ON CONFLICT(user_id) DO UPDATE SET language='ar'");
  t.team.api.housekeeping();t.team.api.housekeeping();await flush();const mine=box().filter(m=>m.to==="manager@example.com"&&m.subject==="اقترب موعد محدد");assert.equal(mine.length,1);assert(mine[0].text.includes(day(2)));
});
test("a real SMTP conversation works, and a broken server is reported",async()=>{
  const talk=[];const smtp=createSocket(socket=>{let data=false;socket.write("220 test\r\n");socket.on("data",chunk=>{for(const line of chunk.toString().split("\r\n")){if(data){talk.push(line);if(line==="."){data=false;socket.write("250 ok\r\n");}continue;}if(!line)continue;talk.push(line);if(/^EHLO/i.test(line))socket.write("250 test\r\n");else if(/^DATA/i.test(line)){data=true;socket.write("354 go\r\n");}else if(/^QUIT/i.test(line)){socket.write("221 bye\r\n");socket.end();}else socket.write("250 ok\r\n");}});socket.on("error",()=>{});}),port=await listen(smtp);
  const own=await startTeam({delivery:deliveryConfig({KAD_MAIL:"smtp",KAD_SMTP_URL:`smtp://127.0.0.1:${port}`,KAD_MAIL_FROM:"academy@example.com",KAD_ORIGIN:"https://academy.example.com"}),deliveryDelay:0});
  try{assert.equal((await own.as.employee.post("/api/admin/delivery/test",{})).code,"FORBIDDEN");assert.equal((await own.as.admin.post("/api/admin/delivery/test",{})).status,200);assert(talk.some(l=>/^MAIL FROM:<academy@example\.com>/.test(l)));assert(talk.some(l=>/^RCPT TO:<admin@example\.com>/.test(l)));smtp.close();await new Promise(r=>setTimeout(r,30));assert.equal((await own.as.admin.post("/api/admin/delivery/test",{})).code,"DELIVERY_FAILED");}finally{await own.stop();smtp.close();}
});
