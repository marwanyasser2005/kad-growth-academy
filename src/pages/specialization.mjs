import {esc} from "../core/dom.mjs";
import {academyLessons,catalog,specialization} from "../core/content.mjs";
import {T,isDone,nCourses,nLessons,nTime,number,tr} from "../core/store.mjs";
import {award} from "../core/awards.mjs";
import {bar,linkButton,section,tag,ticks} from "../ui/components.mjs";
import {heightOf,specCard,specState,specTown} from "../ui/cards.mjs";
import {hueStyle} from "../ui/hues.mjs";
import {icon} from "../ui/icons.mjs";
import {buildingSvg} from "../ui/iso.mjs";
import {countBox,specCounts} from "../ui/measure.mjs";
import {missing} from "./missing.mjs";
export const page={
  details:true,title:p=>tr(specialization(p.id)?.title)||T("Not found","غير موجود"),crumbs:p=>[[T("Specializations","التخصصات المهنية"),"/specializations"],[tr(specialization(p.id)?.title)||"—"]],
  view({id}){
    const s=specialization(id);if(!s)return missing();
    const x=specState(s),a=award(`spec.${id}`),open=x.courses.find(c=>c.done&&!c.ready)||x.courses.find(c=>!c.ready),next=open&&academyLessons(open.a).find(l=>!isDone(l.id));
    return `<div class="page hue" style="${hueStyle(s.hue)}"><header class="spec-hero"><div class="spec-hero-text"><span class="hero-kicker">${icon("medal")}${T("Professional specialization","تخصص مهني")}</span><h1 tabindex="-1">${esc(tr(s.title))}</h1><p>${esc(tr(s.summary))}</p>
      <div class="meta"><span>${icon("building-2")}${nCourses(x.courses.length)}</span><span>${icon("book-open")}${nLessons(x.lessons)}</span><span>${icon("clock")}${nTime(x.minutes)}</span></div>
      ${x.done?`<div class="progress-line">${bar(x.percent,tr(s.title))}<span>${number(x.percent)}%</span></div>`:""}
      <div class="actions">${a.ready?linkButton(`/certificate/spec.${id}`,T("Open my certificate","افتح شهادتي"),{variant:"light big",icon:"award"}):next?linkButton(`/play/${next.id}`,x.done?T("Continue","أكمل"):T("Start the first lesson","ابدأ أول درس"),{variant:"light big",icon:"play"}):open?linkButton(`/test/final/${open.a.id}`,T("Take the final test","ادخل الاختبار النهائي"),{variant:"light big",icon:"list-checks"}):""}${a.ready?"":linkButton(`/certificate/spec.${id}`,T("See the certificate","شاهد الشهادة"),{variant:"ghost big",icon:"award"})}</div></div><div class="spec-hero-art">${specTown(s,{links:true,u:22})}</div></header>
    ${section(T("After it you can","بعده تستطيع"),ticks(s.outcomes||[]))}
    ${section(T("The courses","الكورسات"),`<ol class="spec-path">${x.courses.map((c,i)=>`<li class="hue${c.ready?" is-done":""}" style="${hueStyle(c.a.id)}"><span class="spec-n">${c.ready?icon("check"):number(i+1)}</span><div class="spec-art">${buildingSvg(c.a.id,{progress:heightOf(c.a),trees:false})}</div><div class="spec-main"><h3><a class="cover-link" href="#/academies/${c.a.id}">${esc(tr(c.a.title))}</a></h3><p>${esc(tr(c.a.summary))}</p><span class="meta"><span>${icon("book-open")}${nLessons(c.lessons)}</span><span>${icon("clock")}${nTime(c.minutes)}</span></span></div><div class="spec-end">${c.ready?tag(T("Certificate ready","الشهادة جاهزة"),"ok","award"):c.done?`<div class="progress-line">${bar(c.percent,tr(c.a.title))}<span>${number(c.percent)}%</span></div>`:tag(T("Not started","لم يبدأ"),"line")}</div></li>`).join("")}</ol>`,{text:T("Take them in any order. This one works best.","ابدأ بأي ترتيب، وهذا الترتيب هو الأنسب.")})}
    ${countBox(specCounts(x.courses.map(c=>c.a)),T("The certificate needs the required lessons and the final test of every course. The last percent waits for the tests.","تحتاج الشهادة إلى الدروس المطلوبة والاختبار النهائي لكل كورس. وآخر واحد في المئة ينتظر الاختبارات."))}
    ${section(T("Other specializations","تخصصات أخرى"),`<div class="sgrid">${catalog.specializations.filter(o=>o.id!==id).sort((p,q)=>shared(q,s)-shared(p,s)).slice(0,2).map(o=>specCard(o)).join("")}</div>`)}</div>`;
  }
};
const shared=(a,b)=>a.courses.filter(c=>b.courses.includes(c)).length;
