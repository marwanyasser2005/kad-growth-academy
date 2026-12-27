// Every route of the API is checked against every role. The list comes from the program itself, so a new route
// cannot be forgotten here.
import test,{after,before} from "node:test";
import assert from "node:assert/strict";
import {permissionsOf} from "../backend/lib/roles.mjs";
import {PEOPLE,startTeam} from "./helpers/team.mjs";
const PUBLIC=new Set(["GET /api/health","POST /api/auth/login","GET /api/verify/:code","GET /api/me","POST /api/auth/recover","POST /api/auth/reset","GET /api/calendar/learning.ics"]);
let t;before(async()=>{t=await startTeam();});after(()=>t.stop());
const path=route=>route.pattern.replace(":kind","lesson").replace(":key","company").replace(":tool","assistant").replace(/:\w+/g,"missing");

test("only the listed routes are open without signing in",()=>{
  assert.deepEqual(t.team.api.routes.filter(r=>r.options.public).map(r=>`${r.method} ${r.pattern}`).sort(),[...PUBLIC].sort());
});
test("every other route refuses guests",async()=>{
  const guest=t.guest();
  for(const r of t.team.api.routes.filter(r=>!r.options.public)){const result=await guest.call(r.method,path(r),["GET","DELETE"].includes(r.method)?undefined:{});assert.equal(result.status,401,`${r.method} ${r.pattern}`);assert.equal(result.code,"AUTH_REQUIRED");}
});
test("every write refuses a wrong CSRF token",async()=>{
  for(const r of t.team.api.routes.filter(r=>!r.options.public&&r.method!=="GET"))assert.equal((await t.as.admin.call(r.method,path(r),r.method==="DELETE"?undefined:{},{"x-csrf-token":"wrong"})).code,"CSRF",`${r.method} ${r.pattern}`);
});
test("each role reaches exactly the routes of its permissions",async()=>{
  let refused=0,open=0;
  for(const [name,person] of Object.entries(PEOPLE)){
    const permissions=permissionsOf(person.roles);
    for(const r of t.team.api.routes.filter(r=>r.permission)){
      const allowed=[].concat(r.permission).some(p=>permissions.includes(p)),result=await t.as[name].call(r.method,path(r),["GET","DELETE"].includes(r.method)?undefined:{}),where=`${name}: ${r.method} ${r.pattern}`;
      if(allowed){open++;assert.notEqual(result.code,"FORBIDDEN",where);}else{refused++;assert.equal(result.status,403,where);assert.equal(result.code,"FORBIDDEN",where);}
    }
  }
  assert(refused>150&&open>60,`${refused} refused, ${open} open`);assert.deepEqual(t.logged,[],"no route failed with a server error");
});
test("a temporary password opens nothing except its own change",async()=>{
  t.run("UPDATE users SET must_change_password=1 WHERE id='outsider'");
  for(const r of t.team.api.routes.filter(r=>!r.options.public&&!r.options.early))assert.equal((await t.as.outsider.call(r.method,path(r),["GET","DELETE"].includes(r.method)?undefined:{})).code,"PASSWORD_CHANGE_REQUIRED",`${r.method} ${r.pattern}`);
  const me=(await t.as.outsider.get("/api/me")).data;assert.equal(me.user.mustChangePassword,true);assert.deepEqual([me.permissions,me.progress,me.company],[[],[],null]);
});
