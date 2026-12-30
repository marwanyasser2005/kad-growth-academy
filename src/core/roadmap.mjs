import {pathway} from './positions.mjs';
import {validProfile} from './intake.mjs';
const priorities={
 student:{ai:['ai-data-classes','ai-prompt-parts','ai-prompt-compare','ai-accountability'],digital:['dig-files','dig-review','dig-teamwork','dig-process-map'],communication:['connect-listen','soft-email','soft-receive-feedback','soft-present']},
 graduate:{ai:['ai-data-classes','ai-prompt-compare','ai-accountability','ai-feasibility'],digital:['dig-review','dig-process-map','dig-automation','dig-measure'],communication:['connect-updates','soft-email','deliver-handover','soft-present']},
 employee:{ai:['ai-data-classes','ai-prompt-parts','ai-prompt-compare','ai-accountability'],digital:['dig-files','dig-process-map','dig-automation','dig-measure'],communication:['connect-listen','soft-email','connect-updates','soft-present']}
};
const managementGoals={communication:['lead-delegate','ldr-performance','connect-updates','soft-receive-feedback'],digital:['dig-process-map','dig-measure','dat-kpi','dig-automation'],ai:['ai-data-classes','ai-accountability','ai-feasibility','ai-prompt-compare']};
export function roadmap(j,done=[],day=new Date().toISOString().slice(0,10)){
 if(!validProfile(j))throw Error('Invalid training profile');
 const role=pathway(j.job,j.grade),student=j.path==='student',graduate=j.path==='graduate',employee=j.path==='employee';
 const management=employee&&['team-leader','section-head','department-manager','director'].includes(j.grade);
 const goal=(management?managementGoals:priorities[j.path])[j.goal];
 const intro=student?['onb-consultancy','soft-conduct','soft-email','dig-files','adapt-responsible-ai']:
  graduate?['onb-first-weeks','connect-updates','deliver-scope','dig-review','ai-accountability']:['sec-sharing'];
 const steps=[],seen=new Set();
 const add=(ids,reason)=>{for(const id of ids)if(!seen.has(id)){seen.add(id);steps.push({id,reason});}};
 // The trainee plan never proposes a managerial lesson/level. Include a department-specific activity even in the shortest plan.
 const focus=[...role.focus.filter(x=>employee||!(/^(lead-|ldr-)/.test(x)))];
 const discipline=role.group.focus.filter(x=>employee||!(/^(lead-|ldr-)/.test(x)));
 if(employee)add([discipline[0]||focus[0]],'job');
 add(intro,'base');
 add(discipline.slice(0,student?1:2),'job');
 add(goal.slice(0,2),'goal');
 add(focus,'job');
 add(goal.slice(2),'goal');
 add(student?['onb-mentor','soft-receive-feedback']:graduate?['pm-quality','pm-progress','deliver-handover','soft-present']:['dig-measure','deliver-close-loop'],'apply');
 if(student){
  const size={30:9,45:12,60:16}[j.days];
  add(['dig-teamwork','soft-focus','ai-writing','connect-meetings','soft-receive-feedback','dig-review','connect-listen','sec-sharing','onb-mentor'],'apply');
  const core=steps.filter(x=>x.id!=='soft-present').slice(0,size-1);
  steps.splice(0,steps.length,...core,{id:'soft-present',reason:'apply'});
 }
 const remaining=steps.filter(s=>!done.includes(s.id));
 const left=student?j.days-Math.floor((Date.parse(day)-Date.parse(j.started))/86400000):null;
 return {role,steps,remaining,left,next:j.state==='active'&&(!student||left>0)?(remaining[0]??null):null};
}
