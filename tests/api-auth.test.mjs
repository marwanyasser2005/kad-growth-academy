import test,{after,before} from "node:test";
import assert from "node:assert/strict";
import {PASSWORD,Client,startTeam} from "./helpers/team.mjs";
let t;before(async()=>{t=await startTeam();});after(()=>t.stop());

test("health names the mode and a guest gets a calm answer",async()=>{
  const guest=t.guest();const health=(await guest.get("/api/health")).data;assert.equal(health.mode,"team");assert.equal(health.sso,null);
  assert.deepEqual(await guest.get("/api/me").then(r=>[r.status,r.data]),[200,{user:null}]);
});
test("signing in sets a strict cookie and gives a token for writes",async()=>{
  const c=t.guest(),result=await c.login("employee@example.com");assert.equal(result.status,200);
  const cookie=result.headers.get("set-cookie");assert.match(cookie,/HttpOnly/);assert.match(cookie,/SameSite=Strict/);assert(!/Secure/.test(cookie));
  assert.equal(result.data.user.name,"Employee Person");assert(!JSON.stringify(result.data).includes("scrypt"));
  const me=(await c.get("/api/me")).data;assert.equal(me.csrfToken,c.csrf,"a reload recovers the token");assert.equal(me.manager,"Manager Person");
  assert.equal((await c.post("/api/auth/logout")).status,200);assert.equal((await c.get("/api/notifications")).status,401,"signing out ends the session on the server");
});
test("malformed requests are client errors, not server errors",async()=>{
  const guest=t.guest(),e=t.as.employee;
  assert.equal((await guest.get("/api/notifications",{cookie:"kad_session=%E0%A4%A"})).status,401);
  for(const body of ["null","{","[]",'"x"'])assert.equal((await guest.call("POST","/api/auth/login",body)).code,"INVALID_JSON",body);
  assert.equal((await guest.call("POST","/api/auth/login","a=1",{"content-type":"text/plain"})).status,415);
  assert.equal((await guest.get("/%E0%A4%A")).status,400);assert.equal((await e.put("/api/progress/%E0%A4%A",{})).status,400);
  assert.equal((await e.call("PATCH","/api/me",{})).status,405);assert.equal((await e.get("/api/none")).status,404);
  assert.equal((await e.call("PUT","/api/progress/connect-listen","x".repeat(300000))).status,413);assert.deepEqual(t.logged,[]);
});
test("writes from another site are refused",async()=>{
  const e=t.as.employee;assert.equal((await e.call("PUT","/api/preferences",{language:"ar"},{origin:"https://evil.example"})).code,"ORIGIN");
  assert.equal((await e.call("PUT","/api/preferences",{language:"ar"},{origin:t.base})).status,200);
});
test("messages come in the language of the reader",async()=>{
  const c=t.guest();c.language="ar";assert.match((await c.login("employee@example.com","nope")).data.error.message,/[\u0600-\u06ff]/);
});
test("a password change needs the old one, a strong new one, and ends every session",async()=>{
  const one=new Client(t.base),two=new Client(t.base);await one.login("mentor@example.com");await two.login("mentor@example.com");
  assert.equal((await one.post("/api/auth/password",{current:"wrong",next:"Another-strong-pass-27!"})).code,"WRONG_PASSWORD");
  for(const next of ["short!2A","passwordpassword1!","mentor-mentor-1!","aaaaaaaaaaaaa"])assert.equal((await one.post("/api/auth/password",{current:PASSWORD,next})).code,"WEAK_PASSWORD",next);
  assert.equal((await one.post("/api/auth/password",{current:PASSWORD,next:PASSWORD})).code,"SAME_PASSWORD");
  const changed=await one.post("/api/auth/password",{current:PASSWORD,next:"Another-strong-pass-27!"});assert.equal(changed.status,200);
  assert.equal((await two.get("/api/notifications")).status,401);assert.equal((await one.get("/api/notifications")).status,401,"the old cookie is useless, too");
  one.cookie=changed.headers.get("set-cookie").split(";")[0];assert.equal((await one.get("/api/notifications")).status,200);
  assert.equal((await new Client(t.base).login("mentor@example.com")).status,401);
});
test("sessions end after eight hours, after thirty idle minutes and with the account",async()=>{
  const c=t.session("outsider");assert.equal((await c.get("/api/notifications")).status,200);
  t.run("UPDATE sessions SET last_seen_at=? WHERE user_id='outsider'",new Date(Date.now()-31*60000).toISOString());assert.equal((await c.get("/api/notifications")).status,401);
  const d=t.session("outsider");t.run("UPDATE sessions SET expires_at=? WHERE user_id='outsider'",new Date(Date.now()-1000).toISOString());assert.equal((await d.get("/api/notifications")).status,401);
  const f=t.session("outsider");t.run("UPDATE users SET active=0 WHERE id='outsider'");assert.equal((await f.get("/api/notifications")).status,401);t.run("UPDATE users SET active=1 WHERE id='outsider'");
});
test("failed sign-ins are limited per account and counted in the audit log",async()=>{
  for(let i=0;i<8;i++)assert.equal((await new Client(t.base).login("ghost@example.com","x")).status,401);
  assert.equal((await new Client(t.base).login("ghost@example.com","x")).status,429);
  assert.equal((await new Client(t.base).login("employee@example.com")).status,200,"colleagues on the same network can still sign in");
  assert(t.one("SELECT COUNT(*) n FROM audit_events WHERE event_type='login_failed'").n>=8);
});
test("behind HTTPS the cookie is secure and the browser is told to stay with HTTPS",async()=>{
  const s=await startTeam({secureCookie:true,origin:"https://academy.example.com",trustProxy:true});
  try{
    const c=s.guest(),result=await c.call("POST","/api/auth/login",{email:"employee@example.com",password:PASSWORD},{origin:"https://academy.example.com","x-forwarded-for":"10.0.0.9, 203.0.113.7"});assert.equal(result.status,200);
    assert.match(result.headers.get("set-cookie"),/; Secure/);assert.match(result.headers.get("strict-transport-security"),/max-age/);
    assert.equal(s.one("SELECT ip FROM sessions WHERE user_agent<>'test'").ip,"203.0.113.7","the address that the own proxy added is used");
    assert.equal((await c.call("POST","/api/auth/login",{},{origin:s.base})).code,"ORIGIN");
  }finally{await s.stop();}
});
