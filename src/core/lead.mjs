// KAD LEAD: which level fits a person, and how far each unit is. The steps are the same in both modes.
import {pathway} from "./positions.mjs";
import {team} from "./team.mjs";
import {readDraft} from "./drafts.mjs";
import {addDays,today} from "./dom.mjs";
import {catalog} from "./content.mjs";
import {myDepartment,myStage,state} from "./store.mjs";
export const LEVEL_KEY="lead:level";
export const unitKey=(level,unit)=>`lead:${level}.${unit}`;
// Departments with an own level come first (project management, support), then the career stage.
export function suggestedLevel(department=myDepartment()?.id||"",stage=myStage()?.id||""){
  const byDepartment=catalog.lead.find(l=>l.departments.includes(department)&&(!stage||l.stages.includes(stage)));
  return (byDepartment||catalog.lead.find(l=>!l.departments.length&&l.stages.includes(stage))||catalog.lead[0])?.id||"";
}
export const myLevel=()=>{const staff=team.user?.pathway||readDraft("kad-position"),p=pathway(staff.job,staff.grade),own=state.drafts[LEVEL_KEY];return p&&catalog.lead.some(l=>l.id===p.lead)?p.lead:catalog.lead.some(l=>l.id===own)?own:suggestedLevel();};
export const EMPTY={answers:{},checked:null,choice:null,exercise:"",seen:false,fields:{},apply:{text:"",at:"",none:""},rubric:[],follow:{},start:""};
export const unitWork=(level,unit)=>readDraft(unitKey(level,unit),EMPTY);
// Six steps. Application counts when it is written or when there was honestly no opportunity yet; that never counts as done work.
export function unitSteps(w){
  const written=w.apply.text.trim().length>=80;
  return [["check",Boolean(w.checked)],["decide",w.choice!==null],["exercise",w.exercise.trim().length>=60],["template",Object.values(w.fields).filter(v=>v.trim().length>4).length>=4],["apply",written],["rubric",written&&w.rubric.filter(Boolean).length>=3]];
}
export function unitProgress(level,unit){
  const w=unitWork(level,unit),steps=unitSteps(w),done=steps.filter(([,d])=>d).length;
  return {done,total:steps.length,started:done>0||Boolean(w.exercise)||Object.keys(w.answers).length>0,complete:done===steps.length,none:Boolean(w.apply.none)&&!steps[4][1]};
}
// The three looks back after the application: day 30, 60 and 90.
export const FOLLOW_DAYS=[30,60,90];
export const addDate=(date,days)=>{const d=addDays(new Date(`${date}T12:00:00`),days);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;};
export const followUps=w=>w.apply.at?FOLLOW_DAYS.map((day,i)=>({day,i,due:addDate(w.apply.at,day),...(w.follow[day]||{}),state:w.follow[day]?.at?w.follow[day].none?"none":"done":addDate(w.apply.at,day)<=today()?"due":"later"})):[];
export function followUpsDue(){
  return catalog.lead.flatMap(l=>catalog.units.flatMap(u=>followUps(unitWork(l.id,u.id)).filter(f=>f.state==="due").map(f=>({...f,level:l.id,unit:u.id}))));
}
