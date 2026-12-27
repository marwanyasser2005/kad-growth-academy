// Rule-based recommendations. Every item carries the reasons that put it there, so a learner can judge them.
import {lessonDone} from "./engine.mjs";
const WEIGHTS={assigned:100,overdue:40,pinned:60,onboarding:45,missed:35,gap:22,department:20,stage:14,goal:18,sector:8,interest:7,next:10,started:16};

export function recommend({lessons,progress={},department=null,stage=null,statuses={},assignments=[],pinned=[],hidden=[],missed={},goalSkills=[],sectors=[],interests=[],journey=[],order=[],today=""}){
  const byId=new Map(lessons.map(l=>[l.id,l])),done=id=>lessonDone(progress[id]),scores=new Map();
  const add=(id,code,points,params={})=>{
    const lesson=byId.get(id);if(!lesson||done(id))return;
    const item=scores.get(id)||{lesson,score:0,reasons:[]};item.score+=points;
    if(!item.reasons.some(r=>r.code===code&&(code!=="gap"||r.skill===params.skill)))item.reasons.push({code,...params});scores.set(id,item);
  };
  for(const a of assignments){add(a.lesson,"assigned",WEIGHTS.assigned,{by:a.by||"",due:a.due||""});if(a.due&&today&&a.due<today)add(a.lesson,"overdue",WEIGHTS.overdue,{due:a.due});}
  for(const id of pinned)add(id,"pinned",WEIGHTS.pinned);
  for(const id of journey)add(id,"onboarding",WEIGHTS.onboarding);
  for(const [id,count] of Object.entries(missed))add(id,"missed",WEIGHTS.missed,{count});
  if(department)for(const [i,id] of [...department.technical,...department.digital,...department.ai].entries())add(id,"department",WEIGHTS.department-Math.min(i,10));
  if(stage)for(const [i,id] of stage.lessons.entries())add(id,"stage",WEIGHTS.stage-i);
  // Lessons that the company wrote for a department or a career stage.
  for(const l of lessons){if(department&&l.depts?.includes(department.id))add(l.id,"department",WEIGHTS.department);if(stage&&l.stages?.includes(stage.id))add(l.id,"stage",WEIGHTS.stage);}
  for(const list of sectors)for(const id of list)add(id,"sector",WEIGHTS.sector);
  const gaps=Object.values(statuses).filter(s=>s.gap>0).sort((a,b)=>b.gap-a.gap);
  for(const lesson of lessons){
    // A gap may move a lesson forward only when its level suits the career stage.
    const fits=!stage||stage.levels.includes(lesson.level)||Number(lesson.level[1])<=Number(stage.levels.at(-1)[1]);
    for(const status of gaps)if(fits&&lesson.skills.includes(status.skill))add(lesson.id,"gap",WEIGHTS.gap*Math.min(status.gap,3)/3*(lesson.skills[0]===status.skill?1:.6),{skill:status.skill,gap:status.gap});
    for(const interest of interests)if(fits&&interest.skills.includes(lesson.skills[0]))add(lesson.id,"interest",WEIGHTS.interest,{interest:interest.id});
    for(const skill of goalSkills)if(lesson.skills.includes(skill))add(lesson.id,"goal",WEIGHTS.goal,{skill});
    if((progress[lesson.id]?.bestScore||progress[lesson.id]?.readConfirmed||progress[lesson.id]?.application)&&!done(lesson.id))add(lesson.id,"started",WEIGHTS.started);
  }
  // A lesson that builds on another one waits until that one is finished.
  for(const item of [...scores.values()])for(const pre of item.lesson.pre||[])if(!done(pre)&&byId.has(pre)){
    const before=scores.get(pre);add(pre,"next",WEIGHTS.next+(before?0:item.score*.5),{for:item.lesson.id});item.score*=.6;item.waits=pre;
  }
  if(!scores.size)for(const id of order)if(!done(id)){add(id,"next",WEIGHTS.next);if(scores.size>=3)break;}
  const rank=new Map(order.map((id,i)=>[id,i])),skip=new Set(hidden);
  return [...scores.values()].filter(item=>!skip.has(item.lesson.id)||item.reasons.some(r=>r.code==="assigned"))
    .map(item=>({...item,score:Math.round(item.score*10)/10,kind:item.reasons.some(r=>r.code==="assigned")?"mandatory":item.score>=16?"recommended":"optional"}))
    .sort((a,b)=>(b.kind==="mandatory")-(a.kind==="mandatory")||b.score-a.score||(rank.get(a.lesson.id)??999)-(rank.get(b.lesson.id)??999));
}
// Fills a week with whole lessons. At least one lesson is always offered, even for a very small goal.
export function weekPlan(items,minutes){
  const out=[];let used=0;
  for(const item of items){if(item.waits&&!out.some(x=>x.lesson.id===item.waits))continue;if(out.length&&used+item.lesson.minutes>minutes)continue;out.push(item);used+=item.lesson.minutes;if(used>=minutes-10)break;}
  return {items:out,minutes:used};
}
// Longer plans. Each phase gets the lessons that fit its weeks, in the order of the recommendations.
export const HORIZONS={"7":[1],"30":[2,2],"60":[4,4],"90":[4,4,5],quarter:[4,4,5],year:[13,13,13,13]};
export function buildPlan(items,{horizon="90",weekly=60}={}){
  const queue=[...items],phases=[];
  for(const weeks of HORIZONS[horizon]||HORIZONS["90"]){
    // One tenth of the time stays free for tests and review checks.
    const budget=weeks*weekly*.9,phase={weeks,lessons:[],minutes:0};
    while(queue.length&&(!phase.lessons.length||phase.minutes+queue[0].lesson.minutes<=budget)){const item=queue.shift();phase.lessons.push(item);phase.minutes+=item.lesson.minutes;}
    phases.push(phase);
  }
  return {phases,left:queue.length};
}
