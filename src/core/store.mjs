// The open record and everything a page needs to read or change it.
import {REFLECTION_MIN,lessonDone} from "./engine.mjs";
import {RULES,dueReviews} from "./assess.mjs";
import {academy,academyLessons,catalog,department as findDepartment,lessonCard,sector,stage as findStage} from "./content.mjs";
import {localDay,today} from "./dom.mjs";
import {deleteSnapshot,readSnapshot,writeSnapshot} from "./idb.mjs";
import {recommend} from "./recommend.mjs";
import {INTERESTS,skillStatus,skillTargets} from "./skills.mjs";
import {STORAGE_KEY,accountKey,freshState,loadState,mergeOlder,olderKey,recoverStorage,saveState,storageStatus,validateImport} from "./state.mjs";

export let state=freshState();
export let route={path:"/",params:{},query:new URLSearchParams()};
export const setRoute=next=>{route=next;};
export const T=(en,ar)=>state.language==="ar"?ar:en;
export const tr=pair=>typeof pair==="string"?pair:(pair?.[state.language]??pair?.en??"");
export const locale=(language=state.language)=>language==="ar"?"ar-EG-u-nu-latn":"en-GB";
export const number=n=>Number(n).toLocaleString(locale());
// "3 of 12". Two numbers around a slash change places in Arabic, words do not.
export const outOf=(n,total)=>T(`${number(n)} of ${number(total)}`,`${number(n)} من ${number(total)}`);
export const percent=n=>`${number(Math.round(n))}%`;
// Arabic counts: 1, 2, 3–10 and 11 or more take different noun forms. Returns number and noun together.
export function count(n,[one,many],[single,two,few,rest],language=state.language){
  if(language!=="ar")return `${number(n)} ${n===1?one:many}`;
  if(n===1)return single;if(n===2)return two;
  return `${number(n)} ${n%100>=3&&n%100<=10?few:rest}`;
}
// The words above stand alone or as a subject. After a verb Arabic says درسًا واحدًا and درسين, after a preposition درسين.
export const gen=text=>text.replace(/(?<=[\u0621-\u064A]{3})ان$/,"ين");
export const acc=text=>gen(text).replace(/^([\u0621-\u064A]+) واحد$/,"$1ًا واحدًا");
export const nLessons=(n,language)=>count(n,["lesson","lessons"],["درس واحد","درسان","دروس","درسًا"],language);
export const nQuestions=n=>count(n,["question","questions"],["سؤال واحد","سؤالان","أسئلة","سؤالًا"]);
export const nMinutes=n=>count(n,["min","min"],["دقيقة","دقيقتان","دقائق","دقيقة"]);
export const nHours=(n,language)=>count(n,["hour","hours"],["ساعة واحدة","ساعتان","ساعات","ساعة"],language);
export const nTime=minutes=>minutes<90?nMinutes(minutes):`${T("about","نحو")} ${gen(nHours(Math.round(minutes/60)))}`;
export const nDays=n=>count(n,["day","days"],["يوم واحد","يومان","أيام","يومًا"]);
export const nMissed=n=>count(n,["wrong answer","wrong answers"],["إجابة خاطئة واحدة","إجابتان خاطئتان","إجابات خاطئة","إجابة خاطئة"]);
export const nSessions=n=>count(n,["session","sessions"],["جلسة واحدة","جلستان","جلسات","جلسة"]);
export const nAccounts=n=>count(n,["account","accounts"],["حساب واحد","حسابان","حسابات","حسابًا"]);
export const nDrafts=n=>count(n,["draft","drafts"],["مسودة واحدة","مسودتان","مسودات","مسودة"]);
export const nPoints=n=>count(n,["point","points"],["نقطة واحدة","نقطتان","نقاط","نقطة"]);
export const nCourses=(n,language)=>count(n,["course","courses"],["كورس واحد","كورسان","كورسات","كورسًا"],language);
export const nIdeas=n=>count(n,["idea","ideas"],["فكرة واحدة","فكرتان","أفكار","فكرة"]);
// Characters that are still missing: "add 5 more characters".
export const nMoreLetters=n=>count(n,["more character","more characters"],["حرفًا واحدًا","حرفين","أحرف أخرى","حرفًا آخر"]);
export const nPeople=n=>count(n,["person","people"],["شخص واحد","شخصان","أشخاص","شخصًا"]);
export function dateText(value,options={day:"numeric",month:"short",year:"numeric"},language=state.language){
  if(!value)return "—";const d=/^\d{4}-\d{2}-\d{2}$/.test(value)?new Date(`${value}T12:00:00`):new Date(value);
  return Number.isNaN(d.getTime())?"—":d.toLocaleDateString(locale(language),options);
}
export const timeText=value=>{const d=new Date(value);return Number.isNaN(d.getTime())?"—":d.toLocaleTimeString(locale(),{hour:"numeric",minute:"2-digit"});};

// ---- Saving ----
const ACTIVE_ACCOUNT="kad-growth.active-account";
export let recordKey=STORAGE_KEY;
export const rememberedAccount=()=>{try{return localStorage.getItem(ACTIVE_ACCOUNT)||"";}catch{return "";}};
function rememberAccount(userId){try{if(userId)localStorage.setItem(ACTIVE_ACCOUNT,userId);else localStorage.removeItem(ACTIVE_ACCOUNT);}catch{}}
let snapshotTimer=null;
const listeners=new Set();
export const onSave=fn=>listeners.add(fn);
export function flushSnapshot(){if(!snapshotTimer)return;clearTimeout(snapshotTimer);snapshotTimer=null;writeSnapshot(recordKey,state).catch(()=>{});}
// While somebody types, saving waits for a short pause. What still waits is saved when the page is hidden or closed.
let typing=null;
export function persistSoon(){clearTimeout(typing);typing=setTimeout(persist,400);}
export function flushRecord(){if(typing)persist();flushSnapshot();}
export function persist(){
  clearTimeout(typing);typing=null;if(!state.language)return true;
  const ok=saveState(state,null,recordKey);if(ok)blank=false;for(const fn of listeners)fn(ok);
  clearTimeout(snapshotTimer);snapshotTimer=setTimeout(flushSnapshot,400);
  return ok;
}
export function replaceState(next){state=next;persist();}
// The record of an earlier release. All of it comes over on the first visit, later only what changed there.
const seenKey=key=>`${olderKey(key)}.seen`,readRecord=text=>{try{return text?validateImport(JSON.parse(text)):null;}catch{return null;}};
// "blank" means that this visit has no record of its own yet: nothing was read, restored or saved.
let blank=false;
// Puts a restored record in place. A damaged entry is kept beside it, so that nothing is thrown away.
function restore(record){
  if(!storageStatus.available)try{const raw=localStorage.getItem(recordKey);if(raw)localStorage.setItem(`${recordKey}.damaged`,raw);recoverStorage(null,recordKey);}catch{}
  state=record;blank=false;persist();
}
function adoptOlder({again=false}={}){
  let raw=null,seen=null;try{raw=localStorage.getItem(olderKey(recordKey));seen=localStorage.getItem(seenKey(recordKey));}catch{}
  const older=(again||raw!==seen)&&readRecord(raw);if(!older)return false;
  restore(blank?older:mergeOlder(state,older,readRecord(seen)));
  if(storageStatus.available)try{localStorage.setItem(seenKey(recordKey),raw);}catch{}
  return true;
}
const forget=key=>Promise.all([key,olderKey(key)].map(k=>deleteSnapshot(k).catch(()=>{})));
async function restoreSnapshot(key){
  try{const snapshot=await readSnapshot(key);if(!snapshot?.language)return false;restore(validateImport(snapshot));return true;}catch{return false;}
}
// Opens a record. When the working copy is missing or damaged, the IndexedDB copy is restored. After that comes the
// work from an earlier release, and as a last resort the copies that the earlier release left behind.
export async function openRecord(userId=""){
  flushSnapshot();
  const {language}=state;recordKey=userId?accountKey(userId):STORAGE_KEY;rememberAccount(userId);
  state=loadState(null,recordKey);blank=!storageStatus.available||storageStatus.empty;
  let restored=blank&&await restoreSnapshot(recordKey);
  adoptOlder();
  if(blank)restored=adoptOlder({again:true})||await restoreSnapshot(olderKey(recordKey));
  if(!state.language&&language){state.language=language;persist();}
  return {restored};
}
export async function resetRecord(){
  const {language}=state;clearTimeout(snapshotTimer);snapshotTimer=null;
  recoverStorage(null,recordKey);try{for(const key of [`${recordKey}.damaged`,olderKey(recordKey),seenKey(recordKey)])localStorage.removeItem(key);}catch{}await forget(recordKey);
  state=freshState();state.language=language;persist();
}
export async function forgetAccountRecord(userId){
  const key=accountKey(userId);if(key===recordKey){clearTimeout(snapshotTimer);snapshotTimer=null;}
  try{for(const name of [key,olderKey(key),seenKey(key)])localStorage.removeItem(name);}catch{}await forget(key);
}
// Another tab saved the same record: adopt it, so an older tab cannot overwrite newer work.
export function adoptExternalChange(event){
  if(event.key===olderKey(recordKey)&&event.newValue)return adoptOlder();
  if(event.key!==recordKey||!event.newValue)return false;
  try{state=validateImport(JSON.parse(event.newValue));return true;}catch{return false;}
}

// ---- Team facts that personal mode does not have. team.mjs fills them in. ----
export const teamFacts={pathway:null,active:false,environment:"",assignments:[],approvals:{},agreed:[],records:[],companyTargets:null,company:null,features:null,practice:{},highlights:{workshops:[],articles:[]},mail:"important"};

// ---- Learning ----
export const progressOf=id=>state.unitProgress[id]||{};
export const upsertProgress=id=>(state.unitProgress[id]??={readConfirmed:false,attempts:[],bestScore:0,application:""});
export const rules={...RULES};
export const setRules=next=>{Object.assign(rules,RULES,next||{});};
// A lesson from the content studio can have its own pass mark.
export const passMark=id=>(id&&lessonCard(id)?.pass)||rules.pass;
export const isDone=id=>lessonDone(state.unitProgress[id],passMark(id));
export const isStarted=id=>{const p=state.unitProgress[id];return Boolean(p&&(p.readConfirmed||p.bestScore||p.application?.trim()||p.attempts?.length))||Boolean(state.activities[id]);};
export const shareDone=ids=>ids.length?Math.round(ids.filter(isDone).length/ids.length*100):0;
export const testOf=(kind,ref)=>state.tests[`${kind}:${ref}`]||{attempts:[],best:0,passedAt:null};
export const testPassed=(kind,ref)=>{const t=testOf(kind,ref);return Boolean(t.passedAt)||t.best>=rules.pass;};
export const reviewsDue=()=>dueReviews(state.reviews).filter(r=>lessonCard(r.lesson));
export const myDepartment=()=>findDepartment(state.profile.department)||null;
export const myStage=()=>findStage(state.profile.role)||null;
export const mySectors=()=>(state.profile.sectors||[]).map(sector).filter(Boolean);
export const targets=()=>skillTargets({department:myDepartment(),rank:Number(myStage()?.rank||0),company:teamFacts.companyTargets});
export function practiceCount(skillId){
  const lessons=catalog.lessons.filter(l=>l.skills.includes(skillId)&&(state.unitProgress[l.id]?.application||"").trim().length>=80).length;
  const runs=catalog.simulations.filter(s=>s.skills.includes(skillId)&&state.simulations[s.id]?.runs?.length).length+catalog.studies.filter(s=>s.skills.includes(skillId)&&state.simulations[`case:${s.id}`]?.runs?.length).length;
  return lessons+runs;
}
export function statuses(){
  const goal=targets(),out={};
  for(const s of catalog.skills)out[s.id]=skillStatus({skill:s.id,lessons:catalog.lessons,progress:state.unitProgress,target:goal[s.id]||null,self:state.selfSkills[s.id]||null,records:teamFacts.records,practice:practiceCount(s.id),pass:rules.pass});
  return out;
}
// Lessons whose questions were answered wrongly in module, final or review tests.
export function missedLessons(){
  const out={};
  for(const [key,test] of Object.entries(state.tests)){if(key.startsWith("base:"))continue;const last=test.attempts.at(-1);if(!last?.wrong?.length)continue;for(const q of last.wrong){const id=q.replace(/-q\d+$/,"");out[id]=(out[id]||0)+1;}}
  return out;
}
export function journeyLessons(){
  const current=state.onboarding.journey&&journeys.find(j=>j.id===state.onboarding.journey);if(!current)return [];
  return current.phases.flatMap(p=>p.tasks).filter(t=>t.lesson&&!state.onboarding.done[t.id]).slice(0,4).map(t=>t.lesson);
}
let journeys=[];
export const setJourneys=list=>{journeys=list||[];};
export function recommendations(){
  const order=catalog.academies.flatMap(a=>a.modules.flatMap(m=>m.lessons));
  return recommend({lessons:teamFacts.pathway?catalog.lessons.filter(l=>teamFacts.pathway.courses.includes(l.academy)):catalog.lessons,progress:state.unitProgress,department:myDepartment(),stage:myStage(),statuses:myStage()||Object.keys(state.selfSkills).length?statuses():{},
    assignments:teamFacts.assignments.filter(a=>a.status==="assigned"&&a.lesson&&a.kind!=="suggested"&&!a.hold),pinned:state.plan.pinned,hidden:state.plan.hidden,missed:missedLessons(),
    goalSkills:state.plan.goals.filter(g=>!g.done&&g.skill).map(g=>g.skill),sectors:mySectors().map(s=>s.lessons),interests:INTERESTS.filter(i=>state.plan.interests.includes(i.id)),journey:journeyLessons(),order,today:today()});
}
export function academyState(a){
  const lessons=academyLessons(a),done=lessons.filter(l=>isDone(l.id)).length;
  const tests=a.modules.filter(m=>testPassed("module",`${a.id}.${m.id}`)).length;
  return {lessons:lessons.length,done,percent:lessons.length?Math.round(done/lessons.length*100):0,tests,modules:a.modules.length,final:testPassed("final",a.id),minutes:lessons.reduce((sum,l)=>sum+l.minutes,0)};
}
// An academy record needs every required module and the final test. Modules named "advanced" are optional.
export const requiredModules=a=>a.modules.filter(m=>m.id!=="advanced");
export function academyRecordReady(a){return requiredModules(a).every(m=>m.lessons.every(isDone))&&testPassed("final",a.id);}
// The way to the certificate of several courses: required lessons only, and the last percent waits for the final tests.
export function groupPercent(courses){
  const must=courses.flatMap(requiredModules).flatMap(m=>m.lessons),done=must.filter(isDone).length;
  return courses.length&&courses.every(academyRecordReady)?100:Math.min(99,must.length?Math.round(done/must.length*100):0);
}

// ---- Activity: points and minutes are added up per day and only on this record ----
export const POINTS={read:5,lesson:15,application:10,module:30,final:60,review:8,simulation:12,activity:4,base:10,idea:10};
export function addActivity(kind,minutes=0,day=today()){
  const entry=state.activity[day]??={minutes:0,points:0};
  entry.points=Math.min(5000,entry.points+(POINTS[kind]||0));entry.minutes=Math.min(1440,entry.minutes+minutes);
}
export const weekStart=(date=new Date())=>{const d=new Date(date);d.setHours(12,0,0,0);d.setDate(d.getDate()-d.getDay());return d;}; // Sunday, the first work day in Egypt
export function weekDays(date=new Date()){const start=weekStart(date);return Array.from({length:7},(_,i)=>{const d=new Date(start);d.setDate(d.getDate()+i);const key=localDay(d);return {key,date:d,...(state.activity[key]||{minutes:0,points:0})};});}
export const weekMinutes=()=>weekDays().reduce((sum,d)=>sum+d.minutes,0);
// Points of finished work. Records from releases 1 to 3 and restored backups name finished lessons and passed tests but
// no points for them, so somebody could stand at zero with lessons done. The total is never below what the record proves,
// and nothing is written or counted twice: it is the larger of the two numbers.
export const LESSON_POINTS=POINTS.read+POINTS.application+POINTS.lesson;
export const provenPoints=()=>catalog.lessons.filter(l=>isDone(l.id)).length*LESSON_POINTS+Object.entries(state.tests).reduce((sum,[key,t])=>sum+(t.passedAt?POINTS[key.split(":")[0]]*(/^(module|final):/.test(key)?1:0):0),0);
export const totalPoints=()=>Math.max(Object.values(state.activity).reduce((sum,d)=>sum+(d.points||0),0),provenPoints());
export function weekStreak(){
  let weeks=0;const start=weekStart();
  for(let i=0;i<520;i++){const d=new Date(start);d.setDate(d.getDate()-7*i);if(weekDays(d).some(x=>x.minutes>0))weeks++;else if(i>0)break;}
  return weeks;
}
// Notes the page that a person opened. A redraw of the same page writes nothing: otherwise two open tabs would
// answer each other’s changes for ever.
let opened="";
export function remember(type,id,title=""){if(opened===`${type}:${id}`)return;opened=`${type}:${id}`;state.recent=[{type,id,...(title?{title:title.slice(0,300)}:{}),at:new Date().toISOString()},...state.recent.filter(r=>!(r.type===type&&r.id===id))].slice(0,20);persist();}
export const isMarked=(type,id)=>state.marks.some(m=>m.type===type&&m.id===id);
export function toggleMark(type,id){
  const on=!isMarked(type,id);state.marks=on?[{type,id,at:new Date().toISOString()},...state.marks]:state.marks.filter(m=>!(m.type===type&&m.id===id));
  if(type==="video")state.saved=on?[...new Set([...state.saved,id])]:state.saved.filter(x=>x!==id);
  persist();return on;
}
export const reflectionReady=text=>typeof text==="string"&&text.trim().length>=REFLECTION_MIN;
export {academy};
