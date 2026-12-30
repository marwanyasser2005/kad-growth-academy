import test from "node:test";
import assert from "node:assert/strict";
import {groups,grades} from "../src/core/positions.mjs";
import {roadmap} from "../src/core/roadmap.mjs";
import {loadContent} from "../backend/lib/content-source.mjs";
const ids=new Set(loadContent().lessons.map(x=>x.lesson.id));
const employee={path:"employee",job:"ai-digital_ai-expert",grade:"junior",state:"active",goal:"ai"};
test("Every role, grade and development goal leads to a single valid next step",()=>{
 for(const g of groups)for(const j of g.jobs)for(const grade of grades)for(const goal of ["ai","digital","communication"]){
  const p={...employee,job:j.id,grade,goal},r=roadmap(p);
  assert.equal(new Set(r.steps.map(x=>x.id)).size,r.steps.length);
  assert(r.steps.every(x=>ids.has(x.id)));assert.equal(r.next,r.steps[0]);
  assert.equal(roadmap(p,[r.next.id]).next.id,r.steps[1].id);
  assert.equal(roadmap(p,r.steps.map(x=>x.id)).next,null);
 }
});
test("Trainees have separate outcomes and student training stops on time",()=>{
 for(const days of [30,45,60]){
  const j={...employee,path:"student",started:"2026-01-01",days};
  assert.equal(roadmap(j,[],"2026-01-02").left,days-1);
  assert.equal(roadmap(j,[],"2026-04-01").next,null);
  assert.equal(roadmap(j,[],"2026-01-02").steps.length,days/5+3+(days===60?1:0));
 }
 assert.equal(roadmap({...employee,state:"pending"}).next,null);
 assert.notDeepEqual(roadmap({...employee,path:"graduate"}).steps,roadmap(employee).steps);
});
