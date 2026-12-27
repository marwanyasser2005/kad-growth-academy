import {esc} from "../core/dom.mjs";
import {catalog,department,loadFile} from "../core/content.mjs";
import {T,dateText,number,tr} from "../core/store.mjs";
import {can,team} from "../core/team.mjs";
import {alert,external,linkButton,pageHead,section,ticks} from "../ui/components.mjs";
export const page={
  details:true,title:()=>T("The company","الشركة"),
  load:()=>loadFile("company.json"),
  view(p,c){
    const own=team.company?.profile||{},about=tr(own.about)||tr(c.about),confirmed=Boolean(tr(own.about)),policies=team.company?.policies||[];
    return `<div class="page">${pageHead(esc(tr(own.name)||tr(c.name)),esc(about),{actions:can("company")?linkButton("/admin/company",T("Edit","تعديل"),{small:true,icon:"pencil"}):""})}
    ${confirmed?"":alert("",T("Public information only","معلومات عامة فقط"),T(`Taken from kadesigns-eg.com on ${dateText(c.checked)}. HR can replace it in Administration without any code.`,`مأخوذة من kadesigns-eg.com بتاريخ ${dateText(c.checked)}. وتستطيع الموارد البشرية استبدالها من الإدارة دون كتابة كود.`))}
    <div class="split"><div class="stack l">${section(T("Vision","الرؤية"),`<blockquote class="case"><p class="prose" lang="en" dir="ltr">${esc(tr(own.vision)||c.vision.text)}</p>${tr(own.vision)?"":`<p class="soft small">${T("",esc(c.vision.ar))}</p>`}</blockquote>${tr(own.vision)?"":external(c.vision.url,T("Source: company website","المصدر: موقع الشركة"))}`)}
    ${section(T("What the company offers","ما تقدمه الشركة"),`<ul class="rows">${c.services.map(s=>`<li class="row"><div class="row-main"><span class="row-title">${esc(tr(s.title))}</span><span class="row-text">${esc(tr(s.text))}</span><span class="tiny">${s.departments.map(d=>`<a href="#/knowledge/departments/${d}">${esc(tr(department(d)?.title))}</a>`).join(T(", ","، "))}</span></div></li>`).join("")}</ul>`,{text:T("Services from the website, with the learning path of each department.","الخدمات كما في الموقع مع مسار التعلم لكل قسم.")})}
    ${section(T("Published projects","مشروعات منشورة"),`<ul class="rows">${c.projects.map(x=>`<li class="row"><div class="row-main"><span class="row-title">${external(x.url,`<bdi>${esc(x.title)}</bdi>`)}</span></div><div class="end"><a href="#/knowledge/sectors/${x.sector}">${esc(tr(catalog.sectors.find(s=>s.id===x.sector)?.title))}</a></div></li>`).join("")}</ul>`,{text:T("A selection from the website. Project details stay there.","مختارات من الموقع، وتفاصيل المشروعات موجودة هناك.")})}</div>
    <aside class="stack l"><section class="card"><dl class="stack">${c.facts.map(f=>`<div><dt class="hint">${esc(tr(f.label))}</dt><dd><b>${esc(tr(f.value))}</b><br><span class="tiny muted">${esc(tr(f.note))}</span></dd></div>`).join("")}</dl></section>
    ${policies.length?`<section class="card stack"><h2 style="font-size:var(--t-card)">${T("Company policies","سياسات الشركة")}</h2><ul class="stack s">${policies.map(x=>`<li>${x.url?external(x.url,esc(tr(x.title))):esc(tr(x.title))}</li>`).join("")}</ul></section>`:`<section class="card stack"><h2 style="font-size:var(--t-card)">${T("What this academy does not know","ما لا تعرفه هذه الأكاديمية")}</h2>${ticks(c.unknown,"circle-help","small")}<p class="hint">${T("The company has to provide or confirm these points.","على الشركة تقديم هذه النقاط أو تأكيدها.")}</p></section>`}
    <p>${external("https://kadesigns-eg.com",T("Company website","موقع الشركة"))}</p></aside></div></div>`;
  }
};
