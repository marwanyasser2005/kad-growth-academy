// The individual plan and the building of a learner: rules without a server.
import test from "node:test";
import assert from "node:assert/strict";
import {contentFiles} from "../backend/lib/content-output.mjs";
const files=contentFiles();globalThis.fetch=async path=>({ok:true,json:async()=>structuredClone(files[String(path).replace(/^content\//,"")])});
const {loadCatalog,loadDetails,catalog}=await import("../src/core/content.mjs");await loadCatalog();await loadDetails();
const store=await import("../src/core/store.mjs"),idp=await import("../src/core/idp.mjs"),{buildingStages}=await import("../src/core/building.mjs"),{freshState}=await import("../src/core/state.mjs");
const start=more=>{store.replaceState({...freshState(),language:"en",profile:{name:"",department:"architecture",role:"senior",weeklyGoal:60,sectors:[]},...more});Object.assign(store.teamFacts,{records:[],agreed:[]});};
const rate=(...list)=>Object.fromEntries(list.map(([s,level])=>[s,{level,at:"2026-12-01"}]));

test("a skill that nobody has looked at has no level, and that is not zero",()=>{
  start();const s=idp.standing(store.statuses().coordination);assert.deepEqual([s.assessed,s.now,s.gap,s.source],[false,null,null,"none"]);assert(s.target>0);
  start({selfSkills:rate(["coordination",2])});const r=idp.standing(store.statuses().coordination);assert.deepEqual([r.assessed,r.source],[true,"self"]);assert(r.gap>0);
  store.teamFacts.records=[{skill:"coordination",level:4,at:"2026-12-01",source:"manager"}];const v=idp.standing(store.statuses().coordination);assert.deepEqual([v.source,v.verified,v.now],["verified",4,4]);
});
test("the plan starts with the largest named gap, explains itself, and keeps what a person wrote",()=>{
  start({selfSkills:rate(["coordination",1],["quality",3],["communication",2])});const plan=idp.fillIdp();assert.equal(plan.rows.length,5);assert.equal(plan.rows[0].skill,"coordination");assert.equal(new Set(plan.rows.map(r=>r.skill)).size,5);
  for(const r of plan.rows){assert(r.lessons.every(l=>catalog.lessons.find(x=>x.id===l).skills.includes(r.skill)));assert(r.milestone<r.due);assert(!r.practice||idp.practiceTitle(r.practice));}
  plan.rows[0].task="My own task";plan.rows.splice(1,4);const again=idp.fillIdp(plan);assert.equal(again.rows[0].task,"My own task");assert.equal(again.rows.length,5);
});
test("a target can be changed with a reason; what the manager agreed counts first",()=>{
  start({selfSkills:rate(["coordination",2])});const s=store.statuses().coordination,own=[{skill:"coordination",level:3,reason:"Smaller projects this year",at:"2026-12-01"}];assert.equal(idp.standing(s,own).target,3);assert.equal(idp.standing(s,own).original,s.target);
  store.teamFacts.agreed=[{skill:"coordination",level:5,reason:"Will lead the clinic",by:"Karim",at:"2026-12-02"}];assert.deepEqual([idp.standing(s,own).target,idp.standing(s,own).change.by],[5,"Karim"]);
});
test("what is shared holds no self-rating",()=>{
  start({selfSkills:rate(["coordination",2])});const shared=idp.sharedIdp(idp.fillIdp()),row=shared.rows.find(r=>r.skill==="coordination");assert.equal(row.verified,null);assert(!("now" in row)&&!("self" in row)&&!JSON.stringify(shared).includes("self"));
});
test("the way of a skill has nine steps, and an own check never becomes a verified one",()=>{
  start({selfSkills:rate(["coordination",5])});const row=idp.proposal("coordination");const steps=Object.fromEntries(idp.pathOf(row).map(s=>[s.id,s.done]));assert.deepEqual(Object.keys(steps),["baseline","plan","lesson","case","apply","evidence","review","verified","follow"]);assert.deepEqual([steps.baseline,steps.plan,steps.lesson,steps.verified,steps.review],[true,true,false,false,false]);
  store.teamFacts.records=[{skill:"coordination",level:3,at:"2026-12-01",source:"evidence"}];assert.equal(idp.pathOf(row,{evidence:[{lesson:"craft-coordination",skill:"coordination",shared:true,reviews:[{second:true,decision:"acknowledged"}]}]}).find(s=>s.id==="review").done,false,"a second opinion alone accepts nothing");
});
test("the building grows from the record: named counts, no stage above 100, nothing for an empty one",()=>{
  start();assert.deepEqual(buildingStages().map(s=>s.done),[0,0,0,0,0,0]);assert(buildingStages().every(s=>s.total>0&&s.percent===0&&!s.complete));
  const path=catalog.departments.find(d=>d.id==="architecture").technical;start({selfSkills:rate(...catalog.skills.slice(0,8).map(s=>[s.id,3])),unitProgress:Object.fromEntries(path.map(id=>[id,{readConfirmed:true,bestScore:100,application:"x".repeat(90),attempts:[],completedAt:"2026-12-01T00:00:00.000Z"}])),simulations:{"case:beam-duct":{runs:[{at:"x",points:4,end:"end",path:[0,0]}],draft:[],reflection:""}}});
  const s=Object.fromEntries(buildingStages().map(x=>[x.id,x]));assert.equal(s.foundation.done,5);assert.equal(s.foundation.complete,true);assert.equal(s.structure.done,path.length);assert.equal(s.facade.done,1);assert(Object.values(s).every(x=>x.percent<=100&&x.done<=x.total));assert.equal(buildingStages({followups:[{status:"used"},{status:"no_opportunity"}]}).at(-1).done,1);
});
