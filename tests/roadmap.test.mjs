import test from 'node:test';
import assert from 'node:assert/strict';
import {groups} from '../src/core/positions.mjs';
import {allowedGrades,availableDivisions,availableDepartments,availableJobs,priorityOptions,validProfile,validIntake,roleLabel} from '../src/core/intake.mjs';
import {roadmap} from '../src/core/roadmap.mjs';
import {loadContent} from '../backend/lib/content-source.mjs';
const ids=new Set(loadContent().lessons.map(x=>x.lesson.id));
const employee={path:'employee',job:'ai-digital_ai-expert',grade:'junior',state:'active',goal:'ai',days:null};
test('Every allowed department, job, grade and priority leads to a valid next step; all other combinations are rejected',()=>{
 for(const path of ['student','graduate','employee'])for(const g of groups)for(const j of g.jobs)for(const grade of ['intern','junior','intermediate','senior','team-leader','section-head','department-manager','director'])for(const goal of ['ai','digital','communication']){
  const p={...employee,path,job:j.id,grade,goal,started:'2026-01-01',days:path==='student'?45:null};
  const allowed=allowedGrades(path,j.id).includes(grade);
  assert.equal(validProfile(p),allowed);
  if(!allowed){assert.throws(()=>roadmap(p));continue;}
  const r=roadmap(p,[],'2026-01-02');
  assert.equal(new Set(r.steps.map(x=>x.id)).size,r.steps.length);assert(r.steps.every(x=>ids.has(x.id)),p.job+': '+r.steps.filter(x=>!ids.has(x.id)).map(x=>x.id));assert.equal(r.next,r.steps[0]);
  assert.equal(roadmap(p,[r.next.id],'2026-01-02').next.id,r.steps[1].id);assert.equal(roadmap(p,r.steps.map(x=>x.id),'2026-01-02').next,null);
  assert(r.steps.some(x=>x.reason==='job'));
  if(path!=='employee')assert(!r.steps.some(x=>/^(lead-|ldr-)/.test(x.id)));
 }
});
test('Department hierarchy, role titles and grades reject contradictory choices',()=>{
 const student={...employee,path:'student',grade:'intern',days:30,division:'technology',department:'ai-digital'};
 assert(validIntake(student));assert(!validIntake({...student,department:'hr'}));assert(!validIntake({...student,division:'business'}));assert(!validIntake({...student,job:'bd_department-head'}));
 for(const job of ['bd_department-head','finance_finance-manager','executive_general-manager','urban_urban-design-manager','pm_project-manager']){
  assert.equal(allowedGrades('student',job).length,0);assert.equal(allowedGrades('graduate',job).length,0);assert.equal(allowedGrades('employee',job).length,1);assert(!allowedGrades('employee',job).includes('junior'));
 }
 assert.deepEqual(allowedGrades('employee','ai-digital_ai-expert'),['junior','intermediate','senior']);assert(!availableDivisions('student').some(d=>d.id==='leadership'));
 for(const path of ['student','graduate','employee'])for(const d of availableDivisions(path))for(const g of availableDepartments(path,d.id))for(const role of availableJobs(path,g.id))assert(allowedGrades(path,role.id).length);
 const ai=availableJobs('student','ai-digital')[0];assert.notEqual(roleLabel('student',ai).en,ai.en);assert.notDeepEqual(priorityOptions('employee','bd_department-head','department-manager'),priorityOptions('employee','ai-digital_ai-expert','junior'));
});
test('Trainees have separate outcomes and student training stops on time',()=>{
 for(const days of [30,45,60]){
  const j={...employee,path:'student',grade:'intern',started:'2026-01-01',days};
  assert.equal(roadmap(j,[],'2026-01-02').left,days-1);assert.equal(roadmap(j,[],'2026-04-01').next,null);assert.equal(roadmap(j,[],'2026-01-02').steps.length,{30:9,45:12,60:16}[days]);
 }
 assert.equal(roadmap({...employee,state:'pending'}).next,null);assert.notDeepEqual(roadmap({...employee,path:'graduate'}).steps,roadmap(employee).steps);
});
