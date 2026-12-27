// Notices come from two places: the learning record on this device, and the team server when someone is signed in.
import {addDays,daysBetween,today} from "./dom.mjs";
import {lessonCard} from "./content.mjs";
import {T,dateText,reviewsDue,state,teamFacts,tr} from "./store.mjs";
export const NOTICE_TYPES={
  assignment:["Assignments and due dates","التكليفات والمواعيد"],review:["Review checks","اختبارات المراجعة"],plan:["Development plan","خطة التطوير"],feedback:["Reviewed evidence and feedback","الأدلة المراجعة والملاحظات"],
  content:["New and updated content","المحتوى الجديد والمحدّث"],workshop:["Workshops","ورش العمل"],certificate:["Certificates and milestones","الشهادات والإنجازات"],idea:["Ideas","الأفكار"],mentoring:["Mentoring and onboarding","الإرشاد والتأهيل"]
};
export const serverNotices={items:[]};
export function notices(){
  const out=[],off=new Set(state.notices.off),read=new Set(state.notices.read),now=today();
  const add=(id,type,title,text,path,at)=>{if(!off.has(type))out.push({id,type,title,text,path,at,read:read.has(id),local:true});};
  for(const r of reviewsDue().slice(0,8))add(`review:${r.lesson}:${r.days}`,"review",T("Time for a short review","حان وقت مراجعة قصيرة"),T(`${tr(lessonCard(r.lesson).title)}: ${r.days}-day check`,`${tr(lessonCard(r.lesson).title)}: مراجعة بعد ${r.days} يومًا`),`/test/review/${r.lesson}.${r.days}`,new Date(r.since).toISOString());
  for(const a of teamFacts.assignments)if(a.status==="assigned"&&a.due){
    const left=daysBetween(now,a.due),title=tr(lessonCard(a.lesson)?.title||a.title||"");
    if(left<0)add(`due:${a.id}:late`,"assignment",T("A due date has passed","مر موعد محدد"),T(`${title}: due ${dateText(a.due)}`,`${title}: كان الموعد ${dateText(a.due)}`),a.lesson?`/lesson/${a.lesson}`:"/learning",a.due);
    else if(left<=3)add(`due:${a.id}:soon`,"assignment",T("A due date is close","اقترب موعد محدد"),T(`${title}: due ${dateText(a.due)}`,`${title}: الموعد ${dateText(a.due)}`),a.lesson?`/lesson/${a.lesson}`:"/learning",now);
  }
  for(const g of state.plan.goals)if(!g.done&&g.due&&g.due<=addDays(now,7).toISOString().slice(0,10))add(`goal:${g.id}:${g.due}`,"plan",g.due<now?T("A goal date has passed","مر موعد أحد أهدافك"):T("A goal is due soon","اقترب موعد أحد أهدافك"),g.text.slice(0,120),"/plan",g.due);
  if(state.plan.reviewAt&&state.plan.reviewAt<=now)add(`plan:${state.plan.reviewAt}`,"plan",T("Review your development plan","راجع خطة تطويرك"),T(`Planned for ${dateText(state.plan.reviewAt)}`,`كانت مقررة في ${dateText(state.plan.reviewAt)}`),"/plan",state.plan.reviewAt);
  return [...out,...serverNotices.items.filter(n=>!off.has(n.type))].sort((a,b)=>Number(a.read)-Number(b.read)||String(b.at).localeCompare(String(a.at)));
}
export const unread=()=>notices().filter(n=>!n.read).length;
