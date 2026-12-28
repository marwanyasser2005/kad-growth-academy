// Certificates: one for every track, course and professional specialization. All of them follow from the learning
// record: nothing can be issued by hand, and nothing says more than what was really finished.
// Names: "soft" is a course, "track.lead" a track, "spec.team-leadership" a specialization, "leadership" the video library.
import {canIssueRecord,checksumString} from "./engine.mjs";
import {academy,academyLessons,catalog,details,lessonCard,specialization,track} from "./content.mjs";
import {academyRecordReady,academyState,groupPercent,isDone,persist,progressOf,requiredModules,state,testOf} from "./store.mjs";

const latest=list=>list.filter(Boolean).sort().at(-1)||"",finished=id=>progressOf(id).completedAt||progressOf(id).attempts?.at(-1)?.at||"";
const minutesOf=ids=>ids.reduce((sum,id)=>sum+(lessonCard(id)?.minutes||0),0),mean=list=>list.length?Math.round(list.reduce((a,b)=>a+b,0)/list.length):0;
// The skills that most of the lessons train. They are named on the certificate.
export function mainSkills(ids,limit=3){
  const n=new Map();for(const id of ids)(lessonCard(id)?.skills||[]).forEach((s,i)=>n.set(s,(n.get(s)||0)+(i?1:2)));
  return [...n].sort((a,b)=>b[1]-a[1]).slice(0,limit).map(([id])=>id);
}
const required=a=>requiredModules(a).flatMap(m=>m.lessons);
function courseAward(a){
  // The certificate counts what was finished: the required lessons, and optional ones only when they are done.
  const must=required(a),ids=[...must,...academyLessons(a).map(l=>l.id).filter(id=>!must.includes(id)&&isDone(id))],s=academyState(a),final=testOf("final",a.id);
  return {ref:a.id,kind:"course",id:a.id,path:`/academies/${a.id}`,hue:a.id,code:a.code,icon:a.icon,title:a.title,lessons:ids.length,minutes:minutesOf(ids),score:final.best,ready:academyRecordReady(a),percent:s.percent,done:must.filter(isDone).length,total:must.length,final:s.final,
    at:latest([final.passedAt,...must.map(finished)]),skills:mainSkills(ids)};
}
function trackAward(t){
  const done=t.lessons.filter(isDone).length;
  return {ref:`track.${t.id}`,kind:"track",id:t.id,path:`/tracks/${t.id}`,hue:t.hue||t.id,code:t.code,icon:t.icon,title:t.title,lessons:t.lessons.length,minutes:minutesOf(t.lessons),score:mean(t.lessons.map(id=>progressOf(id).bestScore||0)),ready:t.lessons.length>0&&done===t.lessons.length,percent:Math.round(done/(t.lessons.length||1)*100),done,total:t.lessons.length,
    at:latest(t.lessons.map(finished)),skills:mainSkills(t.lessons)};
}
function specAward(s){
  const courses=s.courses.map(academy).filter(Boolean).map(courseAward);
  return {ref:`spec.${s.id}`,kind:"spec",id:s.id,path:`/specializations/${s.id}`,hue:s.hue,code:s.id.split("-").map(w=>w[0]).join("").toUpperCase(),icon:s.icon,title:s.title,courses,lessons:courses.reduce((n,c)=>n+c.lessons,0),minutes:courses.reduce((n,c)=>n+c.minutes,0),score:mean(courses.map(c=>c.score)),ready:courses.length>0&&courses.every(c=>c.ready),
    percent:groupPercent(s.courses.map(academy).filter(Boolean)),done:courses.filter(c=>c.ready).length,total:courses.length,at:latest(courses.map(c=>c.at)),skills:mainSkills(s.courses.map(academy).filter(Boolean).flatMap(required),4)};
}
// The certificate of releases 1 to 3: twenty video lessons, nine written cases and the leadership challenge.
export const foundationReady=()=>Boolean(details)&&canIssueRecord(details.videos.lessons,details.cases,state);
function libraryAward(){
  const list=details?.videos.lessons||[],passed=list.filter(v=>(state.progress[v.id]?.bestScore||0)>=80).length;
  return {ref:"leadership",kind:"library",id:"leadership",path:"/knowledge/videos",hue:"lead",code:"LIB",icon:"clapperboard",title:{en:"Leadership foundations by video",ar:"أساسيات القيادة بالفيديو"},lessons:list.length,minutes:0,score:mean(list.map(v=>state.progress[v.id]?.bestScore||0)),ready:foundationReady(),percent:Math.round(passed/(list.length||1)*100),done:passed,total:list.length,at:state.capstone.submittedAt||"",skills:[]};
}
export function award(ref){
  const at=String(ref).indexOf("."),kind=at<0?"":ref.slice(0,at),id=ref.slice(at+1);
  if(kind==="track"){const t=track(id);return t?trackAward(t):null;}
  if(kind==="spec"){const s=specialization(id);return s?specAward(s):null;}
  if(ref==="leadership")return libraryAward();
  const a=academy(ref);return a?courseAward(a):null;
}
export const allAwards=()=>[...catalog.specializations.map(specAward),...catalog.academies.map(courseAward),...catalog.tracks.map(trackAward),...(details?[libraryAward()]:[])];
export const readyAwards=()=>allAwards().filter(x=>x.ready);
// Personal mode has no server that could issue a number. This one belongs to the record on this device: the same
// certificate always gets the same number, and the certificate itself says that nobody verified it.
export function localNumber(a){
  const sum=checksumString(`${state.deviceProfileId}:${a.ref}:${a.at}`).toUpperCase();
  return `KAD-${a.kind==="spec"?"S-":a.kind==="track"?"T-":""}${a.code}-${(a.at||new Date().toISOString()).slice(0,4)}-${sum.slice(0,4)}-${sum.slice(4,8)}`;
}
// ---- The moment when a certificate becomes ready ----
const seenKey=ref=>`award:${ref}`;
export const newAwards=()=>readyAwards().filter(x=>!state.notices.read.includes(seenKey(x.ref)));
export function markAwards(list){
  const add=list.map(x=>seenKey(x.ref)).filter(k=>!state.notices.read.includes(k));if(!add.length)return;
  state.notices.read=[...state.notices.read,...add].slice(-2000);persist();
}
