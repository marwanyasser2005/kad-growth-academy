import {daysBetween,esc,today} from "../core/dom.mjs";
import {catalog,details,lessonCard,simulationCard,skill} from "../core/content.mjs";
import {on} from "../core/kit.mjs";
import {badgeFacts,badgeStatus} from "../core/badges.mjs";
import {weekPlan} from "../core/recommend.mjs";
import {T,academyState,count,dateText,isDone,isStarted,myDepartment,myStage,nDays,nMinutes,number,recommendations,reviewsDue,state,statuses,teamFacts,testPassed,timeText,tr,weekDays,weekMinutes} from "../core/store.mjs";
import {team} from "../core/team.mjs";
import {notices} from "../core/notices.mjs";
import {icon} from "../ui/icons.mjs";
import {alert,bar,levelBar,linkButton,meta,row,rows,section,textLink} from "../ui/components.mjs";
import {itemOf,kindTag,lessonCode,lessonRow,reasonText,recentItems} from "../ui/learning.mjs";

// The one thing to do now: a late duty, a due review, the lesson in progress, then the best recommendation.
export function nextAction(list=recommendations()){
  const duty=list.find(i=>i.reasons.some(r=>r.code==="overdue"))||list.find(i=>i.kind==="mandatory"&&i.reasons.some(r=>r.code==="assigned"&&r.due&&daysBetween(today(),r.due)<=7));
  if(duty)return {lesson:duty.lesson,why:reasonText(duty.reasons,1)};
  const due=reviewsDue()[0];if(due)return {review:due,lesson:lessonCard(due.lesson),why:T(`${nDays(due.days)} have passed. Three questions keep it in your memory.`,`مضى على الدرس ${nDays(due.days)}. ثلاثة أسئلة تثبت ما تعلمته.`)};
  const open=state.recent.find(r=>r.type==="lesson"&&lessonCard(r.id)&&isStarted(r.id)&&!isDone(r.id));
  if(open)return {lesson:lessonCard(open.id),why:T("You started this lesson. Finish it while it is fresh.","بدأت هذا الدرس. أكمله وهو ما زال حاضرًا."),resume:true};
  const first=list[0];return first?{lesson:first.lesson,why:reasonText(first.reasons,1)}:null;
}
const greeting=()=>{const h=new Date().getHours(),name=(team.user?.name||state.profile.name||"").trim().split(/\s+/)[0];const text=h<12?T("Good morning","صباح الخير"):h<17?T("Good afternoon","طاب يومك"):T("Good evening","مساء الخير");return name?`${text}${T(", ","، ")}${esc(name)}`:text;};
export const page={
  details:true,title:()=>T("Home","الرئيسية"),crumbs:()=>[[T("Home","الرئيسية")]],
  view(){
    const list=recommendations(),act=nextAction(list),plan=weekPlan(list.filter(i=>i.lesson.id!==act?.lesson?.id||act?.review),Math.max(15,state.profile.weeklyGoal-(act?.lesson&&!act.review?act.lesson.minutes:0))),dept=myDepartment(),stage=myStage(),days=weekDays(),used=weekMinutes(),goal=state.profile.weeklyGoal;
    const duties=teamFacts.assignments.filter(a=>a.status==="assigned"&&a.lesson).sort((a,b)=>(a.due||"9").localeCompare(b.due||"9")),due=reviewsDue();
    const gaps=stage||Object.keys(state.selfSkills).length?Object.values(statuses()).filter(s=>s.gap>0).sort((a,b)=>b.gap-a.gap||b.target-a.target).slice(0,3):[];
    const started=Object.keys(state.unitProgress).some(isStarted),news=notices().filter(n=>!n.read&&n.type!=="review").slice(0,3);
    const sim=pickSim(),active=catalog.academies.map(a=>[a,academyState(a)]).filter(([,s])=>s.done>0&&s.percent<100).sort((a,b)=>b[1].percent-a[1].percent).slice(0,3);
    const recent=recentItems(8).filter(r=>r.id!==act?.lesson?.id).slice(0,3),badge=badgeStatus(badgeFacts({catalog,isDone,simulations:state.simulations,activity:state.activity,finals:id=>testPassed("final",id)})).filter(b=>!b.earned&&b.done>0).sort((a,b)=>b.percent-a.percent)[0];
    return `<div class="page"><header class="page-head"><h1 tabindex="-1">${greeting()}</h1><p>${[dept&&esc(tr(dept.title)),stage&&esc(tr(stage.title)),dateText(today(),{weekday:"long",day:"numeric",month:"long"})].filter(Boolean).join(" · ")}</p></header>
    ${act?.lesson?`<section class="next" aria-label="${T("Your next step","خطوتك التالية")}"><div><span class="kicker">${act.review?T("Review check","اختبار مراجعة"):act.resume?T("Continue","أكمل"):started?T("Your next step","خطوتك التالية"):T("Start here","ابدأ من هنا")}</span><h2>${esc(tr(act.lesson.title))}</h2><p>${act.why}</p>${meta(["clock",act.review?nMinutes(3):nMinutes(act.lesson.minutes)],["library",lessonCode(act.lesson)])}</div>${linkButton(act.review?`/test/review/${act.review.lesson}.${act.review.days}`:`/lesson/${act.lesson.id}`,act.resume?T("Continue lesson","أكمل الدرس"):act.review?T("Start review","ابدأ المراجعة"):T("Start lesson","ابدأ الدرس"),{after:"arrow-right"})}</section>`:alert("ok",T("You have completed every lesson.","أكملت كل الدروس."),T("Use the practice lab and the review checks to keep your skills fresh.","استخدم معمل التطبيق واختبارات المراجعة للحفاظ على مهاراتك."))}
    ${!dept||!stage?alert("",T("Get suggestions that fit your role","احصل على اقتراحات تناسب دورك"),T("Tell us your department and career stage. It takes ten seconds.","حدد قسمك ومرحلتك المهنية. يستغرق الأمر عشر ثوانٍ."),{actions:linkButton("/profile",T("Complete my profile","أكمل ملفي"),{small:true})}):""}
    <div class="split"><div class="stack l">
    ${duties.length?section(T("Assigned to you","مكلف به"),rows(duties.slice(0,5).map(a=>lessonRow(a.lesson,{reason:a.due?(a.due<today()?`<b style="color:var(--danger)">${T("Late since","متأخر منذ")} ${dateText(a.due)}</b>`:`${T("Due","الموعد")} ${dateText(a.due)}`):T("No due date","دون موعد"),end:kindTag("mandatory")}))),{actions:duties.length>5?textLink("/learning",T("See all","عرض الكل")):""}):""}
    ${section(T("This week","هذا الأسبوع"),rows([...(act?.lesson&&!act.review?[lessonRow(act.lesson.id,{number:1,reason:act.why})]:[]),...due.slice(act?.review?1:0,2).map(r=>row({path:`/test/review/${r.lesson}.${r.days}`,title:`${T("Review","مراجعة")}: ${esc(tr(lessonCard(r.lesson).title))}`,text:T("Three questions to remember it longer","ثلاثة أسئلة لتتذكره مدة أطول"),mark:icon("history","s"),end:nMinutes(3)})),...plan.items.map((i,n)=>lessonRow(i.lesson.id,{number:n+(act?.lesson&&!act.review?2:1),reason:reasonText(i.reasons,1)}))]),{text:T(`Chosen to fit your ${nMinutes(goal)} a week. Change it in your plan.`,`مختار ليناسب ${nMinutes(goal)} أسبوعيًا. يمكنك تعديله من خطتك.`),actions:textLink("/plan",T("My plan","خطتي"))})}
    ${sim?section(T("Practice a real situation","تدرّب على موقف حقيقي"),rows([row({path:`/practice/sim/${sim.id}`,title:esc(tr(sim.title)),text:esc(tr(simulationCard(sim.id).summary)),mark:icon("flask-conical","s"),end:icon("chevron-right","s")})]),{actions:textLink("/practice",T("Practice lab","معمل التطبيق"))}):""}
    ${active.length?section(T("Academies in progress","أكاديميات قيد التقدم"),rows(active.map(([a,s])=>row({path:`/academies/${a.id}`,title:esc(tr(a.title)),text:bar(s.percent,tr(a.title)),mark:esc(a.code),end:`<span class="num">${number(s.done)} / ${number(s.lessons)}</span>`})))):""}
    </div><aside class="stack l">
    <section class="card"><h2 style="font-size:var(--t-card)">${T("Your week","أسبوعك")}</h2><div class="today" aria-hidden="true">${days.map(d=>`<div class="day ${d.minutes?"on":""} ${d.key===today()?"now":""}"><span>${d.date.toLocaleDateString(state.language==="ar"?"ar-EG":"en-GB",{weekday:"narrow"})}</span><b>${d.minutes?icon("check","s"):number(d.date.getDate())}</b></div>`).join("")}</div><p class="small soft" style="margin-block:var(--s4) var(--s2)">${used?T(`${nMinutes(used)} of ${nMinutes(goal)}`,`${nMinutes(used)} من ${nMinutes(goal)}`):T("Your first lesson starts this week’s count.","أول درس يبدأ عدّاد هذا الأسبوع.")}</p>${bar(Math.min(100,used/goal*100),T("Weekly goal","الهدف الأسبوعي"))}</section>
    ${news.length?`<section class="card"><div class="card-head"><h2 style="font-size:var(--t-card)">${T("New for you","جديد لك")}</h2>${textLink("/notifications",T("All","الكل"))}</div><ul class="stack s">${news.map(n=>`<li><a href="#${esc(n.path)}" class="row-title">${esc(n.title)}</a><span class="row-text">${esc(n.text||"")}</span></li>`).join("")}</ul></section>`:""}
    <section class="card"><div class="card-head"><h2 style="font-size:var(--t-card)">${T("Skills to strengthen","مهارات لتقويتها")}</h2>${textLink("/skills",T("All","الكل"))}</div>${gaps.length?`<ul class="stack">${gaps.map(g=>`<li class="stack s"><a class="row-title" href="#/skills/${g.skill}">${esc(tr(skill(g.skill).title))}</a>${levelBar(g.working,g.target,tr(skill(g.skill).title))}</li>`).join("")}</ul><p class="hint" style="margin-block-start:var(--s4)">${T("Black shows where you are, the red frame your target.","الأسود يوضح موقعك والإطار الأحمر هدفك.")}</p>`:`<p class="small soft">${T("Rate your skills once to see where to focus. Only you can see your own ratings.","قيّم مهاراتك مرة لتعرف أين تركز. لا يرى تقييمك الذاتي سواك.")}</p><p style="margin-block-start:var(--s3)">${linkButton("/skills",T("Rate my skills","قيّم مهاراتي"),{small:true})}</p>`}</section>
    ${upcoming()}
    ${recent.length?`<section class="card"><h2 style="font-size:var(--t-card);margin-block-end:var(--s3)">${T("Recently opened","فتحته مؤخرًا")}</h2><ul class="stack s">${recent.map(r=>{const x=itemOf(r);return `<li><a class="row-title" href="#${esc(x.path)}">${esc(x.title)}</a><span class="row-text tiny">${x.label}</span></li>`;}).join("")}</ul></section>`:""}
    ${badge?`<section class="card"><div class="card-head"><h2 style="font-size:var(--t-card)">${T("Closest badge","أقرب شارة")}</h2>${textLink("/achievements",T("All","الكل"))}</div><p class="row-title">${esc(tr(badge.title))}</p><p class="small soft" style="margin-block-end:var(--s3)">${esc(tr(badge.rule))}</p><div class="progress-line">${bar(badge.percent,tr(badge.title))}<span>${number(badge.done)} / ${number(badge.total)}</span></div></section>`:""}
    <section class="card"><h2 style="font-size:var(--t-card)">${T("Work faster with AI","اعمل أسرع مع الذكاء الاصطناعي")}</h2><p class="small soft">${T(`${number(details.prompts.length)} ready prompts for emails, minutes, RFIs and reports, each with checks and a data warning.`,`${number(details.prompts.length)} أمرًا جاهزًا للبريد والمحاضر والاستفسارات والتقارير، مع نقاط مراجعة وتنبيه للبيانات.`)}</p><div class="actions" style="margin-block-start:var(--s4)">${linkButton("/ai/prompts",T("Open the library","افتح المكتبة"),{small:true})}${linkButton("/ai/checker",T("Check a prompt","افحص أمرًا"),{small:true,variant:"quiet"})}</div></section>
    </aside></div></div>`;
  }
};
// Workshops and company articles, in Team mode only.
function upcoming(){
  const {workshops,articles}=teamFacts.highlights;if(!workshops.length&&!articles.length)return "";
  return `<section class="card stack">${workshops.length?`<div class="card-head" style="margin:0"><h2 style="font-size:var(--t-card)">${T("Coming up","قريبًا")}</h2>${textLink("/knowledge/workshops",T("All","الكل"))}</div><ul class="stack s">${workshops.slice(0,2).map(w=>`<li><a class="row-title" href="#/knowledge/workshops">${esc(w.title)}</a><span class="row-text tiny">${dateText(w.at,{weekday:"short",day:"numeric",month:"short"})} · ${timeText(w.at)}${w.registered?` · ${T("you are registered","أنت مسجل")}`:""}</span></li>`).join("")}</ul>`:""}
  ${articles.length?`<div class="card-head" style="margin:0"><h2 style="font-size:var(--t-card)">${T("New in the knowledge hub","جديد في مركز المعرفة")}</h2>${textLink("/knowledge",T("All","الكل"))}</div><ul class="stack s">${articles.slice(0,2).map(a=>`<li><a class="row-title" href="#/knowledge/article/${esc(a.id)}">${esc(a.title)}</a><span class="row-text tiny">${dateText(a.at)}</span></li>`).join("")}</ul>`:""}</section>`;
}
function pickSim(){
  const open=catalog.simulations.filter(s=>!state.simulations[s.id]?.runs?.length);if(!open.length)return null;
  const wanted=new Set([...(myDepartment()?.skills||[]),...state.plan.goals.map(g=>g.skill)]);return open.find(s=>s.skills.some(x=>wanted.has(x)))||open[0];
}
