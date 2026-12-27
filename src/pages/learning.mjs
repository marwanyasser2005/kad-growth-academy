import {esc,today} from "../core/dom.mjs";
import {academyLessons,catalog,details,lessonCard,simulationCard} from "../core/content.mjs";
import {T,academyState,dateText,isDone,isStarted,nLessons,number,recommendations,reviewsDue,route,state,teamFacts,tr} from "../core/store.mjs";
import {icon} from "../ui/icons.mjs";
import {bar,empty,linkButton,pageHead,row,rows,section,tabs,tag} from "../ui/components.mjs";
import {kindTag,lessonRow,markButton,reasonText} from "../ui/learning.mjs";

const TABS=()=>[["/learning",T("Now","الآن")],["/learning?tab=assigned",T("Assigned","المكلف به"),teamFacts.assignments.filter(a=>a.status==="assigned").length],["/learning?tab=saved",T("Saved","المحفوظات"),state.marks.length],["/learning?tab=done",T("Completed","المكتمل"),catalog.lessons.filter(l=>isDone(l.id)).length]];
export function savedRow(mark){
  const {type,id}=mark,del=markButton(type,id),find=(list)=>list?.find(x=>x.id===id);
  const kinds={lesson:[lessonCard(id),`/lesson/${id}`,"book-open",T("Lesson","درس")],video:[find(details?.videos.lessons),`/knowledge/video/${id}`,"video",T("Video lesson","درس فيديو")],prompt:[find(details?.prompts),`/ai/prompts/${id}`,"brain-circuit",T("Prompt","أمر")],template:[find(details?.templates),`/resources/${id}`,"clipboard-list",T("Template","نموذج")],
    guide:[find(details?.articles),`/knowledge/guide/${id}`,"file-text",T("Guide","دليل")],sim:[simulationCard(id),`/practice/sim/${id}`,"flask-conical",T("Simulation","محاكاة")],article:[mark.title?{title:mark.title}:null,`/knowledge/article/${id}`,"file-text",T("Article","مقال")]};
  const [item,path,name,label]=kinds[type]||[];if(!item)return "";
  return row({path,title:esc(tr(item.title)),text:`<span class="tiny muted">${label}</span>`,mark:icon(name,"s"),end:`<span class="above">${del}</span>`});
}
export const page={
  details:true,title:()=>T("My learning","تعلمي"),
  view(params,data,query){
    const tab=query.get("tab")||"",current=`/learning${tab?`?tab=${tab}`:""}`;let body="";
    if(tab==="assigned"){
      const list=[...teamFacts.assignments].sort((a,b)=>(a.status==="completed")-(b.status==="completed")||(a.due||"9").localeCompare(b.due||"9"));
      body=list.length?rows(list.map(a=>lessonRow(a.lesson,{reason:`${a.due?`${T("Due","الموعد")} ${dateText(a.due)}`:T("No due date","دون موعد")}${a.by?` · ${T("from","من")} ${esc(a.by)}`:""}`,end:a.status==="completed"?tag(T("Completed","مكتمل"),"ok"):a.due&&a.due<today()?tag(T("Late","متأخر"),"danger"):kindTag("mandatory")}))):empty("clipboard-check",T("Nothing is assigned to you","لا يوجد ما هو مكلف به"),teamFacts.active?T("When your manager assigns a lesson, it appears here with its due date.","عندما يكلفك مديرك بدرس يظهر هنا مع موعده."):T("Assignments come from your manager in Team mode. In Personal mode you choose your own lessons.","تأتي التكليفات من مديرك في وضع الفريق. وفي الوضع الشخصي تختار دروسك بنفسك."),linkButton("/plan",T("Open my plan","افتح خطتي")));
    }else if(tab==="saved")body=state.marks.length?rows(state.marks.map(savedRow).filter(Boolean)):empty("bookmark",T("No saved items yet","لا توجد عناصر محفوظة بعد"),T("Use the bookmark on lessons, prompts, templates and guides to keep them here.","استخدم علامة الحفظ في الدروس والأوامر والنماذج والأدلة لتجدها هنا."),linkButton("/academies",T("Browse academies","تصفح الأكاديميات")));
    else if(tab==="done"){
      const done=catalog.lessons.filter(l=>isDone(l.id));
      body=done.length?rows(done.sort((a,b)=>String(state.unitProgress[b.id].completedAt||"").localeCompare(String(state.unitProgress[a.id].completedAt||""))).map(l=>lessonRow(l.id,{showAcademy:true,end:`<span class="num">${number(state.unitProgress[l.id].bestScore)}%</span>`}))):empty("circle-check",T("Your completed lessons will be listed here","ستظهر دروسك المكتملة هنا"),T("A lesson is complete after the reading, a check of 80% or more and a real application.","يكتمل الدرس بعد القراءة واختبار 80% أو أكثر وتطبيق حقيقي."),linkButton("/",T("Go to my next lesson","انتقل إلى درسي التالي")));
    }else{
      const open=catalog.lessons.filter(l=>isStarted(l.id)&&!isDone(l.id)).sort((a,b)=>seen(b.id)-seen(a.id)),due=reviewsDue(),rec=recommendations().filter(i=>!open.some(l=>l.id===i.lesson.id)).slice(0,6);
      body=`${open.length?section(T("Continue","أكمل"),rows(open.slice(0,8).map(l=>{const p=state.unitProgress[l.id]||{};return lessonRow(l.id,{showAcademy:true,reason:[p.readConfirmed?"":T("Reading","القراءة"),(p.bestScore||0)>=80?"":T("Check","الاختبار"),(p.application||"").trim().length>=80?"":T("Application","التطبيق")].filter(Boolean).length?`${T("Still open","المتبقي")}: ${[p.readConfirmed?"":T("reading","القراءة"),(p.bestScore||0)>=80?"":T("check","الاختبار"),(p.application||"").trim().length>=80?"":T("application","التطبيق")].filter(Boolean).join(T(", ","، "))}`:""});}))):""}
      ${due.length?section(T("Review checks that are due","اختبارات مراجعة مستحقة"),rows(due.slice(0,6).map(r=>row({path:`/test/review/${r.lesson}.${r.days}`,title:esc(tr(lessonCard(r.lesson).title)),text:T(`${number(r.days)}-day check, three questions`,`مراجعة بعد ${number(r.days)} يومًا، ثلاثة أسئلة`),mark:icon("history","s"),end:icon("chevron-right","s")}))),{text:T("Remembering after a gap makes knowledge last.","التذكر بعد فترة يثبت المعرفة.")}):""}
      ${section(open.length?T("Suggested next","المقترح بعد ذلك"):T("Suggested for you","مقترح لك"),rows(rec.map(i=>lessonRow(i.lesson.id,{showAcademy:true,reason:reasonText(i.reasons)}))),{actions:linkButton("/academies",T("Browse all lessons","تصفح كل الدروس"),{small:true})})}
      ${section(T("All academies","كل الأكاديميات"),rows(catalog.academies.map(a=>{const s=academyState(a);return row({path:`/academies/${a.id}`,title:esc(tr(a.title)),text:s.done?bar(s.percent,tr(a.title)):`<span class="tiny muted">${nLessons(s.lessons)}</span>`,mark:esc(a.code),end:s.done?`<span class="num">${number(s.percent)}%</span>`:icon("chevron-right","s")});})))}`;
    }
    return `<div class="page">${pageHead(T("My learning","تعلمي"),T("Everything you started, saved, finished or still have to do.","كل ما بدأته أو حفظته أو أنهيته أو ما زال عليك."))}<div>${tabs(TABS(),current,T("My learning","تعلمي"))}<div class="stack l">${body}</div></div></div>`;
  }
};
const seen=id=>Date.parse(state.recent.find(r=>r.type==="lesson"&&r.id===id)?.at||0)||0;
