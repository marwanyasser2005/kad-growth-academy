import {positionsLink} from "../core/guard.mjs";
import {esc,today} from "../core/dom.mjs";
import {catalog,lessonCard,skill} from "../core/content.mjs";
import {T,academyRecordReady,academyState,dateText,isDone,isStarted,myDepartment,myStage,nLessons,nMinutes,number,recommendations,reviewsDue,state,statuses,teamFacts,timeText,tr,weekDays,weekMinutes,acc,gen} from "../core/store.mjs";
import {notices} from "../core/notices.mjs";
import {icon} from "../ui/icons.mjs";
import {alert,bar,levelBar,linkButton,row,rows,section,textLink} from "../ui/components.mjs";
import {itemOf,reasonText,recentItems} from "../ui/learning.mjs";
import {bestSpecialization,courseCard,heightOf,lessonArt,lessonTile,ring,specCard,videoCard} from "../ui/cards.mjs";
import {buildingSvg,town} from "../ui/iso.mjs";
import {hueStyle} from "../ui/hues.mjs";
import {assignmentRow} from "../ui/assignments.mjs";
import {readIdp} from "../core/idp.mjs";
import {followUpsDue} from "../core/lead.mjs";
import {stagesView} from "../ui/stages.mjs";
import {nextAction,nextPath} from "../ui/next.mjs";
import {myFirstName,nameForm,namesMissing} from "../ui/names.mjs";
import {dailyCard,fillDaily} from "../ui/daily.mjs";
import {videoPicks} from "../ui/videos.mjs";

const greeting=()=>{const h=new Date().getHours(),name=myFirstName();const text=h<12?T("Good morning","صباح الخير"):h<17?T("Good afternoon","طاب يومك"):T("Good evening","مساء الخير");return name?`${text}${T(", ","، ")}${esc(name)}`:text;};
// All courses as one town. A phone shows it in three streets.
const myTown=()=>town(catalog.academies.map(a=>{const s=academyState(a),title=esc(tr(a.title));return {id:a.id,progress:heightOf(a),title,path:`/academies/${a.id}`,note:`${title}: ${T(`${number(s.done)} of ${nLessons(s.lessons)}`,`${number(s.done)} من ${gen(nLessons(s.lessons))}`)}`};}),{columns:narrow()?4:6,label:T("Your town: every course is a building","مدينتك: كل كورس مبنى")});
const narrow=()=>typeof innerWidth==="number"&&innerWidth<760;
export const page={
  details:true,title:()=>T("Home","الرئيسية"),crumbs:()=>[[T("Home","الرئيسية")]],
  view(){
    const list=recommendations(),act=nextAction(list),dept=myDepartment(),stage=myStage(),days=weekDays(),used=weekMinutes(),goal=state.profile.weeklyGoal,rest=list.filter(i=>i.lesson.id!==act?.lesson?.id||act?.review).slice(0,narrow()?4:8);
    const duties=teamFacts.assignments.filter(a=>a.status==="assigned"&&(a.lesson||a.title)).sort((a,b)=>(a.due||"9").localeCompare(b.due||"9")),due=reviewsDue().slice(act?.review?1:0,3);
    const gaps=stage||Object.keys(state.selfSkills).length?Object.values(statuses()).filter(s=>s.gap>0).sort((a,b)=>b.gap-a.gap||b.target-a.target).slice(0,3):[],news=notices().filter(n=>!n.read&&n.type!=="review").slice(0,3);
    const recent=recentItems(8).filter(r=>r.id!==act?.lesson?.id).slice(0,4),active=catalog.academies.map(a=>[a,academyState(a)]).filter(([a,s])=>s.done>0&&!academyRecordReady(a)).sort((a,b)=>b[1].percent-a[1].percent),started=Object.keys(state.unitProgress).some(isStarted),spec=bestSpecialization(stage?.id,list.slice(0,20).map(i=>i.lesson.id)),floors=catalog.lessons.filter(l=>isDone(l.id)).length;
    return `<div class="page home">${document.querySelector('meta[name="kad-mode"]')?.content==="personal"?`<a class="kad-path" href="#/journey"><b>${T("My career roadmap","مساري المهني")}</b><span>${T("Start or resume your assigned plan","ابدأ أو تابع خطة تطويرك الشخصية")}</span></a>`:positionsLink()}
    <section class="hero" aria-label="${T("Your next step","خطوتك التالية")}"><div class="hero-text"><h1 tabindex="-1">${greeting()}</h1>${dept||stage?`<p class="hero-role">${[dept&&esc(tr(dept.title)),stage&&esc(tr(stage.title))].filter(Boolean).join(" · ")}</p>`:""}<p class="hero-sub">${floors?T(`${nLessons(floors)} done. Your town is growing.`,`أنهيت ${acc(nLessons(floors))}، ومدينتك تكبر.`):started?T("Your first floor is on its way. Finish the lesson to see it rise.","أول دور في الطريق. أكمل الدرس لتراه يرتفع."):T("Every lesson is a floor. Every course is a building. Start yours.","كل درس دور، وكل كورس مبنى. ابدأ مدينتك.")}</p>
      ${act?.lesson?`<div class="hero-next hue" style="${hueStyle(act.lesson.academy)}">${lessonArt(act.lesson)}<div><span class="hero-kicker">${act.review?T("Quick review","مراجعة سريعة"):act.resume?T("Continue","أكمل"):started?T("Your next lesson","درسك التالي"):T("Start here","ابدأ من هنا")}</span><h2>${esc(tr(act.lesson.title))}</h2><p>${act.why}</p></div><div class="actions">${linkButton(nextPath(act),act.resume?T("Continue lesson","أكمل الدرس"):act.review?T("Start review","ابدأ المراجعة"):T("Start lesson","ابدأ الدرس"),{variant:"light big",icon:"play"})}<span class="hero-time">${icon("clock","s")}${act.review?nMinutes(3):nMinutes(act.lesson.minutes)}</span></div></div>`:`<div class="hero-next"><div><h2>${T("You have completed every lesson.","أكملت كل الدروس.")}</h2><p>${T("Keep your skills fresh in the practice lab.","حافظ على مهاراتك في معمل التطبيق.")}</p></div><div class="actions">${linkButton("/practice",T("Practice lab","معمل التطبيق"),{variant:"light big",icon:"flask-conical"})}</div></div>`}</div>
      <div class="hero-town">${myTown()}</div></section>
    ${namesMissing().length?nameForm("home-name",T("Your name in Arabic and English","اسمك بالعربية والإنجليزية"),T("The academy greets you and prints your certificates in both languages, each with the right spelling.","ترحب بك الأكاديمية وتطبع شهاداتك باللغتين، والاسم مكتوب صحيحًا في كل منهما.")):""}
    ${duties.length?section(T("Assigned to you","مكلف به"),rows(duties.slice(0,5).map(assignmentRow)),{actions:duties.length>5?textLink("/learning?tab=assigned",T("See all","عرض الكل")):""}):""}
    <div class="today-row">
      <section class="card week"><h2>${T("Your week","أسبوعك")}</h2><div class="week-body">${ring(Math.min(100,used/goal*100),T(`${nMinutes(used)} of ${nMinutes(goal)} this week`,`${nMinutes(used)} من ${gen(nMinutes(goal))} هذا الأسبوع`),{size:104,text:number(used),small:T("min","دقيقة")})}<p>${used?used>=goal?T("Weekly goal reached. Well done.","حققت هدف الأسبوع. أحسنت."):T(`${nMinutes(goal-used)} left to your weekly goal`,`باقي ${nMinutes(goal-used)} على هدف الأسبوع`):T("Your first lesson starts this week’s count.","أول درس يبدأ عدّاد هذا الأسبوع.")}</p></div><div class="today" aria-hidden="true">${days.map(d=>`<div class="day ${d.minutes?"on":""} ${d.key===today()?"now":""}"><span>${d.date.toLocaleDateString(state.language==="ar"?"ar-EG":"en-GB",{weekday:"narrow"})}</span><b>${d.minutes?icon("check","s"):number(d.date.getDate())}</b></div>`).join("")}</div></section>
      ${dailyCard()}
      <div class="today-side">${certificateCard(active)}${stagesView({},{compact:true})}</div>
    </div>
    ${planCard()}
    ${!dept||!stage?alert("",T("Get suggestions that fit your role","احصل على اقتراحات تناسب دورك"),T("Tell us your department and career stage. It takes ten seconds.","حدد قسمك ومرحلتك المهنية. يستغرق الأمر عشر ثوانٍ."),{actions:linkButton("/profile",T("Complete my profile","أكمل ملفي"),{small:true})}):""}
    ${due.length?section(T("Keep it in your memory","ثبّت ما تعلمته"),rows(due.map(r=>row({path:`/test/review/${r.lesson}.${r.days}`,title:esc(tr(lessonCard(r.lesson).title)),text:T("Three questions to remember it longer","ثلاثة أسئلة لتتذكره مدة أطول"),mark:icon("history","s"),end:nMinutes(3)})))):""}
    ${section(T("Chosen for you","مختار لك"),`<div class="shelf">${rest.map(i=>lessonTile(i.lesson.id,{note:reasonText(i.reasons,1)})).join("")}</div>`,{actions:textLink("/plan",T("My plan","خطتي"))})}
    ${section(T("Watch and learn","شاهد وتعلّم"),`<div class="shelf videos">${videoPicks(list,narrow()?4:8).map(videoCard).join("")}</div>`,{actions:textLink("/knowledge/videos",T("All videos","كل الفيديوهات"))})}
    ${active.length?section(T("Buildings under construction","مبانٍ تحت الإنشاء"),`<div class="cgrid">${active.slice(0,3).map(([a,s])=>courseCard(a,{note:T(`${nLessons(s.lessons-s.done)} to go`,`باقي ${nLessons(s.lessons-s.done)}`)})).join("")}</div>`,{actions:textLink("/academies",T("All courses","كل الكورسات"))}):""}
    ${spec?section(T("A specialization that fits you","تخصص مهني يناسبك"),specCard(spec,{big:true,badge:T("Specialization certificate","شهادة إتمام التخصص")}),{actions:textLink("/specializations",T("All specializations","كل التخصصات"))}):""}
    <div class="grid two">
    ${gaps.length?`<section class="card"><div class="card-head"><h2 style="font-size:var(--t-card)">${T("Skills to strengthen","مهارات لتقويتها")}</h2>${textLink("/skills",T("All","الكل"))}</div><ul class="stack">${gaps.map(g=>`<li class="stack s"><a class="row-title" href="#/skills/${g.skill}">${esc(tr(skill(g.skill).title))}</a>${levelBar(g.working,g.target,tr(skill(g.skill).title))}</li>`).join("")}</ul></section>`:`<section class="card"><h2 style="font-size:var(--t-card)">${T("Skills to strengthen","مهارات لتقويتها")}</h2><p class="small soft">${T("Rate your skills once to see where to focus. Only you can see your own ratings.","قيّم مهاراتك مرة لتعرف أين تركز. لا يرى تقييمك الذاتي سواك.")}</p><p style="margin-block-start:var(--s3)">${linkButton("/skills",T("Rate my skills","قيّم مهاراتي"),{small:true})}</p></section>`}
    ${news.length?`<section class="card"><div class="card-head"><h2 style="font-size:var(--t-card)">${T("New for you","جديد لك")}</h2>${textLink("/notifications",T("All","الكل"))}</div><ul class="stack s">${news.map(n=>`<li><a href="#${esc(n.path)}" class="row-title">${esc(n.title)}</a><span class="row-text">${esc(n.text||"")}</span></li>`).join("")}</ul></section>`:""}
    ${recent.length?`<section class="card"><h2 style="font-size:var(--t-card);margin-block-end:var(--s3)">${T("Recently opened","فتحته مؤخرًا")}</h2><ul class="stack s">${recent.map(r=>{const x=itemOf(r);return `<li class="recent"><span class="row-mark">${icon(x.icon,"s")}</span><span><a class="row-title" href="#${esc(x.path)}">${esc(x.title)}</a><span class="row-text">${x.label}</span></span></li>`;}).join("")}</ul></section>`:""}
    ${upcoming()}</div></div>`;
  },
  after(){fillDaily();}
};
// The individual plan and what waits in it, before anything optional. In Team mode the news of the reviewer stands here.
function planCard(){
  const idp=readIdp(),open=idp.rows.map((r,i)=>({...r,i})).filter(r=>r.status!=="done"),late=open.filter(r=>r.due&&r.due<today()),due=followUpsDue(),next=[...open].sort((a,b)=>a.priority-b.priority||a.due.localeCompare(b.due))[0];
  const w=teamFacts.highlights.work||{},news=[...(w.toReview?[row({path:"/team/evidence",title:T("Work waits for your review","أعمال تنتظر مراجعتك"),text:w.lateReviews?T(`${number(w.toReview)} waiting, ${number(w.lateReviews)} for more than seven days`,`ينتظر ${number(w.toReview)}، منها ${number(w.lateReviews)} لأكثر من سبعة أيام`):T(`${number(w.toReview)} waiting`,`ينتظر ${number(w.toReview)}`),mark:icon("clipboard-check","s"),end:icon("chevron-right","s")})]:[]),...(w.revise?[row({path:"/team/evidence?mine=1",title:T("Your evidence needs one more step","يحتاج دليلك إلى خطوة إضافية"),text:T("Read the comment and send it again.","اقرأ التعليق وأرسله مجددًا."),mark:icon("undo-2","s"),end:icon("chevron-right","s")})]:w.pending?[row({path:"/team/evidence?mine=1",title:T("Your evidence is being reviewed","دليلك قيد المراجعة"),text:T("Nothing to do for you now.","لا شيء مطلوب منك الآن."),mark:icon("hourglass","s"),end:icon("chevron-right","s")})]:[]),...(w.followups?[row({path:"/team/evidence?mine=1",title:T("Time to look back","حان وقت المراجعة اللاحقة"),text:T("Do you still use what was accepted?","هل ما زلت تستخدم ما قُبل؟"),mark:icon("history","s"),end:icon("chevron-right","s")})]:[])];
  if(!next&&!due.length&&!news.length)return "";
  return section(T("Your development plan","خطة تطويرك"),rows([...news,...(due.length?[row({path:`/lead/${due[0].level}/${due[0].unit}?at=follow`,title:T("Look back at something you applied","راجع شيئًا طبقته"),text:T(`Day ${number(due[0].day)}: is it still in use?`,`اليوم ${number(due[0].day)}: هل ما زال مستخدمًا؟`),mark:icon("history","s"),end:icon("chevron-right","s")})]:[]),...(next?[row({path:"/plan/idp",title:esc(tr(skill(next.skill)?.title)),text:next.task?esc(next.task):T("Choose a real task for this skill","اختر مهمة حقيقية لهذه المهارة"),mark:icon("target","s"),end:`<span>${next.due?dateText(next.due,{day:"numeric",month:"short"}):""}</span>`})]:[])]),{actions:textLink("/plan/idp",T("Individual plan","الخطة الفردية")),text:late.length?T(`${number(late.length)} dates have passed.`,`مواعيد مرت: ${number(late.length)}.`):""});
}
// The certificate that is closest, or the way to the first one.
function certificateCard(active){
  const [a,s]=active[0]||[];if(!a){const first=catalog.tracks.find(t=>t.lessons.length<=5)||catalog.tracks[0];return `<a class="card cert-card" href="#/tracks/${first.id}"><span class="cert-mini">${icon("award")}</span><div><h2>${T("Your first certificate","شهادتك الأولى")}</h2><p class="small soft">${T(`Five lessons away: ${esc(tr(first.title))}`,`على بُعد خمسة دروس: ${esc(tr(first.title))}`)}</p></div></a>`;}
  return `<a class="card cert-card hue" style="${hueStyle(a.id)}" href="#/academies/${a.id}">${buildingSvg(a.id,{progress:heightOf(a),trees:false})}<div><h2>${T("Your next certificate","شهادتك القادمة")}</h2><p class="small soft">${esc(tr(a.title))}</p><div class="progress-line">${bar(s.percent,tr(a.title))}<span>${number(s.percent)}%</span></div></div></a>`;
}
// Workshops and company articles, in Team mode only.
function upcoming(){
  const {workshops,articles}=teamFacts.highlights;if(!workshops.length&&!articles.length)return "";
  return `<section class="card stack">${workshops.length?`<div class="card-head" style="margin:0"><h2 style="font-size:var(--t-card)">${T("Coming up","قريبًا")}</h2>${textLink("/knowledge/workshops",T("All","الكل"))}</div><ul class="stack s">${workshops.slice(0,2).map(w=>`<li><a class="row-title" href="#/knowledge/workshops">${esc(w.title)}</a><span class="row-text tiny">${dateText(w.at,{weekday:"short",day:"numeric",month:"short"})} · ${timeText(w.at)}${w.registered?` · ${T("you are registered","أنت مسجل")}`:""}</span></li>`).join("")}</ul>`:""}
  ${articles.length?`<div class="card-head" style="margin:0"><h2 style="font-size:var(--t-card)">${T("New in the knowledge hub","جديد في مركز المعرفة")}</h2>${textLink("/knowledge",T("All","الكل"))}</div><ul class="stack s">${articles.slice(0,2).map(a=>`<li><a class="row-title" href="#/knowledge/article/${esc(a.id)}">${esc(a.title)}</a><span class="row-text tiny">${dateText(a.at)}</span></li>`).join("")}</ul>`:""}</section>`;
}
