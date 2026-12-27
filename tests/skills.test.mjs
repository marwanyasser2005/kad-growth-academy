// Skill levels, targets, recommendations, plans and badges.
import test from "node:test";
import assert from "node:assert/strict";
import {contentFiles} from "../backend/lib/content-output.mjs";
import {BADGES,badgeFacts,badgeStatus} from "../src/core/badges.mjs";
import {buildPlan,recommend,weekPlan} from "../src/core/recommend.mjs";
import {INTERESTS,skillStatus,skillTargets} from "../src/core/skills.mjs";
const catalog=contentFiles()["catalog.json"],{lessons}=catalog,DONE={readConfirmed:true,bestScore:100,application:"a".repeat(90)},order=catalog.academies.flatMap(a=>a.modules.flatMap(m=>m.lessons)),mep=catalog.departments.find(d=>d.id==="mep"),stage=id=>catalog.stages.find(s=>s.id===id);
const now=Date.parse("2026-12-27T00:00:00Z"),status=extra=>skillStatus({skill:"listening",lessons,target:{level:3,basis:"proposed"},now,...extra}),passAll=Object.fromEntries(lessons.map(l=>[l.id,{bestScore:100}]));

test("a self-rating is never turned into a verified level",()=>{
  const s=status({self:{level:5,at:"2026-12-01"}});assert.equal(s.verified,null);assert.equal(s.confidence,"none");assert(s.estimated);assert.equal(s.working,4,"for planning it counts with caution");assert.deepEqual(s.sources,["self"]);
});
test("tests show knowledge up to level 3 only; a verified level wins over everything",()=>{
  const knows=status({progress:passAll});assert.equal(knows.knowledge,3);assert.equal(knows.verified,null);const records=[{skill:"listening",level:2,at:"2026-06-01"},{skill:"listening",level:4,at:"2026-11-01"},{skill:"other",level:5,at:"2026-12-01"}],v=status({progress:passAll,self:{level:1,at:"x"},records});
  assert.deepEqual([v.verified.level,v.working,v.gap,v.confidence,v.estimated],[4,4,0,"high",false]);assert.equal(status({records:[{skill:"listening",level:4,at:"2025-01-01"}]}).confidence,"medium","an old check loses confidence");
});
test("targets are proposals until the company sets its own",()=>{
  const t=skillTargets({department:mep,rank:4});assert(Object.values(t).every(x=>x.basis==="proposed"&&x.level>=1&&x.level<=5));assert(mep.skills.every(s=>t[s]));assert.deepEqual(skillTargets(),{});
  const own=skillTargets({department:mep,rank:4,company:{[mep.skills[0]]:5,listening:0,communication:9}});assert.deepEqual(own[mep.skills[0]],{level:5,basis:"company"});assert(!own.listening);assert.equal(own.communication.basis,"proposed","an impossible value is ignored");
});
test("every recommendation says why; assigned lessons come first and cannot be hidden",()=>{
  const list=recommend({lessons,order,department:mep,stage:stage("senior"),assignments:[{lesson:"sec-phishing",by:"Mona",due:"2026-12-20"}],pinned:["lead-coach"],hidden:["sec-phishing","lead-trust"],today:"2026-12-27"});
  assert(list.every(i=>i.reasons.length&&["mandatory","recommended","optional"].includes(i.kind)));assert.deepEqual([list[0].lesson.id,list[0].kind],["sec-phishing","mandatory"]);assert(list[0].reasons.some(r=>r.code==="overdue"));assert(!list.some(i=>i.lesson.id==="lead-trust"));assert(list.some(i=>i.lesson.id==="lead-coach"&&i.reasons.some(r=>r.code==="pinned")));
});
test("gaps, goals and mistakes move lessons forward; finished lessons disappear",()=>{
  const gap={negotiation:{skill:"negotiation",gap:3}},rank=(list,id)=>list.findIndex(i=>i.lesson.id===id),base=recommend({lessons,order,department:mep,stage:stage("senior")}),more=recommend({lessons,order,department:mep,stage:stage("senior"),statuses:gap,goalSkills:["negotiation"],missed:{"connect-negotiate":2}});
  assert.deepEqual(more.slice(0,2).map(i=>i.lesson.id),["connect-listen","connect-negotiate"],"the lesson it builds on comes directly before it");assert(rank(base,"connect-negotiate")!==1);assert(!recommend({lessons,order,progress:{"connect-negotiate":DONE},statuses:gap}).some(i=>i.lesson.id==="connect-negotiate"));
  const likes=INTERESTS.find(i=>i.id==="clients"),liked=recommend({lessons,order,department:mep,stage:stage("senior"),interests:[likes]}).filter(i=>i.reasons.some(r=>r.code==="interest"));assert(liked.length>=3&&liked.every(i=>likes.skills.includes(i.lesson.skills[0])));for(const i of INTERESTS)for(const s of i.skills)assert(catalog.skills.some(x=>x.id===s),`${i.id}: ${s}`);
  const start=recommend({lessons,order});assert.deepEqual(start.map(i=>i.lesson.id),order.slice(0,3),"without any information the academy starts at the beginning");assert.deepEqual(recommend({lessons,order,progress:Object.fromEntries(lessons.map(l=>[l.id,DONE]))}),[]);
});
test("a lesson waits for the lesson it builds on",()=>{
  const lesson=lessons.find(l=>l.pre?.length),list=recommend({lessons,order,pinned:[lesson.id]}),item=list.find(i=>i.lesson.id===lesson.id);assert.equal(item.waits,lesson.pre.at(-1));assert(list.some(i=>i.lesson.id===lesson.pre[0]));const week=weekPlan([item],300);assert.equal(week.items.length,0);
});
test("a week and longer plans respect the time a person has",()=>{
  const list=recommend({lessons,order,department:mep,stage:stage("senior")}),ready=list.filter(i=>!i.waits);assert(weekPlan(ready,60).minutes<=60);assert.equal(weekPlan(ready,5).items.length,1,"one lesson is always offered");
  for(const [horizon,phases] of [["7",1],["30",2],["60",2],["90",3],["quarter",3],["year",4]]){const plan=buildPlan(list,{horizon,weekly:60});assert.equal(plan.phases.length,phases,horizon);assert(plan.phases.every(p=>p.minutes<=p.weeks*60));const ids=plan.phases.flatMap(p=>p.lessons.map(i=>i.lesson.id));assert.equal(new Set(ids).size,ids.length);assert.equal(ids.length+plan.left,list.length);}
});
test("every department and stage gets a useful plan",()=>{for(const department of catalog.departments)for(const s of catalog.stages){const goal=skillTargets({department,rank:Number(s.rank)}),statuses=Object.fromEntries(catalog.skills.map(k=>[k.id,skillStatus({skill:k.id,lessons,target:goal[k.id]||null})])),list=recommend({lessons,order,department,stage:s,statuses});assert(list.filter(i=>i.kind==="recommended").length>=10,`${department.id} ${s.id}`);}});
test("badges need real work and show the way",()=>{
  const team=(evidence,mentoring)=>badgeStatus(badgeFacts({catalog,isDone:()=>false,evidence,mentoring})).filter(b=>["practice","mentor"].includes(b.id)).map(b=>b.earned);assert.deepEqual(team(2,2),[false,false]);assert.deepEqual(team(3,3),[true,true]);
  const facts=extra=>badgeFacts({catalog,isDone:()=>false,...extra});assert(badgeStatus(facts({})).every(b=>!b.earned&&b.percent===0&&b.total>0),"nothing is given for free");assert.equal(BADGES.length,10);
  const all=badgeStatus(facts({isDone:()=>true}));assert(!all.find(b=>b.id==="ai-essentials").earned,"the final test is missing");assert(badgeStatus(facts({isDone:()=>true,finals:()=>true})).find(b=>b.id==="ai-essentials").earned);
  const weeks=n=>Object.fromEntries(Array.from({length:n},(_,i)=>[new Date(Date.UTC(2026,0,4+i*14)).toISOString().slice(0,10),{minutes:15,points:1}]));assert(!badgeStatus(facts({activity:weeks(7)})).find(b=>b.id==="learner").earned);assert(badgeStatus(facts({activity:weeks(8)})).find(b=>b.id==="learner").earned,"weeks do not have to follow each other");
});
