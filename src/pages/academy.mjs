import {esc} from "../core/dom.mjs";
import {academy,academyLessons,catalog} from "../core/content.mjs";
import {T,academyRecordReady,academyState,dateText,isDone,nHours,nLessons,nQuestions,number,outOf,passMark,requiredModules,testOf,testPassed,tr,gen} from "../core/store.mjs";
import {icon} from "../ui/icons.mjs";
import {bar,levelName,linkButton,row,rows,section,tag,ticks} from "../ui/components.mjs";
import {heightOf,specCard,videoCard} from "../ui/cards.mjs";
import {hueStyle} from "../ui/hues.mjs";
import {buildingSvg} from "../ui/iso.mjs";
import {lessonRow} from "../ui/learning.mjs";
import {allVideos} from "../ui/videos.mjs";
import {countBox,courseCounts} from "../ui/measure.mjs";
import {missing} from "./missing.mjs";

const testRow=(kind,ref,title,text)=>{const t=testOf(kind,ref),done=kind==="base"?t.attempts.length>0:testPassed(kind,ref);return row({path:`/test/${kind}/${ref}`,title,text,mark:icon("list-checks","s"),done:done&&kind!=="base",end:t.attempts.length?(kind==="base"?tag(`${number(t.attempts.at(-1).percent)}%`,"info"):tag(`${number(t.best)}%`,done?"ok":"warn")):icon("chevron-right","s")});};
export const page={
  details:true,title:p=>tr(academy(p.id)?.title)||T("Not found","غير موجود"),crumbs:p=>[[T("Courses","الكورسات"),"/academies"],[tr(academy(p.id)?.title)||"—"]],
  view({id}){
    const a=academy(id);if(!a)return missing();
    const s=academyState(a),levels=[...new Set(academyLessons(a).map(l=>l.level))].sort(),required=requiredModules(a).flatMap(m=>m.lessons),next=academyLessons(a).find(l=>!isDone(l.id)&&required.includes(l.id))||academyLessons(a).find(l=>!isDone(l.id)),base=testOf("base",id),final=testOf("final",id),ready=academyRecordReady(a),testNext=!ready&&required.every(isDone);
    const specs=catalog.specializations.filter(x=>x.courses.includes(id)),videos=allVideos().filter(v=>v.course===id).slice(0,8);
    return `<div class="page hue" style="${hueStyle(id)}"><header class="course-hero"><div class="course-hero-text"><span class="hero-kicker">${icon(a.icon)}${T("Course","كورس")} <bdi>${esc(a.code)}</bdi></span><h1 tabindex="-1">${esc(tr(a.title))}</h1><p>${esc(tr(a.summary))}</p>
      <div class="meta"><span>${icon("book-open")}${nLessons(s.lessons)}</span><span>${icon("clock")}${`${T("about","نحو")} ${gen(nHours(Math.max(1,Math.round(s.minutes/60))))}`}</span><span>${icon("gauge")}${levelName(levels[0])}${levels.length>1?` – ${levelName(levels.at(-1))}`:""}</span></div>
      ${s.done?`<div class="progress-line">${bar(s.percent,tr(a.title))}<span>${outOf(s.done,s.lessons)}</span></div>`:""}
      <div class="actions">${ready?linkButton(`/certificate/${id}`,T("Open my certificate","افتح شهادتي"),{variant:"light big",icon:"award"}):testNext?linkButton(`/test/final/${id}`,T("Take the final test","ادخل الاختبار النهائي"),{variant:"light big",icon:"list-checks"}):next?linkButton(`/play/${next.id}`,s.done?T("Continue","أكمل"):T("Start the first lesson","ابدأ أول درس"),{variant:"light big",icon:"play"}):""}${base.attempts.length||s.done?ready?"":linkButton(`/certificate/${id}`,T("See the certificate","شاهد الشهادة"),{variant:"ghost big",icon:"award"}):linkButton(`/test/base/${id}`,T("Check what I already know","اختبر ما أعرفه"),{variant:"ghost big"})}</div></div>
      <div class="course-hero-art">${buildingSvg(id,{mode:"model",progress:heightOf(a),label:T(`Your building: ${s.percent}% done`,`مبناك: اكتمل ${s.percent}%`)})}</div></header>
    <div class="split">${section(T("After this course you can","بعد هذا الكورس تستطيع"),ticks(a.outcomes||a.outcome||[]))}<aside class="card stack s"><h2 style="font-size:var(--t-card)">${T("Made for","لمن هذا الكورس")}</h2><p class="soft">${esc(tr(a.audience))}</p>${specs.length?`<h3 class="small">${T("Counts towards","يدخل ضمن تخصص")}</h3><div class="chips">${specs.map(x=>`<a class="tag a" href="#/specializations/${x.id}">${icon("medal")}${esc(tr(x.title))}</a>`).join("")}</div>`:""}</aside></div>
    ${base.attempts.length?section(T("Your starting point","نقطة بدايتك"),rows([testRow("base",id,T("Starting check","اختبار البداية"),`${dateText(base.attempts[0].at)}${final.attempts.length?` · ${T("After the course","بعد الكورس")}: ${number(final.best)}%`:""}`)])):""}
    ${a.modules.map((m,i)=>{const done=m.lessons.filter(isDone).length,questions=m.lessons.reduce((sum,x)=>sum+(catalog.lessons.find(l=>l.id===x)?.checks||0),0);return `<section class="module" id="m-${m.id}"><header><h2><span>${number(i+1)}</span>${esc(tr(m.title))}</h2><div class="meta"><span class="num">${T(`${number(done)} of ${nLessons(m.lessons.length)}`,`${number(done)} من ${gen(nLessons(m.lessons.length))}`)}</span>${m.id==="advanced"?tag(T("Optional","اختياري"),"line"):""}</div></header>${rows([...m.lessons.map(x=>lessonRow(x)),testRow("module",`${id}.${m.id}`,T("Module test","اختبار الوحدة"),T(`${nQuestions(Math.min(10,questions))} from all lessons of this module. Pass mark ${number(passMark())}%.`,`${nQuestions(Math.min(10,questions))} من كل دروس الوحدة. درجة النجاح ${number(passMark())}%.`))])}</section>`;}).join("")}
    ${section(T("Finish the course","إنهاء الكورس"),rows([testRow("final",id,T("Final test","الاختبار النهائي"),T(`Twelve questions from the whole course. Pass mark ${number(passMark())}%.`,`اثنا عشر سؤالًا من الكورس كله. درجة النجاح ${number(passMark())}%.`)),row({path:`/certificate/${id}`,title:T("Certificate","الشهادة"),text:ready?T("You have met every condition.","استوفيت كل الشروط."):T(`Complete the lessons of all required modules (${number(requiredModules(a).length)}) and pass the final test.`,`أكمل دروس كل الوحدات المطلوبة (${number(requiredModules(a).length)}) واجتز الاختبار النهائي.`),mark:icon("award","s"),done:ready,end:ready?icon("chevron-right","s"):icon("lock","s")})]))}
    ${countBox(courseCounts(a),T("The course certificate needs the required lessons and the final test. Module tests are practice.","تحتاج شهادة الكورس إلى الدروس المطلوبة والاختبار النهائي. واختبارات الوحدات للتدريب."))}
    ${videos.length?section(T("Videos on this topic","فيديوهات في هذا الموضوع"),`<div class="shelf videos">${videos.map(videoCard).join("")}</div>`):""}
    ${specs.length?section(T("Part of a specialization","جزء من تخصص مهني"),`<div class="sgrid">${specs.slice(0,2).map(x=>specCard(x)).join("")}</div>`):""}</div>`;
  }
};
