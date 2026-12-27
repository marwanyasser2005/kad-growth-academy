import {esc} from "../core/dom.mjs";
import {academy,academyLessons,catalog} from "../core/content.mjs";
import {T,academyRecordReady,academyState,dateText,isDone,nHours,nLessons,nQuestions,number,passMark,requiredModules,testOf,testPassed,tr} from "../core/store.mjs";
import {icon} from "../ui/icons.mjs";
import {levelName,linkButton,meta,row,rows,section,tag,ticks} from "../ui/components.mjs";
import {lessonRow} from "../ui/learning.mjs";
import {missing} from "./missing.mjs";

const testRow=(kind,ref,title,text)=>{const t=testOf(kind,ref),done=kind==="base"?t.attempts.length>0:testPassed(kind,ref);return row({path:`/test/${kind}/${ref}`,title,text,mark:icon("list-checks","s"),done:done&&kind!=="base",end:t.attempts.length?(kind==="base"?tag(`${number(t.attempts.at(-1).percent)}%`,"info"):tag(`${number(t.best)}%`,done?"ok":"warn")):icon("chevron-right","s")});};
export const page={
  details:true,title:p=>tr(academy(p.id)?.title)||T("Not found","غير موجود"),crumbs:p=>[[T("Academies","الأكاديميات"),"/academies"],[tr(academy(p.id)?.title)||"—"]],
  view({id}){
    const a=academy(id);if(!a)return missing();
    const s=academyState(a),levels=[...new Set(academyLessons(a).map(l=>l.level))].sort(),next=academyLessons(a).find(l=>!isDone(l.id)),base=testOf("base",id),final=testOf("final",id),ready=academyRecordReady(a);
    return `<div class="page"><header class="block"><div class="block-main"><span class="block-code">${esc(a.code)}</span><h1 tabindex="-1">${esc(tr(a.title))}</h1><p>${esc(tr(a.summary))}</p>${next?`<div class="actions" style="margin-block-start:var(--s2)">${linkButton(`/lesson/${next.id}`,s.done?T("Continue","أكمل"):T("Start the first lesson","ابدأ أول درس"),{variant:"primary",after:"arrow-right"})}${base.attempts.length||s.done?"":linkButton(`/test/base/${id}`,T("Check what I already know","اختبر ما أعرفه"),{variant:"quiet"})}</div>`:""}</div>
    <dl class="block-cells"><div><dt>${T("For","لمن")}</dt><dd>${esc(tr(a.audience))}</dd></div><div><dt>${T("Content","المحتوى")}</dt><dd>${nLessons(s.lessons)}</dd></div><div><dt>${T("Level","المستوى")}</dt><dd>${levelName(levels[0])}${levels.length>1?` – ${levelName(levels.at(-1))}`:""}</dd></div><div><dt>${T("Time","الوقت")}</dt><dd>${`${T("about","نحو")} ${nHours(Math.max(1,Math.round(s.minutes/60)))}`}</dd></div><div><dt>${T("Your progress","تقدمك")}</dt><dd>${number(s.done)} / ${number(s.lessons)}</dd></div></dl></header>
    ${section(T("After this academy you can","بعد هذه الأكاديمية تستطيع"),ticks(a.outcomes||a.outcome||[]))}
    ${base.attempts.length?section(T("Your starting point","نقطة بدايتك"),rows([testRow("base",id,T("Starting check","اختبار البداية"),`${dateText(base.attempts[0].at)}${final.attempts.length?` · ${T("After the academy","بعد الأكاديمية")}: ${number(final.best)}%`:""}`)])):""}
    ${a.modules.map((m,i)=>{const done=m.lessons.filter(isDone).length,questions=m.lessons.reduce((sum,x)=>sum+(catalog.lessons.find(l=>l.id===x)?.checks||0),0);return `<section class="module" id="m-${m.id}"><header><h2><span>${number(i+1)}</span>${esc(tr(m.title))}</h2><div class="meta"><span class="num">${number(done)} / ${nLessons(m.lessons.length)}</span>${m.id==="advanced"?tag(T("Optional","اختياري"),"line"):""}</div></header>${rows([...m.lessons.map((x,n)=>lessonRow(x,{number:n+1})),testRow("module",`${id}.${m.id}`,T("Module test","اختبار الوحدة"),T(`${nQuestions(Math.min(10,questions))} from all lessons of this module. Pass mark ${number(passMark())}%.`,`${nQuestions(Math.min(10,questions))} من كل دروس الوحدة. درجة النجاح ${number(passMark())}%.`))])}</section>`;}).join("")}
    ${section(T("Finish the academy","إنهاء الأكاديمية"),rows([testRow("final",id,T("Final test","الاختبار النهائي"),T(`Twelve questions from the whole academy. Pass mark ${number(passMark())}%.`,`اثنا عشر سؤالًا من الأكاديمية كلها. درجة النجاح ${number(passMark())}%.`)),row({path:ready?`/certificate/${id}`:"",title:T("Completion record","سجل الإتمام"),text:ready?T("You have met every condition.","استوفيت كل الشروط."):T(`Complete the lessons of all required modules (${number(requiredModules(a).length)}) and pass the final test.`,`أكمل دروس كل الوحدات المطلوبة (${number(requiredModules(a).length)}) واجتز الاختبار النهائي.`),mark:icon("award","s"),done:ready,end:ready?icon("chevron-right","s"):icon("lock","s")})]))}</div>`;
  }
};
