// KAD Case Studies and KAD LEAD: complete in both languages, fair, and never pretending to be approved.
import test from "node:test";
import assert from "node:assert/strict";
import {contentFiles} from "../backend/lib/content-output.mjs";
import {loadContent} from "../backend/lib/content-source.mjs";
import {bestOn,follow} from "../src/core/branch.mjs";
import {shuffled} from "../src/core/assess.mjs";
import {rubricResult} from "../src/core/rubric.mjs";
const c=loadContent(),files=contentFiles(),arabic=/[\u0600-\u06ff]/;
globalThis.fetch=async path=>({ok:true,json:async()=>structuredClone(files[String(path).replace(/^content\//,"")])});
function pairs(value,where,visit){if(!value||typeof value!=="object")return;if(typeof value.en==="string"&&typeof value.ar==="string")return visit(value,where);for(const [k,v] of Object.entries(value))pairs(v,`${where}.${k}`,visit);}
const paths=(study,at=study.first,path=[])=>study.steps[at].end?[path]:study.steps[at].choices.flatMap((o,i)=>paths(study,o.next,[...path,i]));

test("twelve case studies in the asked order, one flagship, every text in both languages",()=>{
  assert.deepEqual(c.studies.map(s=>s.number),[1,2,3,4,5,6,7,8,9,10,11,12]);assert.deepEqual(c.studies.filter(s=>s.flagship).map(s=>s.id),["last-48-hours"]);
  for(const s of c.studies)pairs(s,s.id,(p,where)=>{assert(p.en.trim()&&p.ar.trim(),where);if(/[A-Za-z]{4}/.test(p.en))assert(arabic.test(p.ar),`${where}: ${p.ar}`);assert(!arabic.test(p.en),`${where}: ${p.en}`);});
});
test("every path of every case ends, is scored, and explains all options with four effects",()=>{
  let count=0;for(const s of c.studies){
    for(const path of paths(s)){count++;const now=follow(s,path);assert(now.done,s.id);assert.equal(now.turns.length,path.length);assert(now.points<=bestOn(s,now.turns));}
    for(const [id,step] of Object.entries(s.steps))for(const o of step.choices||[]){assert(o.feedback.en.length>25,`${s.id}.${id}`);for(const e of ["time","quality","scope","people"])assert(o.effects[e].en,`${s.id}.${id} ${e}`);}
    const perfect=[];for(let now=follow(s,perfect);!now.done;now=follow(s,perfect))perfect.push(now.step.choices.findIndex(x=>x.points===2));const best=follow(s,perfect);assert.equal(best.points,bestOn(s,best.turns),`${s.id}: the recommended way is the best way`);
  }assert(count>150);
});
test("the position and the length of an option do not give the answer away",()=>{
  const places=[0,0,0,0],longest={en:0,ar:0},short={en:0,ar:0};let decisions=0;const measure=choices=>{decisions++;for(const l of ["en","ar"]){const sizes=choices.map(o=>o.text[l].length),right=choices.find(o=>o.points===2).text[l].length;if(right===Math.max(...sizes))longest[l]++;if(right===Math.min(...sizes))short[l]++;}};for(const l of c.lead.levels)for(const u of c.lead.units)measure(l.units[u.id].decision.choices);
  for(const s of c.studies)for(const [id,step] of Object.entries(s.steps))if(step.choices){measure(step.choices);for(const run of [0,1,2])places[shuffled(step.choices.map((x,i)=>i),`${s.id}:${id}:${run}`).findIndex(i=>step.choices[i].points===2)]++;}
  const total=places.reduce((a,b)=>a+b,0);for(const n of places.slice(0,3))assert(n/total>.2&&n/total<.48,places.join());for(const l of ["en","ar"])assert(longest[l]/decisions<.45&&short[l]/decisions<.45,`${l}: longest ${longest[l]}, shortest ${short[l]} of ${decisions}`);
});
test("the flagship case passes through all roles, with two good ends and a log without names",()=>{
  const s=c.studies.find(x=>x.flagship),roles=Object.values(s.steps).map(x=>x.who).filter(Boolean);assert.deepEqual([...new Set(roles)],["junior","senior","team-leader","department-manager","pm","director"]);
  for(const step of Object.values(s.steps))for(const o of step.choices||[])assert(o.log?.en&&o.log.ar);const ends=paths(s).map(p=>follow(s,p)).reduce((m,x)=>m.set(x.at,(m.get(x.at)||0)+1),new Map());assert.deepEqual([...ends.keys()].sort(),["full","good","repair"]);
  // The Principal is asked only when the project manager's proposal crosses the limit.
  const best=[];for(let now=follow(s,best);!now.done;now=follow(s,best))best.push(now.step.choices.findIndex(x=>x.points===2));assert(!follow(s,best).turns.some(t=>t.step.who==="director"));assert.equal(follow(s,best).at,"good");
});
test("ten levels, two units each, with own examples, decisions, tasks and work products",()=>{
  const {levels,units}=c.lead;assert.deepEqual(levels.map(l=>l.id),["junior","intermediate","senior","team-leader","section-head","department-head","project-manager","director","principal","support"]);assert.deepEqual(units.map(u=>u.id),["handover","delegation"]);
  const seen=new Set();for(const l of levels)for(const u of units){const p=l.units[u.id];for(const k of ["context","weak","strong","task","model","apply"]){assert(!seen.has(p[k].en),`${l.id} ${k} is repeated`);seen.add(p[k].en);}assert(p.decision.choices.length>=3);}
  for(const u of units){assert(u.lesson>=10&&u.lesson<=15&&u.exercise>=10&&u.exercise<=15);assert.equal(u.rubric.length,4);assert(/decision owner/i.test(u.rubric[2].title.en));assert.equal(u.follow.length,3);assert(u.agenda.reduce((n,a)=>n+a.minutes,0)<=60);}
  pairs(c.lead,"lead",(p,where)=>assert(p.en.trim()&&p.ar.trim(),where));
});
test("the levels fit the career stages and departments of a person",async()=>{
  const {loadCatalog}=await import("../src/core/content.mjs");await loadCatalog();const {suggestedLevel}=await import("../src/core/lead.mjs");
  for(const [d,s,want] of [["architecture","intern","junior"],["mep","junior","junior"],["mep","intermediate","intermediate"],["architecture","senior","senior"],["pm","senior","project-manager"],["pm","junior","junior"],["architecture","team-leader","team-leader"],["","section-head","section-head"],["structure","department-manager","department-head"],["","director","director"],["hr","senior","support"],["it","junior","support"],["finance","","support"],["","","junior"]])assert.equal(suggestedLevel(d,s),want,`${d} ${s}`);
});
test("the handover rubric: three of four, and never without the decision owner",()=>{
  assert.equal(rubricResult([true,true,true,true],[2]).passed,true);assert.equal(rubricResult([true,false,true,true],[2]).passed,true);assert.equal(rubricResult([true,true,false,true],[2]).passed,false);assert.equal(rubricResult([false,false,true,true],[2]).passed,false);assert.equal(rubricResult([],[2]).count,0);
});
test("follow-ups come 30, 60 and 90 days after the application; no opportunity is not a failure",async()=>{
  const {EMPTY,addDate,followUps,unitSteps}=await import("../src/core/lead.mjs");assert.equal(addDate("2026-01-31",30),"2026-03-02");assert.equal(addDate("2026-12-02",30),"2027-01-01");
  const w={...EMPTY,apply:{text:"x".repeat(90),at:"2020-01-01",none:""},follow:{30:{at:"2020-02-01",none:true}}};assert.deepEqual(followUps(w).map(f=>f.state),["none","due","due"]);assert.deepEqual(followUps(EMPTY),[]);
  const steps=Object.fromEntries(unitSteps({...EMPTY,apply:{text:"",at:"",none:"2026-01-01"}}));assert.equal(steps.apply,false,"it is also not counted as applied");
});
test("nothing in the programs names a real project of the company or claims an approval",()=>{
  const text=JSON.stringify([c.studies,c.lead]);for(const p of c.company.projects)assert(!text.includes(p.title),p.title);assert(!/approved by KAD|معتمد من كاد|\bISO 9001\b/i.test(text));
});
