// The individual development plan: from a gap to a course, a practice, a real task, a reviewer and dates. Fixed rules make
// the proposal and say why. The person, and in Team mode the manager, change it with a reason.
import {catalog,leadLevel,lessonCard} from "./content.mjs";
import {addDays,localDay} from "./dom.mjs";
import {readDraft,writeDraft} from "./drafts.mjs";
import {myLevel,unitWork} from "./lead.mjs";
import {isDone,isStarted,myDepartment,practiceCount,state,statuses,teamFacts} from "./store.mjs";
export const IDP_KEY="idp",SIZE=5;
const BLANK={rows:[],adjust:[],made:""};
export const readIdp=()=>{const x=readDraft(IDP_KEY,BLANK);return {...x,rows:Array.isArray(x.rows)?x.rows:[],adjust:Array.isArray(x.adjust)?x.adjust:[]};};
export const saveIdp=value=>writeDraft(IDP_KEY,value);
// A missing assessment is not a level of zero: without any signal the present level is unknown and there is no gap to name.
export function standing(s,adjust=[]){
  const agreed=(teamFacts.agreed||[]).filter(a=>a.skill===s.skill).at(-1),own=adjust.filter(a=>a.skill===s.skill).at(-1),change=agreed||own||null,target=change?change.level:s.target,assessed=Boolean(s.verified||s.self||s.passed>0),now=assessed?s.working:null;
  return {skill:s.skill,assessed,now,verified:s.verified?.level??null,source:s.verified?"verified":s.self?"self":s.passed?"tests":"none",target,original:s.target,change:change&&{level:change.level,reason:change.reason,by:change.by||"",at:change.at},gap:assessed?Math.max(0,target-now):null};
}
// Which skills come first: named gaps by size, then skills of the own department that nobody has assessed yet.
export function priorities(list,department){
  const core=new Set(department?.skills||[]);
  return [...list].filter(s=>s.target>0&&(s.gap===null||s.gap>0)).sort((a,b)=>(b.gap??.5)-(a.gap??.5)||Number(core.has(b.skill))-Number(core.has(a.skill))||b.target-a.target||a.skill.localeCompare(b.skill));
}
export function proposal(skill,i=0,{today=new Date()}={}){
  const level=myLevel(),lessons=catalog.lessons.filter(l=>l.skills.includes(skill)&&!isDone(l.id)).sort((a,b)=>Number(b.skills[0]===skill)-Number(a.skills[0]===skill)||Number(isStarted(b.id))-Number(isStarted(a.id))||a.level.localeCompare(b.level)).slice(0,2).map(l=>l.id);
  const study=catalog.studies.filter(s=>s.skills.includes(skill)).sort((a,b)=>Number(Boolean(state.simulations[`case:${a.id}`]?.runs?.length))-Number(Boolean(state.simulations[`case:${b.id}`]?.runs?.length))||a.number-b.number)[0],unit=["leading-people","coaching","collaboration"].includes(skill)?"delegation":["communication","coordination","planning-control"].includes(skill)?"handover":"";
  return {skill,priority:i<2?1:i<4?2:3,lessons,practice:study?`case:${study.id}`:unit?`lead:${level}.${unit}`:"",task:"",reviewer:"",due:localDay(addDays(today,30*(i+1))),milestone:localDay(addDays(today,30*i+14)),status:"open"};
}
// Builds or completes the plan. What a person already wrote stays.
export function fillIdp(idp=readIdp()){
  const list=priorities(Object.values(statuses()).map(s=>standing(s,idp.adjust)),myDepartment()),have=new Set(idp.rows.map(r=>r.skill)),rows=[...idp.rows];
  for(const s of list){if(rows.length>=SIZE)break;if(!have.has(s.skill)){rows.push(proposal(s.skill,rows.length));have.add(s.skill);}}
  return {...idp,rows,made:idp.made||new Date().toISOString()};
}
// The way of one skill from the first look to a habit. Without Team mode the last three steps cannot happen, and say so.
export function pathOf(row,{evidence=[],followups=[]}={}){
  const s=statuses()[row.skill],lessons=catalog.lessons.filter(l=>l.skills.includes(row.skill)),practised=practiceCount(row.skill)>0,runs=catalog.studies.some(x=>x.skills.includes(row.skill)&&state.simulations[`case:${x.id}`]?.runs?.length)||catalog.simulations.some(x=>x.skills.includes(row.skill)&&state.simulations[x.id]?.runs?.length);
  const applied=lessons.some(l=>(state.unitProgress[l.id]?.application||"").trim().length>=80)||(row.practice.startsWith("lead:")&&unitWork(...row.practice.slice(5).split(".")).apply.text.trim().length>=80),mine=evidence.filter(e=>e.skill===row.skill||(lessonCard(e.lesson)?.skills||[]).includes(row.skill)),shared=mine.filter(e=>e.shared),accepted=shared.some(e=>e.reviews.some(r=>!r.second&&r.decision==="acknowledged"));
  return [["baseline",Boolean(s?.verified||s?.self||s?.passed)],["plan",true],["lesson",lessons.some(l=>isDone(l.id))],["case",runs],["apply",applied||(practised&&applied)],["evidence",shared.length>0,true],["review",accepted,true],["verified",Boolean(s?.verified&&s.verified.level>=Math.min(s.target||1,s.verified.level)),true],["follow",followups.some(f=>f.status==="used"&&(f.skill===row.skill)),true]].map(([id,done,team=false])=>({id,done,team}));
}
export const practiceTitle=unit=>{if(!unit)return null;const [kind,ref]=unit.split(":");if(kind==="case")return catalog.studies.find(s=>s.id===ref)?.title||null;const [level,u]=ref.split("."),l=leadLevel(level),x=catalog.units.find(y=>y.id===u);return l&&x?{en:`${x.title.en} (${l.title.en})`,ar:`${x.title.ar} (${l.title.ar})`}:null;};
export const practicePath=unit=>unit.startsWith("case:")?`/cases/${unit.slice(5)}`:`/lead/${unit.slice(5).replace(".","/")}`;
// What a manager receives. Self-ratings never leave the device: without a verified level the present level reads "not verified".
export const sharedIdp=idp=>({made:idp.made,rows:idp.rows.map(r=>{const s=standing(statuses()[r.skill],idp.adjust);return {skill:r.skill,verified:s.verified,target:s.target,reason:s.change?.reason||"",priority:r.priority,lessons:r.lessons,practice:r.practice,task:r.task,reviewer:r.reviewer,due:r.due,milestone:r.milestone,status:r.status};})});
