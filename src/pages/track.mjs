import {esc} from "../core/dom.mjs";
import {lessonCard,track} from "../core/content.mjs";
import {T,isDone,nLessons,nTime,number,outOf,shareDone,tr} from "../core/store.mjs";
import {bar,linkButton,row,rows,section} from "../ui/components.mjs";
import {hueStyle} from "../ui/hues.mjs";
import {icon} from "../ui/icons.mjs";
import {stairsSvg} from "../ui/iso.mjs";
import {countBox,trackCounts} from "../ui/measure.mjs";
import {lessonRow} from "../ui/learning.mjs";
import {missing} from "./missing.mjs";
export const page={
  title:p=>tr(track(p.id)?.title)||T("Not found","غير موجود"),crumbs:p=>[[T("Courses","الكورسات"),"/academies"],[tr(track(p.id)?.title)||"—"]],
  view({id}){
    const t=track(id);if(!t)return missing();const next=t.lessons.find(x=>!isDone(x)),value=shareDone(t.lessons),done=t.lessons.filter(isDone).length,ready=done===t.lessons.length,name=t.hue||id;
    return `<div class="page hue" style="${hueStyle(name)}"><header class="course-hero"><div class="course-hero-text"><span class="hero-kicker">${icon(t.icon)}${T("Track","مسار")}</span><h1 tabindex="-1">${esc(tr(t.title))}</h1><p>${esc(tr(t.summary))}</p>
      <div class="meta"><span>${icon("book-open")}${nLessons(t.lessons.length)}</span><span>${icon("clock")}${nTime(t.lessons.reduce((n,x)=>n+(lessonCard(x)?.minutes||0),0))}</span></div>
      ${done?`<div class="progress-line">${bar(value,tr(t.title))}<span>${outOf(done,t.lessons.length)}</span></div>`:""}
      <div class="actions">${ready?linkButton(`/certificate/track.${id}`,T("Open my certificate","افتح شهادتي"),{variant:"light big",icon:"award"}):linkButton(`/play/${next}`,done?T("Continue","أكمل"):T("Start","ابدأ"),{variant:"light big",icon:"play"})}${ready?"":linkButton(`/certificate/track.${id}`,T("See the certificate","شاهد الشهادة"),{variant:"ghost big",icon:"award"})}</div></div>
      <div class="course-hero-art">${stairsSvg(t.lessons.length,name,{mode:"model",done,label:T(`${done} of ${t.lessons.length} steps`,`${done} من ${t.lessons.length} درجات`)})}</div></header>
    ${section(T("Every lesson is one step","كل درس درجة"),rows([...t.lessons.map((x,i)=>lessonRow(x,{number:i+1,showAcademy:true})),row({path:`/certificate/track.${id}`,title:T("Track certificate","شهادة المسار"),text:ready?T("You have met every condition.","استوفيت كل الشروط."):T("Complete every lesson of this track.","أكمل كل دروس هذا المسار."),mark:icon("award","s"),done:ready,end:icon(ready?"chevron-right":"lock","s")})]),{text:T("Each lesson also counts in its course.","كل درس يُحسب أيضًا في الكورس الخاص به.")})}
    ${countBox(trackCounts(t),T("The track certificate needs every lesson.","تحتاج شهادة المسار إلى كل الدروس."))}</div>`;
  }
};
