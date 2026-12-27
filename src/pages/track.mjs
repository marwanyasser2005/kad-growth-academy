import {esc} from "../core/dom.mjs";
import {track} from "../core/content.mjs";
import {T,isDone,nLessons,number,shareDone,tr} from "../core/store.mjs";
import {bar,linkButton,rows} from "../ui/components.mjs";
import {lessonRow} from "../ui/learning.mjs";
import {missing} from "./missing.mjs";
export const page={
  title:p=>tr(track(p.id)?.title)||T("Not found","غير موجود"),crumbs:p=>[[T("Academies","الأكاديميات"),"/academies"],[tr(track(p.id)?.title)||"—"]],
  view({id}){
    const t=track(id);if(!t)return missing();const next=t.lessons.find(x=>!isDone(x)),value=shareDone(t.lessons);
    return `<div class="page"><header class="block"><div class="block-main"><span class="block-code">${esc(t.code)}</span><h1 tabindex="-1">${esc(tr(t.title))}</h1><p>${esc(tr(t.summary))}</p>${next?`<div class="actions">${linkButton(`/lesson/${next}`,value?T("Continue","أكمل"):T("Start","ابدأ"),{variant:"primary",after:"arrow-right"})}</div>`:""}</div><dl class="block-cells"><div><dt>${T("Content","المحتوى")}</dt><dd>${nLessons(t.lessons.length)}</dd></div><div><dt>${T("Your progress","تقدمك")}</dt><dd>${number(value)}%</dd></div><div><dt>${T("Note","ملاحظة")}</dt><dd>${T("Each lesson also belongs to an academy","كل درس ينتمي أيضًا إلى أكاديمية")}</dd></div></dl></header>${bar(value,tr(t.title))}${rows(t.lessons.map((x,i)=>lessonRow(x,{number:i+1,showAcademy:true})))}</div>`;
  }
};
