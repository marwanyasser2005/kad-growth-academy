// Notices come from two places: the learning record on this device, and the team server when someone is signed in.
import {addDays,daysBetween,localDay,today} from "./dom.mjs";
import {catalog,lessonCard} from "./content.mjs";
import {T,academyRecordReady,dateText,isDone,nDays,nLessons,reviewsDue,state,teamFacts,timeText,tr,gen} from "./store.mjs";
export const NOTICE_TYPES={
  assignment:["Assignments and due dates","التكليفات والمواعيد"],review:["Review checks","اختبارات المراجعة"],plan:["Development plan","خطة التطوير"],feedback:["Reviewed evidence and feedback","الأدلة المراجعة والملاحظات"],
  suggestion:["Suggestions for the week","اقتراحات الأسبوع"],content:["New and updated content","المحتوى الجديد والمحدّث"],workshop:["Workshops","ورش العمل"],certificate:["Certificates and milestones","الشهادات والإنجازات"],idea:["Ideas","الأفكار"],mentoring:["Mentoring and onboarding","الإرشاد والتأهيل"]
};
export const serverNotices={items:[]};
export function notices(){
  const out=[],off=new Set(state.notices.off),read=new Set(state.notices.read),now=today();
  const add=(id,type,title,text,path,at)=>{if(!off.has(type))out.push({id,type,title,text,path,at,read:read.has(id),local:true});};
  for(const r of reviewsDue().slice(0,8))add(`review:${r.lesson}:${r.days}`,"review",T("Time for a short review","حان وقت مراجعة قصيرة"),T(`${tr(lessonCard(r.lesson).title)}: ${r.days}-day check`,`${tr(lessonCard(r.lesson).title)}: مراجعة بعد ${gen(nDays(r.days))}`),`/test/review/${r.lesson}.${r.days}`,new Date(r.since).toISOString());
  for(const a of teamFacts.assignments)if(a.status==="assigned"&&a.due&&a.kind!=="suggested"&&!a.hold){
    const left=daysBetween(now,a.due),title=tr(lessonCard(a.lesson)?.title||a.title||"");
    if(left<0)add(`due:${a.id}:late`,"assignment",T("A due date has passed","مر موعد محدد"),T(`${title}: due ${dateText(a.due)}`,`${title}: كان الموعد ${dateText(a.due)}`),a.lesson?`/lesson/${a.lesson}`:a.path||"/learning",a.due);
    else if(left<=3)add(`due:${a.id}:soon`,"assignment",T("A due date is close","اقترب موعد محدد"),T(`${title}: due ${dateText(a.due)}`,`${title}: الموعد ${dateText(a.due)}`),a.lesson?`/lesson/${a.lesson}`:a.path||"/learning",now);
  }
  for(const g of state.plan.goals)if(!g.done&&g.due&&g.due<=addDays(now,7).toISOString().slice(0,10))add(`goal:${g.id}:${g.due}`,"plan",g.due<now?T("A goal date has passed","مر موعد أحد أهدافك"):T("A goal is due soon","اقترب موعد أحد أهدافك"),g.text.slice(0,120),"/plan",g.due);
  if(state.plan.reviewAt&&state.plan.reviewAt<=now)add(`plan:${state.plan.reviewAt}`,"plan",T("Review your development plan","راجع خطة تطويرك"),T(`Planned for ${dateText(state.plan.reviewAt)}`,`كانت مقررة في ${dateText(state.plan.reviewAt)}`),"/plan",state.plan.reviewAt);
  // A workshop with a seat for this person, from one day before.
  for(const w of teamFacts.highlights.workshops)if(w.registered&&daysBetween(now,w.at)<=1)add(`workshop:${w.id}:${w.at}`,"workshop",T("Your workshop is about to start","اقترب موعد ورشتك"),`${w.title} · ${dateText(w.at)} ${timeText(w.at)}`,"/knowledge/workshops",now);
  const done=catalog.lessons.filter(l=>isDone(l.id)),last=done.map(l=>state.unitProgress[l.id]?.completedAt||"").sort();
  for(const n of [5,10,25,50,100])if(done.length>=n&&done.length<n*2)add(`milestone:${n}`,"certificate",`${T("You have finished","أنهيت")} ${nLessons(n)}`,T("See which badges are close.","شاهد الشارات القريبة منك."),"/achievements",last[n-1]||now);
  for(const a of catalog.academies)if(academyRecordReady(a))add(`record:${a.id}`,"certificate",T("Your completion record is ready","سجل إتمامك جاهز"),tr(a.title),`/certificate/${a.id}`,last.at(-1)||now);
  // Once a week, and only for people who have started and not learned yet this week.
  const sunday=localDay(addDays(now,-new Date(`${now}T12:00:00`).getDay()));
  if(done.length&&!Object.entries(state.activity).some(([day,a])=>day>=sunday&&a.minutes))add(`week:${sunday}`,"suggestion",T("Your suggestions for this week are ready","اقتراحات هذا الأسبوع جاهزة"),T("Chosen by your role, gaps and goals.","مختارة حسب دورك وفجواتك وأهدافك."),"/plan",sunday);
  return [...out,...serverNotices.items.filter(n=>!off.has(n.type))].sort((a,b)=>Number(a.read)-Number(b.read)||String(b.at).localeCompare(String(a.at)));
}
export const unread=()=>notices().filter(n=>!n.read).length;
