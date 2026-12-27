import {answered} from "../core/assess.mjs";
import {esc} from "../core/dom.mjs";
import {loadFile} from "../core/content.mjs";
import {on,refresh} from "../core/kit.mjs";
import {gradeCheck} from "../core/learning.mjs";
import {T,dateText,number,persist,state,tr} from "../core/store.mjs";
import {icon} from "../ui/icons.mjs";
import {button,external,pageHead,rows,section,tag,ticks,toast} from "../ui/components.mjs";
import {lessonRow} from "../ui/learning.mjs";
import {questionMarkup,setAnswers} from "../ui/questions.mjs";
import {missing} from "./missing.mjs";
let open=null,result=null;
const record=id=>state.sectorChecks[id]??={answers:{}};
export const page={
  details:true,title:(p,s)=>tr(s?.title)||T("Not found","غير موجود"),crumbs:(p,s)=>[[T("Knowledge hub","مركز المعرفة"),"/knowledge"],[T("Sectors","القطاعات"),"/knowledge/sectors"],[tr(s?.title)||"—"]],
  async load({id}){return (await loadFile("sectors.json")).find(s=>s.id===id)||null;},
  view({id},s){
    if(!s)return missing();open=s;const c=state.sectorChecks[id]||{answers:{}};
    return `<div class="page">${pageHead(esc(tr(s.title)),esc(tr(s.intro)),{actions:button(T("Print","طباعة"),{action:"print",small:true,icon:"printer"})})}
    ${s.projects.length?`<p class="soft small"><b>${T("KAD has published projects in this sector:","نشرت كاد مشروعات في هذا القطاع:")}</b> ${s.projects.map(p=>`<bdi>${esc(p)}</bdi>`).join(T(", ","، "))}. ${external("https://kadesigns-eg.com/projects",T("Company website","موقع الشركة"))}</p>`:""}
    <div class="grid"><section class="card"><h2 style="font-size:var(--t-card)">${T("What drives the design","ما الذي يحكم التصميم")}</h2>${ticks(s.drivers)}</section><section class="card"><h2 style="font-size:var(--t-card)">${T("What often goes wrong","ما الذي يتعثر غالبًا")}</h2>${ticks(s.risks,"triangle-alert","x")}</section><section class="card"><h2 style="font-size:var(--t-card)">${T("Ask the client first","اسأل العميل أولًا")}</h2>${ticks(s.asks,"circle-help")}</section></div>
    ${section(T("Three quick decisions","ثلاثة قرارات سريعة"),`<form class="quiz" data-form="sector-check" novalidate>${result?`<div class="result ${result.percent===100?"pass":"retry"}" id="sector-result" tabindex="-1" role="status"><div class="score">${number(result.percent)}%</div><p>${T(`${number(result.correct)} of ${number(result.total)} correct.`,`${number(result.correct)} من ${number(result.total)} صحيحة.`)}</p></div>`:""}${s.check.map((q,i)=>questionMarkup(q,i,{answer:c.answers[q.id],result:result?.items.find(x=>x.id===q.id)||null,seed:id,scope:"sector"})).join("")}<div>${result?button(T("Try again","حاول مرة أخرى"),{action:"sector-retry",icon:"rotate-ccw"}):button(T("Check my answers","راجع إجاباتي"),{type:"submit",variant:"primary"})}</div></form>`,{text:c.submitted&&!result?`${T("Your last result","آخر نتيجة لك")}: ${number(c.percent)}% · ${dateText(c.at)}`:""})}
    ${section(T("Lessons that help most here","الدروس الأنفع لهذا القطاع"),rows(s.lessons.map(l=>lessonRow(l,{showAcademy:true}))))}</div>`;
  },
  after({id},s){if(s)setAnswers("sector",{questions:s.check,answers:record(id).answers,seed:id});},leave(){result=null;}
};
on({
  "submit sector-check":async()=>{
    const c=record(open.id),missing=open.check.find(q=>!answered(q,c.answers[q.id]));if(missing){toast(T("Answer all three questions first.","أجب عن الأسئلة الثلاثة أولًا."));document.querySelector(`#sector-${CSS.escape(missing.id)} input`)?.focus();return;}
    result=await gradeCheck(open.check,c.answers,"keys/sectors.json");Object.assign(c,{submitted:true,percent:result.percent,at:new Date().toISOString()});persist();return refresh({focus:"#sector-result"});
  },
  "click sector-retry":()=>{result=null;record(open.id).answers={};persist();return refresh({fields:false});}
});
