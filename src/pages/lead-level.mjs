import {esc} from "../core/dom.mjs";
import {catalog,leadLevel,leadUnit,loadFile} from "../core/content.mjs";
import {myLevel,unitProgress} from "../core/lead.mjs";
import {T,nMinutes,number,outOf,tr} from "../core/store.mjs";
import {hueStyle} from "../ui/hues.mjs";
import {icon} from "../ui/icons.mjs";
import {button,linkButton,pageHead,rows,section,tag,ticks} from "../ui/components.mjs";
import {lessonRow} from "../ui/learning.mjs";
import {approvalTag} from "../ui/approval.mjs";
import {caseCard} from "./studies.mjs";
import {unitTag} from "./lead.mjs";
import {missing} from "./missing.mjs";
export const page={
  details:true,title:p=>tr(leadLevel(p.level)?.title)||T("Not found","غير موجود"),crumbs:p=>[["KAD LEAD","/lead"],[tr(leadLevel(p.level)?.title)||"—"]],
  async load({level}){return leadLevel(level)?(await loadFile("lead.json")).levels.find(l=>l.id===level):null;},
  view({level},l){
    if(!l)return missing();const mine=myLevel()===level,cases=catalog.studies.filter(s=>l.stages.some(x=>s.stage?.includes(x))||(level==="project-manager"&&s.stage?.includes("pm"))).slice(0,3),i=catalog.lead.findIndex(x=>x.id===level),next=null;
    return `<div class="page hue" style="${hueStyle("lead")}">${pageHead(esc(tr(l.focus)),esc(tr(l.summary)),{above:`<div class="chips"><span class="tag a">${icon(l.icon)}${esc(tr(l.title))}</span><span class="tag line">${outOf(l.number,catalog.lead.length)}</span>${approvalTag("lead",level)}</div>`,actions:mine?tag(T("My level","مستواي"),"a","check"):button(T("Make this my level","اجعله مستواي"),{action:"lead-mine",attrs:`data-value="${level}"`,small:true})})}
    <div class="split">${section(T("At this level you can","في هذا المستوى تستطيع"),ticks(l.outcomes))}<aside class="card stack s"><h2 style="font-size:var(--t-card)">${T("What you produce","ما الذي تنتجه")}</h2><p>${esc(tr(l.product))}</p></aside></div>
    ${section(T("Units","الوحدات"),`<div class="grid two">${catalog.units.map(u=>{const p=unitProgress(level,u.id);return `<article class="card stack unit-card"><h3>${esc(tr(leadUnit(u.id).title))}</h3><p class="soft">${esc(tr(l.units[u.id].context))}</p><p class="meta"><span>${icon("clock","s")}${nMinutes(u.minutes)}</span></p><div class="actions">${linkButton(`/lead/${level}/${u.id}`,p.started?T("Continue","أكمل"):T("Start","ابدأ"),{variant:"primary",icon:"play"})}${unitTag(p)}</div></article>`;}).join("")}</div>`)}
    ${section(T("Lessons that help","دروس تساعدك"),rows(l.lessons.map(x=>lessonRow(x,{showAcademy:true}))))}
    ${cases.length?section(T("Cases for this level","حالات لهذا المستوى"),`<div class="stgrid">${cases.map(s=>caseCard(s)).join("")}</div>`):""}
    ${level==="principal"?`<p class="card">${T("Decision lab · Two simultaneous deadlines need the same lead engineer. One affects a contractual milestone, the other a strategic client. Document who can reallocate capacity, the exception requiring your decision and a date to check the impact.","تمرين تنفيذي · تسليمان يحتاجان نفس المهندس. الأول له أثر تعاقدي والثاني لعميل استراتيجي. حدّد من يملك إعادة توزيع الموارد، ومتى يتطلب الأمر تدخلك، وموعد مراجعة الأثر.")}</p>`:""}${next?`<p class="soft">${T("The next level","المستوى التالي")}: <a href="#/lead/${next.id}">${number(i+2)}. ${esc(tr(next.title))}</a></p>`:""}</div>`;
  }
};
