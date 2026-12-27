import {esc} from "../core/dom.mjs";
import {calculateScore,unitComplete} from "../core/engine.mjs";
import {T,getUnit,number,persist,state,tr,unitProgressFor} from "../core/store.mjs";
import {getSector,sectors} from "../data/sectors.mjs";
import {notice,pageHead,pill,routeLink,sectionHead,unitCard} from "../ui/components.mjs";
import {icon} from "../ui/icons.mjs";
import {notFoundPage} from "./info.mjs";
import {questionList} from "./unit.mjs";

const listPanel=(ico,title,items)=>`<section class="panel"><h2 class="panel-title">${icon(ico)}${title}</h2><ul class="idea-list">${items.map(x=>`<li>${esc(tr(x))}</li>`).join("")}</ul></section>`;
export const sectorCard=s=>{const check=state.sectorChecks?.[s.id];return `<a class="sector-card" href="#/sectors/${s.id}"><span class="sector-icon">${icon(s.icon)}</span><h3>${esc(tr(s.title))}</h3><p>${esc(tr(s.intro))}</p><span class="sector-foot">${check?.submitted?pill(`${number(check.percent)}%`,check.percent===100?"complete":"accent"):`<span>${T("Open guide","افتح الدليل")}</span>`}${icon("arrow","directional")}</span></a>`;};
export function sectorsPage(id=""){
 if(!id)return `${pageHead(T("SECTOR GUIDES","أدلة القطاعات"),T("Know the building before you draw it.","اعرف المبنى قبل أن ترسمه."),T("What drives each project type, what usually goes wrong, and what to ask the client first.","ما الذي يحكم كل نوع من المشروعات، وما الأخطاء المتكررة، وماذا تسأل العميل أولًا."))}<div class="sector-grid">${sectors.map(sectorCard).join("")}</div>${notice(T("These guides give general professional knowledge. The project brief, the operator and the applicable code always come first.","تقدم هذه الأدلة معرفة مهنية عامة. موجز المشروع والمشغل والكود المطبق لهم الأولوية دائمًا."))}`;
 const sector=getSector(id);if(!sector)return notFoundPage();
 const check=state.sectorChecks?.[id]||{answers:{}},result=check.submitted?{revealed:true}:null,units=sector.units.map(getUnit);
 return `${pageHead(T("SECTOR GUIDE","دليل قطاع"),tr(sector.title),tr(sector.intro),`<button class="btn btn-outline" type="button" data-action="print">${icon("document")}${T("Print guide","طباعة الدليل")}</button>`)}
 ${sector.projects.length?`<p class="sector-projects"><strong>${T("From KAD’s published work:","من أعمال KAD المنشورة:")}</strong> ${sector.projects.map(p=>pill(p,"muted")).join(" ")}</p>`:""}
 <div class="sector-columns">${listPanel("target",T("What drives the design","ما الذي يحكم التصميم"),sector.drivers)}${listPanel("shield",T("What often goes wrong","ما الذي يتعثر غالبًا"),sector.risks)}${listPanel("chat",T("Ask the client first","اسأل العميل أولًا"),sector.questions)}</div>
 <section class="unit-stage" id="sector-check"><div class="stage-heading"><div><span class="eyebrow">${T("QUICK CHECK","اختبار سريع")}</span><h2>${T("Three decisions","ثلاثة قرارات")}</h2></div>${result?`<div class="stage-meta">${pill(`${number(check.percent)}%`,check.percent===100?"complete":"accent")}</div>`:""}</div><form id="sector-form" data-id="${id}" novalidate><div class="unit-questions">${questionList(sector.check,{answers:check.answers,result})}</div><div id="sector-error" class="form-error" role="alert"></div>${result?`<button class="btn btn-outline" type="button" data-action="retry-sector" data-id="${id}">${T("Try again","حاول مجددًا")}</button>`:`<button class="btn btn-red" type="submit">${T("Check my answers","راجع إجاباتي")}</button>`}</form></section>
 ${sectionHead(T("Units that help most here","الوحدات الأنفع لهذا القطاع"),pill(`${number(units.filter(u=>unitComplete(unitProgressFor(u.id))).length)} / ${number(units.length)}`))}<div class="unit-grid">${units.map(unitCard).join("")}</div>${routeLink("/sectors",T("All sectors","كل القطاعات"),"text-link","back")}`;
}
export function saveSectorAnswer(id,question,option){((state.sectorChecks??={})[id]??={answers:{}}).answers[question]=option;persist();}
export function submitSectorCheck(id){
 const sector=getSector(id),check=(state.sectorChecks??={})[id]??={answers:{}},open=sector.check.find(q=>!check.answers[q.id]);
 if(open){document.getElementById("sector-error").textContent=T("Answer all three questions first.","أجب عن الأسئلة الثلاثة أولًا.");document.querySelector(`#sector-form [name="${open.id}"]`)?.focus();return false;}
 Object.assign(check,{submitted:true,percent:calculateScore(sector.check,check.answers).percent,at:new Date().toISOString()});persist();return true;
}
export function retrySectorCheck(id){state.sectorChecks[id]={answers:{}};persist();}
