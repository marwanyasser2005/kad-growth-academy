import {esc} from "../core/dom.mjs";
import {catalog,department,stage} from "../core/content.mjs";
import {on,redraw} from "../core/kit.mjs";
import {normalize} from "../core/search.mjs";
import {T,myDepartment,myStage,nMinutes,number,state,tr} from "../core/store.mjs";
import {icon} from "../ui/icons.mjs";
import {linkButton,pageHead,searchBox,section,select,tag,textLink} from "../ui/components.mjs";
import {readDraft} from "../core/drafts.mjs";
import {hueStyle} from "../ui/hues.mjs";

const view={text:"",dept:"",stage:""};
export const caseRuns=id=>state.simulations[`case:${id}`]?.runs||[];
export const caseBest=id=>caseRuns(id).length?Math.max(...caseRuns(id).map(r=>r.points)):null;
export const stageTitle=id=>id==="pm"?T("Project manager","مدير مشروع"):tr(stage(id)?.title)||id;
// How far a person is with a case: decided, and written an own version.
export function caseState(s){const best=caseBest(s.id),own=readDraft(`case:${s.id}`);return {best,started:Boolean(state.simulations[`case:${s.id}`]?.draft?.length),written:Boolean(own.done)};}
export function caseCard(s,{note=""}={}){
  const c=caseState(s);
  return `<article class="stcard hue${s.flagship?" is-flag":""}" style="${hueStyle(s.flagship?"lead":"practice")}"><span class="stcard-n" aria-hidden="true">${number(s.number)}</span><div class="stcard-body">${s.flagship?tag(T("Flagship case","الحالة الرئيسية"),"gold","flag"):""}<h3><a class="cover-link" href="#/cases/${s.id}">${esc(tr(s.title))}</a></h3><p>${esc(tr(s.summary))}</p><p class="tiny muted">${s.discipline.slice(0,3).map(d=>esc(tr(department(d)?.title)||d)).join(T(", ","، "))}${s.discipline.length>3?` +${number(s.discipline.length-3)}`:""}</p><div class="stcard-foot"><span class="meta"><span>${icon("clock","s")}${nMinutes(s.minutes)}</span></span>${note||(c.best!==null?tag(T(`Best ${number(c.best)} of ${number(s.max)}`,`أفضل نتيجة ${number(c.best)} من ${number(s.max)}`),c.best/s.max>=.75?"ok":"warn"):c.started?tag(T("In progress","قيد التقدم"),"info"):"")}</div></div></article>`;
}
function found(){
  const q=normalize(view.text);
  return catalog.studies.filter(s=>(!view.dept||s.discipline.includes(view.dept))&&(!view.stage||s.stage.includes(view.stage))&&(!q||normalize(`${s.title.en} ${s.title.ar} ${s.summary.en} ${s.summary.ar} ${s.discipline.map(d=>{const t=department(d)?.title;return t?`${t.en} ${t.ar}`:"";}).join(" ")}`).includes(q)));
}
export const page={
  details:true,title:()=>T("KAD Case Studies","حالات كاد الهندسية"),crumbs:()=>[[T("Practice lab","معمل التطبيق"),"/practice"],[T("KAD Case Studies","حالات كاد الهندسية")]],
  view(){
    const list=found(),played=catalog.studies.filter(s=>caseBest(s.id)!==null).length,dept=myDepartment()?.id,stage_=myStage()?.id,filtered=view.text||view.dept||view.stage;
    const mine=catalog.studies.filter(s=>caseBest(s.id)===null&&(s.discipline.includes(dept)||s.stage.includes(stage_))).slice(0,1)[0]||catalog.studies.find(s=>caseBest(s.id)===null),flag=catalog.studies.find(s=>s.flagship);
    return `<div class="page">${pageHead(T("KAD Case Studies","حالات كاد الهندسية"),T(`Twelve situations from consulting work. Decide, see what it does to time, quality, scope and people, then write your own version. ${number(played)} of ${number(catalog.studies.length)} played.`,`اثنا عشر موقفًا من العمل الاستشاري. قرر، وشاهد أثر قرارك على الوقت والجودة والنطاق والناس، ثم اكتب نسختك. جربت ${number(played)} من ${number(catalog.studies.length)}.`))}
    ${mine&&!filtered?`<section class="lesson-hero hue" style="${hueStyle("practice")}" aria-label="${T("Suggested","مقترح")}"><div><span class="hero-kicker">${caseState(mine).started?T("Continue","أكمل"):T("Suggested for you","مقترح لك")} · ${nMinutes(mine.minutes)}</span><h2 class="as-title">${esc(tr(mine.title))}</h2><p>${esc(tr(mine.summary))}</p><div class="actions" style="margin-block-start:var(--s4)">${linkButton(`/cases/${mine.id}`,T("Open the case","افتح الحالة"),{variant:"light big",icon:"play"})}</div></div></section>`:""}
    <div class="filters">${searchBox({id:"st-q",label:T("Search the cases","ابحث في الحالات"),value:view.text,attrs:'data-input="studies-search"'})}${select({id:"st-dept",value:view.dept,options:[["",T("All disciplines","كل التخصصات")],...[...new Set(catalog.studies.flatMap(s=>s.discipline))].map(d=>[d,esc(tr(department(d)?.title)||d)])],attrs:`data-change="studies-dept" aria-label="${T("Discipline","التخصص")}"`})}${select({id:"st-stage",value:view.stage,options:[["",T("All stages","كل المراحل")],...[...new Set(catalog.studies.flatMap(s=>s.stage))].map(x=>[x,esc(stageTitle(x))])],attrs:`data-change="studies-stage" aria-label="${T("Career stage","المرحلة المهنية")}"`})}</div>
    <p class="sr" role="status">${T(`${number(list.length)} cases`,`عدد الحالات ${number(list.length)}`)}</p>${list.length?`<div class="stgrid">${list.map(s=>caseCard(s)).join("")}</div>`:`<p class="soft">${T("No case fits. Try a shorter word or remove a filter.","لا توجد حالة مناسبة. جرّب كلمة أقصر أو أزل مرشحًا.")}</p>`}
    ${flag&&!filtered?section(T("Together as a team","معًا كفريق"),`<p class="soft">${T("The flagship case can be played by one person, or by a group in 60 minutes with printed role cards.","يمكن لشخص واحد أن يؤدي الحالة الرئيسية، أو لمجموعة خلال 60 دقيقة ببطاقات أدوار مطبوعة.")}</p>`,{actions:textLink("/lead/workshop/flagship",T("Facilitator kit","حقيبة الميسّر"))}):""}
    <p class="hint">${T("All cases are invented. They describe no KAD project, client or person, and give no contractual or engineering approval.","كل الحالات مؤلفة. لا تصف مشروعًا أو عميلًا أو شخصًا في كاد، ولا تمنح موافقة تعاقدية أو هندسية.")}</p></div>`;
  },leave(){Object.assign(view,{text:"",dept:"",stage:""});}
};
on({"input studies-search":el=>{view.text=el.value;return redraw({fields:false});},"change studies-dept":el=>{view.dept=el.value;return redraw();},"change studies-stage":el=>{view.stage=el.value;return redraw();}});
