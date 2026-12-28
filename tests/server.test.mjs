// The web server of Team mode: files, headers, limits and a clean stop.
import test,{after,before,mock} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,readdirSync,rmSync} from "node:fs";
import {request} from "node:http";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {buildSite} from "../scripts/build.mjs";
import {startTeam} from "./helpers/team.mjs";
let t,dist,built;before(async()=>{dist=mkdtempSync(join(tmpdir(),"kad-dist-"));built=await buildSite({outdir:dist});t=await startTeam({dist});});after(async()=>{await t.stop();rmSync(dist,{recursive:true,force:true});});
const get=(path,headers={},method="GET")=>new Promise((done,fail)=>{const u=new URL(t.base),r=request({host:u.hostname,port:u.port,path,method,headers},res=>{const parts=[];res.on("data",c=>parts.push(c));res.on("end",()=>done({status:res.statusCode,headers:res.headers,body:Buffer.concat(parts)}));});r.on("error",fail);r.end();});

test("the page says that it has a server, and carries strict headers",async()=>{
  const page=await get("/");assert.equal(page.status,200);assert.match(page.body.toString(),/name="kad-mode" content="team"/);assert.equal(page.headers["cache-control"],"no-cache");
  for(const [name,pattern] of [["content-security-policy",/script-src 'self';/],["x-frame-options",/DENY/],["x-content-type-options",/nosniff/],["referrer-policy",/strict-origin/],["permissions-policy",/camera=\(\)/],["x-robots-tag",/noindex/]])assert.match(page.headers[name],pattern,name);assert(!/script-src[^;]*unsafe/.test(page.headers["content-security-policy"]));
});
test("answer keys, source maps and files outside dist are never served",async()=>{
  const keys=readdirSync(join(dist,"content",built.contentHash,"keys"));assert(keys.length>=40);const one=keys[0];for(const file of [...keys.map(k=>`/content/${built.contentHash}/keys/${k}`),`/content/${built.contentHash}//keys/${one}`,`/content/${built.contentHash}/x/../keys/${one}`,`/content/${built.contentHash}/%6beys/${one}`])assert.equal((await get(file)).status,404,file);
  for(const path of ["/../package.json","/..%2f..%2fpackage.json","/%2e%2e/%2e%2e/etc/passwd","/js/app.js.map","/content","/.env"])assert.equal((await get(path)).status,404,path);assert.equal((await get("/%E0%A4%A")).status,400);assert.equal((await get("/","{}","POST")).status,405);
});
test("files are compressed, cached and revalidated",async()=>{
  const file=await get(`/${built.entry}`,{"accept-encoding":"gzip"});assert.equal(file.headers["content-encoding"],"gzip");assert.match(file.headers["cache-control"],/immutable/);const again=await get(`/${built.entry}`,{"if-none-match":file.headers.etag});assert.equal(again.status,304);assert.equal(again.body.length,0);
  const icons=readdirSync(join(dist,"assets")).find(f=>/^icons-\w+\.svg$/.test(f));assert.match((await get(`/assets/${icons}`)).headers["cache-control"],/immutable/,"the name of the icon file changes with its content");assert.doesNotMatch((await get("/assets/kad-logo.png")).headers["cache-control"],/immutable/);
  const head=await get("/","{}","HEAD");assert.equal(head.status,200);assert.equal(head.body.length,0);assert.match((await get("/api/health")).headers["cache-control"],/no-store/);
});
test("a flood from one address is slowed down",async()=>{
  // The clock stands just before a full minute, so that the flood runs over the change of the minute.
  const s=await startTeam({dist}),guest=s.guest(),burst=async rounds=>{let last=0;for(let i=0;i<rounds;i++)last=(await Promise.all(Array.from({length:100},()=>guest.get("/api/me")))).at(-1).status;return last;};mock.timers.enable({apis:["Date"],now:Date.parse("2026-12-28T10:00:59.900Z")});
  try{assert.equal(await burst(8),200);mock.timers.tick(200);assert.equal(await burst(8),429,"the change of the minute gives no second allowance");mock.timers.tick(60000);assert.equal(await burst(1),200,"a minute later the address may go on");}finally{mock.timers.reset();await s.stop();}
});
test("stopping waits for running work and then closes the database",async()=>{
  const s=await startTeam({dist}),route=s.team.api.routes.find(r=>r.pattern==="/api/health");let release,entered;const inside=new Promise(r=>{entered=r;});
  route.handler=()=>{entered();return new Promise(r=>{release=()=>r({body:{done:s.one("SELECT 1 n").n}});});};
  const slow=s.guest().get("/api/health");await inside;const closing=s.team.close(5000);await new Promise(r=>setTimeout(r,30));release();assert.deepEqual((await slow).data,{done:1},"the running request still reaches the database");await closing;
  await assert.rejects(fetch(`${s.base}/api/health`));assert.throws(()=>s.one("SELECT 1"));rmSync(s.dataDir,{recursive:true,force:true});
});
test("an unexpected failure is logged and says nothing about its cause",async()=>{
  const broken=t.team.api.routes.find(r=>r.pattern==="/api/health"),handler=broken.handler;broken.handler=()=>{throw new Error("secret path /srv/data");};const r=await get("/api/health");broken.handler=handler;assert.equal(r.status,500);assert(!r.body.toString().includes("secret"));assert.equal(t.logged.length,1);
});
