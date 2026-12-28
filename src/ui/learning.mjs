// Pieces that show learning items in the same way on every page.
import {esc} from "../core/dom.mjs";
import {catalog,details,lessonCard,moduleOf,simulationCard,skill,studyCard} from "../core/content.mjs";
import {T,dateText,isDone,isMarked,isStarted,nMinutes,number,state,tr} from "../core/store.mjs";
import {INTERESTS} from "../core/skills.mjs";
import {hueStyle} from "./hues.mjs";
import {icon} from "./icons.mjs";
import {iconButton,levelName,row,tag} from "./components.mjs";

export const lessonCode=lesson=>{const m=moduleOf(lesson);return m?`${m.academy.code} ${m.number}.${m.lessons.indexOf(lesson.id)+1}`:"";};
export const lessonTitle=id=>esc(tr(lessonCard(id)?.title||id));
export const markButton=(type,id,small=true)=>{const on=isMarked(type,id);return iconButton("bookmark",on?T("Remove from saved","إزالة من المحفوظات"):T("Save for later","حفظ لوقت لاحق"),{action:"mark",attrs:`data-type="${type}" data-id="${esc(id)}"`,pressed:on,small,mark:true});};
export function lessonRow(id,{number:n="",reason="",end="",showAcademy=false}={}){
  const lesson=lessonCard(id);if(!lesson)return "";const done=isDone(id),m=moduleOf(lesson);
  const bits=[showAcademy&&m?esc(tr(m.academy.title)):"",levelName(lesson.level),nMinutes(lesson.minutes)].filter(Boolean).join(" · ");
  return row({path:`/lesson/${id}`,title:esc(tr(lesson.title)),text:reason?`${reason}<br><span class="muted tiny">${bits}</span>`:`<span class="tiny muted">${bits}</span>`,mark:n!==""?number(n):icon(lesson.icon||"book-open","s"),done,hue:showAcademy||reason?hueStyle(lesson.academy):"",
    end:end||(done?tag(T("Completed","مكتمل"),"ok"):isStarted(id)?tag(T("In progress","قيد التقدم"),"a"):icon("chevron-right","s"))});
}
// Anything that can be saved or that was opened: {type, id, title for articles}. Returns null for something that is gone.
export function itemOf({type,id,title}){
  const find=list=>list?.find(x=>x.id===id),kinds={lesson:[lessonCard(id),`/lesson/${id}`,"book-open",T("Lesson","درس")],video:[find(details?.videos.lessons),`/knowledge/video/${id}`,"video",T("Video lesson","درس فيديو")],prompt:[find(details?.prompts),`/ai/prompts/${id}`,"brain-circuit",T("Prompt","أمر")],
    template:[find(details?.templates),`/resources/${id}`,"clipboard-list",T("Template","نموذج")],guide:[find(details?.articles),`/knowledge/guide/${id}`,"file-text",T("Guide","دليل")],study:[studyCard(id),`/cases/${id}`,"folder-open",T("Case study","حالة هندسية")],sim:[simulationCard(id),`/practice/sim/${id}`,"flask-conical",T("Simulation","محاكاة")],article:[title?{title:{en:title,ar:title}}:null,`/knowledge/article/${id}`,"file-text",T("Article","مقال")]};
  const [item,path,name,label]=kinds[type]||[];return item?{title:tr(item.title),path,icon:name,label}:null;
}
export function itemRow(entry,{mark=false}={}){const x=itemOf(entry);return x?row({path:x.path,title:esc(x.title),text:`<span class="tiny muted">${x.label}</span>`,mark:icon(x.icon,"s"),end:mark?`<span class="above">${markButton(entry.type,entry.id)}</span>`:icon("chevron-right","s")}):"";}
// The last things that were opened. The open page itself is left out.
export const recentItems=(limit=6)=>state.recent.filter(r=>itemOf(r)&&itemOf(r).path!==location.hash.slice(1).split("?")[0]).slice(0,limit);
// Turns reason codes from the recommendation rules into a sentence.
export function reasonText(reasons,limit=2){
  const priority=["overdue","assigned","onboarding","missed","gap","goal","interest","pinned","started","department","stage","next","sector"];
  const text=r=>{
    switch(r.code){
      case "assigned":return r.due?T(`Assigned to you${r.by?` by ${r.by}`:""}, due ${dateText(r.due)}`,`مكلف به${r.by?` من ${r.by}`:""}، الموعد ${dateText(r.due)}`):T(`Assigned to you${r.by?` by ${r.by}`:""}`,`مكلف به${r.by?` من ${r.by}`:""}`);
      case "overdue":return T("The due date has passed","مر الموعد المحدد");
      case "onboarding":return T("Next step in your onboarding","الخطوة التالية في رحلة تأهيلك");
      case "missed":return T("You missed a question on this topic in a test","أخطأت في سؤال عن هذا الموضوع في اختبار");
      case "gap":return T(`Closes a gap: ${tr(skill(r.skill)?.title)}`,`يسد فجوة: ${tr(skill(r.skill)?.title)}`);
      case "goal":return T(`Supports your goal: ${tr(skill(r.skill)?.title)}`,`يخدم هدفك: ${tr(skill(r.skill)?.title)}`);
      case "pinned":return T("You added it to your plan","أضفته إلى خطتك");
      case "started":return T("You have already started it","بدأته بالفعل");
      case "department":return T("Part of your department path","جزء من مسار قسمك");
      case "stage":return T("Suggested for your career stage","مقترح لمرحلتك المهنية");
      case "interest":return T(`You want to do more of this: ${tr(INTERESTS.find(i=>i.id===r.interest)?.title)}`,`يناسب اهتمامك: ${tr(INTERESTS.find(i=>i.id===r.interest)?.title)}`);
      case "sector":return T("Useful for a sector you follow","مفيد لقطاع تتابعه");
      case "next":return r.for?T(`Prepares you for: ${tr(lessonCard(r.for)?.title)}`,`يجهزك لدرس: ${tr(lessonCard(r.for)?.title)}`):T("A good first step","خطوة أولى جيدة");
      default:return "";
    }
  };
  return [...reasons].sort((a,b)=>priority.indexOf(a.code)-priority.indexOf(b.code)).slice(0,limit).map(r=>esc(text(r))).filter(Boolean).join(" · ");
}
export const kindTag=kind=>({mandatory:tag(T("Required","إلزامي"),"brand"),recommended:tag(T("Recommended","موصى به"),"info"),optional:tag(T("Optional","اختياري"),"line")}[kind]||"");
export const skillName=id=>esc(tr(skill(id)?.title||id));
export const totalLessons=()=>catalog.lessons.length;
