import test from 'node:test';
import assert from 'node:assert/strict';
import {startTeam} from './helpers/team.mjs';
import {groups,grades,pathway} from '../src/core/positions.mjs';
test('staff directory: paths, fail closed, HR only, and course guards',async()=>{
 process.env.KAD_STAFF='local';
 const t=await startTeam();
 try{
  const {employee,hr,outsider}=t.as, lesson='craft-brief',p={job:'ai-digital_ai-expert',grade:'junior',branch:'Cairo HQ'};
  assert.equal((await employee.put('/api/progress/'+lesson,{readConfirmed:true})).status,403);
  assert.equal((await employee.put('/api/staff-paths/employee',p)).status,403);
  assert.equal((await hr.put('/api/staff-paths/employee',{...p,job:'bd_department-head',grade:'junior'})).status,400);
  assert.equal((await hr.put('/api/staff-paths/employee',p)).status,200);
  assert.equal((await employee.get('/api/me')).data.user.pathway.job,p.job);
  assert.equal((await employee.put('/api/progress/ai-what',{readConfirmed:true})).status,200);
  assert.equal((await employee.put('/api/progress/'+lesson,{readConfirmed:true})).status,403);
  assert.equal((await employee.post('/api/tests',{kind:'final',ref:'practice'})).status,403);
  assert.equal((await employee.post('/api/certificates',{academy:'practice'})).status,403);
  assert.equal((await outsider.get('/api/staff-paths')).status,403);
  const html=(await t.guest().get('/')).raw.toString(),hash=html.match(/content\/([^/]+)\/catalog.json/)[1],folder='/content/'+hash+'/lessons/';
  const file=id=>{const l=t.library.catalog.lessons.find(l=>l.id===id);return l.academy+'.'+l.module+'.json';},allowed=file('ai-what'),denied=file(lesson);
  assert.equal((await t.guest().get(folder+allowed)).status,401);
  assert.equal((await employee.get(folder+allowed)).status,200);
  assert.equal((await employee.get(folder+denied)).status,403);
  // Overrides are local policy, not user-controlled preferences. Baseline stays open.
  assert.equal((await hr.put('/api/staff-paths/employee',{...p,custom:['bogus']})).status,400);
  assert.equal((await hr.put('/api/staff-paths/employee',{...p,custom:['practice']})).status,200);
  const custom=(await employee.get('/api/me')).data.user.pathway;
  assert.deepEqual(custom.courses,['soft','security','practice']);
  assert.equal((await employee.get(folder+allowed)).status,403);
  assert.equal((await employee.get(folder+denied)).status,200);
  assert.equal((await employee.put('/api/progress/ai-what',{readConfirmed:true})).status,403);
  assert.equal((await employee.put('/api/progress/'+lesson,{readConfirmed:true})).status,200);
  assert.equal((await hr.put('/api/staff-paths/employee',{...p,custom:null})).status,200);
  assert.equal((await employee.get(folder+allowed)).status,200);
  for(const g of groups)for(const j of g.jobs)for(const grade of grades){
    const route=pathway(j.id,grade);assert(route);for(const id of route.focus)assert(route.courses.includes(t.library.catalog.lessons.find(l=>l.id===id)?.academy),j.id+': '+id);
  }
 }finally{await t.stop();delete process.env.KAD_STAFF;}
});
