// Pieces that show learning items in the same way on every page.
import {esc} from "../core/dom.mjs";
import {catalog,lessonCard,moduleOf,skill} from "../core/content.mjs";
import {T,dateText,isDone,isMarked,isStarted,nMinutes,number,tr} from "../core/store.mjs";
import {icon} from "./icons.mjs";
import {iconButton,levelName,row,tag} from "./components.mjs";

export const lessonCode=lesson=>{const m=moduleOf(lesson);return m?`${m.academy.code} ${m.number}.${m.lessons.indexOf(lesson.id)+1}`:"";};
export const lessonTitle=id=>esc(tr(lessonCard(id)?.title||id));
export const markButton=(type,id,small=true)=>{const on=isMarked(type,id);return iconButton("bookmark",on?T("Remove from saved","إزالة من المحفوظات"):T("Save for later","حفظ لوقت لاحق"),{action:"mark",attrs:`data-type="${type}" data-id="${esc(id)}"`,pressed:on,small,mark:true});};
export function lessonRow(id,{number:n="",reason="",end="",showAcademy=false}={}){
  const lesson=lessonCard(id);if(!lesson)return "";const done=isDone(id),m=moduleOf(lesson);
  const bits=[showAcademy&&m?esc(tr(m.academy.title)):"",levelName(lesson.level),nMinutes(lesson.minutes)].filter(Boolean).join(" · ");
  return row({path:`/lesson/${id}`,title:esc(tr(lesson.title)),text:reason?`${reason}<br><span class="muted tiny">${bits}</span>`:`<span class="tiny muted">${bits}</span>`,mark:n!==""?number(n):icon("book-open","s"),done,
    end:end||(done?tag(T("Completed","مكتمل"),"ok"):isStarted(id)?tag(T("In progress","قيد التقدم"),"info"):icon("chevron-right","s"))});
}
// Turns reason codes from the recommendation rules into a sentence.
export function reasonText(reasons,limit=2){
  const priority=["overdue","assigned","onboarding","missed","gap","goal","pinned","started","department","stage","next","sector"];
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
