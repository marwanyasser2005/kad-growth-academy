import test from "node:test";
import assert from "node:assert/strict";
import {academyQuestions,academyStats,academyTracks,academyUnits,developmentLevels} from "../src/data/academy.mjs";
import {buildPlan,careerStages,departments,normalizeDepartment} from "../src/data/departments.mjs";
import {sectors} from "../src/data/sectors.mjs";
import {curriculum} from "../src/data/curriculum.mjs";

const all=Object.values(academyQuestions).flat(),checks=sectors.flatMap(s=>s.check),filled=x=>Boolean(x?.en?.trim()&&x?.ar?.trim());
test("six tracks, 40 units and 200 questions are complete in both languages",()=>{
 assert.deepEqual([academyStats.tracks,academyStats.units,academyStats.questions],[6,40,200]);assert.equal(academyTracks.at(-1).id,"craft");
 for(const u of academyUnits){
  for(const key of ["title","principle","scenario","mistake","mission","weak","strong"])assert(filled(u[key]),`${u.id} ${key}`);
  assert.equal(u.ideas.length,4,u.id);assert.equal(u.steps.length,4,u.id);assert([...u.ideas,...u.steps].every(filled),u.id);assert(developmentLevels.some(l=>l.id===u.level));
 }
 assert(/[\u0600-\u06ff]/.test(academyUnits.map(u=>u.title.ar).join()));
});
test("every question is original, with one correct answer among four different options",()=>{
 for(const q of [...all,...checks]){
  assert(filled(q.prompt)&&filled(q.explanation)&&q.options.every(o=>filled(o.text)),q.id);assert.equal(q.options.length,4);
  for(const l of ["en","ar"])assert.equal(new Set(q.options.map(o=>o.text[l])).size,4,`${q.id} ${l}`);
  assert.equal(q.options.filter(o=>o.id===q.correctId).length,1,q.id);
 }
 assert.equal(new Set(all.map(q=>q.prompt.en)).size,all.length);assert.equal(new Set(all.map(q=>q.prompt.ar)).size,all.length);
});
test("answers cannot be guessed from position or length",()=>{
 for(const id of ["o0","o1","o2","o3"]){const share=all.filter(q=>q.correctId===id).length/all.length;assert(share>.18&&share<.32,`${id} ${share}`);}
 for(const l of ["en","ar"]){
  const pick=choose=>all.filter(q=>{const lengths=q.options.map(o=>o.text[l].length);return q.options[lengths.indexOf(choose(...lengths))].id===q.correctId;}).length/all.length;
  assert(pick(Math.max)<.5,`longest ${l}`);assert(pick(Math.min)<.5,`shortest ${l}`);
 }
});
test("question option order is stable between builds",()=>assert.equal(academyQuestions["lead-purpose"].map(q=>q.correctId).join(),EXPECTED_ORDER));
const EXPECTED_ORDER="o2,o3,o2,o1,o3";
test("videos come only from reviewed library lessons",()=>{
 const published=new Set(curriculum.lessons.map(l=>l.youtubeId)),used=academyUnits.map(u=>u.youtubeId).filter(Boolean);
 assert(used.every(id=>published.has(id)));assert.equal(new Set(used).size,used.length,"one video is not reused for unrelated units");
});
test("departments and sectors point to real units, and every plan is useful",()=>{
 const ids=new Set(academyUnits.map(u=>u.id)),tracks=academyTracks.map(t=>t.id);
 assert.equal(departments.length,11);assert.equal(sectors.length,7);
 for(const d of departments){assert(d.path.length>=8&&d.path.every(id=>ids.has(id)),d.id);assert.equal(new Set(d.path).size,d.path.length);assert.equal(d.skills.length,5);assert(tracks.every(t=>filled(d.lens[t])),d.id);
  for(const stage of careerStages){const plan=buildPlan(academyUnits,{department:d.id,stage:stage.id});assert.equal(plan.ids.length,new Set(plan.ids).size);assert(plan.ids.length>=10);assert.equal(plan.ids[0],d.path[0]);}}
 for(const s of sectors){assert(s.units.every(id=>ids.has(id)),s.id);assert(s.drivers.length>=5&&s.risks.length>=3&&s.questions.length>=4&&s.check.length===3,s.id);}
});
test("low self-ratings and chosen sectors move units up the plan",()=>{
 const low=buildPlan(academyUnits,{department:"mep",ratings:{"mep-s5":1,"mep-s1":5}});assert.equal(low.ids[0],departments.find(d=>d.id==="mep").path[4]);assert.equal(low.reasons[low.ids[0]],"skill");
 assert.equal(buildPlan(academyUnits,{department:"mep",interests:["lead-scale"]}).ids[0],"lead-scale");
 assert.equal(normalizeDepartment("Urban Planning"),"urban");assert.equal(normalizeDepartment("Other"),"");
});
