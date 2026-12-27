// Single sign-on against a small local OpenID Connect provider with real signatures.
import test,{after,before} from "node:test";
import assert from "node:assert/strict";
import {createOidc,oidcConfig} from "../backend/lib/oidc.mjs";
import {mockIdentity} from "./helpers/mocks.mjs";
import {startTeam} from "./helpers/team.mjs";
let t,idp;
before(async()=>{idp=await mockIdentity();const port=20000+Math.floor(Math.random()*20000),origin=`http://127.0.0.1:${port}`;t=await startTeam({port,origin,oidc:await createOidc(oidcConfig({KAD_OIDC_ISSUER:idp.url,KAD_OIDC_CLIENT_ID:"academy",KAD_OIDC_CLIENT_SECRET:"secret",KAD_OIDC_LABEL:"Test ID",KAD_OIDC_ALLOW_HTTP:"true"},origin))});});
after(async()=>{await t.stop();await idp.close();});
async function signIn({cookie=true,change=u=>u}={}){
  const c=t.guest(),start=await c.get("/api/auth/sso/start");assert.equal(start.status,302);const flow=start.headers.get("set-cookie").split(";")[0],back=await fetch(start.headers.get("location"),{redirect:"manual"}),url=new URL(change(back.headers.get("location")));
  const done=await c.get(url.pathname+url.search,cookie?{cookie:flow}:{});const session=done.headers.getSetCookie().find(x=>x.startsWith("kad_session=")&&!x.includes("Max-Age=0"));if(session)c.cookie=session.split(";")[0];return {c,to:done.headers.get("location"),signedIn:Boolean(session),flow:start.headers.get("set-cookie")};
}
test("the sign-in page learns that the button exists",async()=>{assert.deepEqual((await t.guest().get("/api/health")).data.sso,{label:"Test ID"});});
test("a known person signs in and the account is linked",async()=>{
  const {c,to,signedIn,flow}=await signIn();assert.match(flow,/HttpOnly; SameSite=Lax/);assert(signedIn);assert.equal(to,"/#/");assert.equal((await c.get("/api/me")).data.user.email,"employee@example.com");
  assert.equal(t.one("SELECT external_id FROM users WHERE id='employee'").external_id,`${idp.url}|1`);idp.state.person={sub:"1",email:"changed@example.com",email_verified:true};assert((await signIn()).signedIn,"the link survives a new address");
});
test("strangers, unverified addresses and inactive people stay outside",async()=>{
  for(const person of [{sub:"9",email:"stranger@example.com",email_verified:true},{sub:"8",email:"manager@example.com",email_verified:false},{sub:"7",email:"employee@example.com",email_verified:true}]){idp.state.person=person;const r=await signIn();assert(!r.signedIn,person.email);assert.equal(r.to,"/#/signin?sso=unknown");}
  t.run("UPDATE users SET active=0 WHERE id='employee'");idp.state.person={sub:"1",email:"employee@example.com",email_verified:true};assert(!(await signIn()).signedIn);t.run("UPDATE users SET active=1 WHERE id='employee'");
});
test("a changed or foreign answer is refused",async()=>{
  idp.state.person={sub:"1",email:"employee@example.com",email_verified:true};
  for(const [name,run] of [["no cookie",()=>signIn({cookie:false})],["other state",()=>signIn({change:u=>u.replace(/state=[^&]+/,"state=other")})],["other code",()=>signIn({change:u=>u.replace(/code=[^&]+/,"code=stolen")})]]){const r=await run();assert(!r.signedIn,name);assert.equal(r.to,"/#/signin?sso=failed",name);}
  for(const tamper of ["nonce","audience"]){idp.state.tamper=tamper;assert(!(await signIn()).signedIn,tamper);}idp.state.tamper=null;assert((await signIn()).signedIn);assert.deepEqual(t.logged,[]);
});
test("an incomplete configuration is named",()=>{assert.equal(oidcConfig({}),null);assert.throws(()=>oidcConfig({KAD_OIDC_ISSUER:"x"}),/CLIENT_ID/);assert.throws(()=>oidcConfig({KAD_OIDC_ISSUER:"x",KAD_OIDC_CLIENT_ID:"a",KAD_OIDC_CLIENT_SECRET:"b"},""),/KAD_ORIGIN/);});
