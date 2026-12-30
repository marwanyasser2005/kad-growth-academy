// One case study: the situation, decisions with their effects, every option explained, a work sample and an own version.
import {shuffled} from "../core/assess.mjs";
import {PASS,bestOn,follow} from "../core/branch.mjs";
import {readDraft,writeDraft} from "../core/drafts.mjs";
import {esc} from "../core/dom.mjs";
import {catalog,department,details,loadFile,studyCard} from "../core/content.mjs";
import {on,refresh} from "../core/kit.mjs";
import {T,addActivity,dateText,nMinutes,number,persist,remember,state,tr} from "../core/store.mjs";
import {enqueue,flushQueue,signedIn} from "../core/team.mjs";
import {icon} from "../ui/icons.mjs";
import {alert,button,linkButton,row,rows,section,tag,ticks,toast} from "../ui/components.mjs";
import {lessonRow,markButton,skillName} from "../ui/learning.mjs";
import {approvalTag} from "../ui/approval.mjs";
import {rubricBox} from "../ui/rubric.mjs";
import {missing} from "./missing.mjs";
import {stageTitle} from "./studies.mjs";

const key=id=>`case:${id}`,record=id=>state.simulations[key(id)]??={runs:[],draft:[],reflection:""},KEYS=["A","B","C","D"];
const LABEL=()=>[T("Costly","مكلف"),T("Workable","مقبول"),T("Recommended","الأفضل هنا")],TONE=["danger","warn","ok"],ICON=["circle-x","circle-alert","circle-check"];
const EFFECTS=()=>[["time","clock",T("Time","الوقت")],["quality","shield-check",T("Quality","الجودة")],["scope","ruler",T("Scope","النطاق")],["people","users",T("People","الناس")]];
const own=id=>readDraft(key(id),{fields:{},checks:[],done:false});
let open=null;
const effects=choice=>`<dl class="effects">${EFFECTS().map(([k,i,l])=>`<div><dt>${icon(i,"s")}${l}</dt><dd>${esc(tr(choice.effects[k]))}</dd></div>`).join("")}</dl>`;
const who=step=>step.who?tag(esc(stageTitle(step.who)),"a","user"):"";
const turn=t=>`<div class="turn"><p class="soft">${who(t.step)} ${esc(tr(t.step.text))}</p><p class="said">${icon("arrow-right","s")} ${esc(tr(t.choice.text))}</p><div class="outcome p${t.choice.points}">${icon(ICON[t.choice.points])}<div class="stack s"><p><b>${LABEL()[t.choice.points]}.</b> ${esc(tr(t.choice.feedback))}</p>${effects(t.choice)}</div></div></div>`;
// After the last decision every option of the way is explained, also the ones that were not taken.
const compare=(c,now)=>now.turns.map((t,n)=>`<details class="disclosure"><summary><span>${T("Decision","القرار")} ${number(n+1)}: ${esc(tr(t.step.text))}</span>${icon("chevron-down")}</summary><ul class="stack">${[...t.step.choices].sort((a,b)=>b.points-a.points).map(o=>`<li class="option-why"><p>${tag(LABEL()[o.points],TONE[o.points],ICON[o.points])}${o===t.choice?` ${tag(T("Your choice","اختيارك"),"a")}`:""}</p><p><b>${esc(tr(o.text))}</b></p><p class="soft">${esc(tr(o.feedback))}</p>${effects(o)}</li>`).join("")}</ul></details>`).join("");
export const page={
  details:true,title:(p,c)=>tr(c?.title)||T("Not found","غير موجود"),crumbs:(p,c)=>[[T("KAD Case Studies","حالات كاد الهندسية"),"/cases"],[tr(c?.title)||"—"]],
  async load({id}){return studyCard(id)?loadFile(`cases/${id}.json`):null;},
  view({id},c){
    if(!c)return missing();open=c;const r=state.simulations[key(id)]||{runs:[],draft:[]},now=follow(c,r.draft),runs=r.runs;
    const order=shuffled((now.step?.choices||[]).map((x,i)=>i),`${id}:${now.at}:${runs.length}`);
    return `<div class="page"><header class="block"><div class="block-main"><span class="block-code">${T("Case","حالة")} ${number(c.number)}${c.flagship?` · ${T("Flagship","الرئيسية")}`:""}</span><h1 tabindex="-1">${esc(tr(c.title))}</h1><p>${esc(tr(c.summary))}</p><p>${approvalTag("case",id)}</p></div><div class="block-cells"><div><div class="k">${T("Disciplines","التخصصات")}</div><div class="v">${c.discipline.slice(0,4).map(d=>esc(tr(department(d)?.title)||d)).join(T(", ","، "))}</div></div><div><div class="k">${T("Stages","المراحل")}</div><div class="v">${c.stage.slice(0,4).map(s=>esc(stageTitle(s))).join(T(", ","، "))}</div></div><div><div class="k">${T("Time","الوقت")}</div><div class="v">${nMinutes(c.minutes)}</div></div><div><div class="k">${T("Skills","المهارات")}</div><div class="v">${c.skills.map(skillName).join(T(", ","، "))}</div></div><div class="mark-cell">${markButton("study",id,false)}</div></div></header>
    <div class="split case-layout"><div class="sim">
      <section class="case"><h2>${T("The situation","الموقف")}</h2><p><b>${esc(tr(c.role))}</b></p>${c.background.map(b=>`<p class="prose">${esc(tr(b))}</p>`).join("")}</section>
      <section class="case-prep card"><h3>${T("Facts and limits","المعطيات والصلاحيات")}</h3>${ticks([...c.facts,...c.limits],"info","small")}</section>${now.turns.map(turn).join("")}
      ${now.done?ending(c,now,runs):`<div class="turn now" id="turn"><p class="tiny muted">${T(`Decision ${number(now.turns.length+1)}`,`القرار ${number(now.turns.length+1)}`)} ${who(now.step)}</p><h2 tabindex="-1" style="font-size:var(--t-card)">${esc(tr(now.step.text))}</h2>${order.map((i,n)=>`<button type="button" class="choice" data-action="case-choose" data-value="${i}"><span class="key" aria-hidden="true">${KEYS[n]}</span><span>${esc(tr(now.step.choices[i].text))}</span>${icon("chevron-right","s")}</button>`).join("")}</div>`}
    </div><aside class="stack l"><section class="card stack"><h2 style="font-size:var(--t-card)">${T("Case file","ملف الحالة")}</h2><div><h3 class="small">${T("You practise","ما تتدرب عليه")}</h3>${ticks(c.objectives,"target","small")}</div><div><h3 class="small">${T("What you know","ما تعرفه")}</h3>${ticks(c.facts,"info","small")}</div><div><h3 class="small">${T("Limits","القيود")}</h3>${ticks(c.limits,"lock","small")}</div></section>
    ${runs.length?`<section class="card stack s"><h2 style="font-size:var(--t-card)">${T("Your results","نتائجك")}</h2><ul class="stack s small">${runs.slice(-5).reverse().map(x=>`<li>${dateText(x.at)} · <b>${number(x.points)}</b> ${T("points","نقاط")}</li>`).join("")}</ul></section>`:""}
    ${r.draft.length&&!now.done?`<div>${button(T("Start again","ابدأ من جديد"),{action:"case-restart",small:true,variant:"quiet",icon:"rotate-ccw"})}</div>`:""}</aside></div></div>`;
  },
  after({id},c){if(c)remember("study",id);}
};
function ending(c,now,runs){
  const best=bestOn(c,now.turns),share=now.points/best,mine=own(c.id),template=details.templates.find(t=>t.id===c.template),others=catalog.studies.filter(s=>s.id!==c.id&&!(state.simulations[key(s.id)]?.runs||[]).length).slice(0,2),logs=now.turns.filter(t=>t.choice.log);
  return `<div class="result ${share>=PASS?"pass":"retry"}" id="case-end" tabindex="-1"><div class="score">${number(now.points)}<small> / ${number(best)}</small></div><div><h2 style="font-size:var(--t-card)">${share>=PASS?T("A sound way through","طريق سليم"):share>=.5?T("Solved, but at a price","حُلّت لكن بثمن"):T("Worth a second try","تستحق محاولة ثانية")}</h2><p class="soft">${esc(tr(now.at==="end"?c.objectives[0]:now.step.text))}</p></div></div>
  ${logs.length?section(T("Decision log","سجل القرارات"),`<ol class="declog">${logs.map(t=>`<li class="p${t.choice.points}">${esc(tr(t.choice.log))}</li>`).join("")}</ol>`,{text:T("Roles instead of names. This is what the project would find in its records.","أدوار بدل الأسماء. هذا ما سيجده المشروع في سجلاته.")}):""}
  ${section(T("Recommended","التصرف الموصى به"),`<div class="sample good"><p>${esc(tr(c.action))}</p></div><div class="three-ways">${[["drafting-compass",T("Technical","فنيًا"),c.tech],["coins",T("Commercial","تجاريًا"),c.money],["message-square-quote",T("In conversation","في الحديث"),c.talk]].map(([i,l,t])=>`<div><h3>${icon(i,"s")}${l}</h3><p>${esc(tr(t))}</p></div>`).join("")}</div>`)}
  ${section(T("All options compared","مقارنة كل الاختيارات"),compare(c,now))}
  ${section(T("Your version","نسختك"),`<form class="card form" data-form="case-own" novalidate>${c.sample.map((s,i)=>`<div class="field"><label for="cs-${i}">${esc(tr(s.label))}</label><textarea class="textarea" id="cs-${i}" rows="2" maxlength="1500" data-input="study-field" data-i="${i}">${esc(mine.fields[i]||"")}</textarea></div>`).join("")}<details class="disclosure"><summary>${T("Show the example","اعرض المثال")}${icon("chevron-down")}</summary><dl class="sample-sheet">${c.sample.map(s=>`<div><dt>${esc(tr(s.label))}</dt><dd>${esc(tr(s.text))}</dd></div>`).join("")}</dl></details>${rubricBox({items:c.checks,checked:mine.checks,id:"case-check",must:c.flagship?[2]:[]})}<div class="actions">${button(mine.done?T("Save changes","احفظ التعديلات"):T("Save my version","احفظ نسختي"),{type:"submit",variant:"primary",icon:"save"})}${button(T("Print","اطبع"),{action:"print",icon:"printer"})}${signedIn()?linkButton(`/team/evidence?new=case:${c.id}`,T("Use it at work and share evidence","طبّقها في العمل وشارك الدليل"),{icon:"send"}):""}</div><p class="hint">${icon("lock","s")} ${T("Saved on this device only. Do not write names of real clients, projects or people.","محفوظة على هذا الجهاز فقط. لا تكتب أسماء عملاء أو مشروعات أو أشخاص حقيقيين.")}</p></form>`,{text:T("Write it for this invented case. The example helps after your first attempt.","اكتبها لهذه الحالة المؤلفة. المثال يفيد بعد محاولتك الأولى.")})}
  <div class="actions">${button(T("Try again","حاول مرة أخرى"),{action:"case-restart",variant:share<PASS?"primary":"",icon:"rotate-ccw"})}${linkButton("/cases",T("All cases","كل الحالات"),{variant:share>=PASS?"primary":""})}${c.flagship?linkButton("/lead/workshop/flagship",T("Play it as a team","العبوها كفريق"),{icon:"users"}):""}</div>
  ${section(T("Go deeper","تعمق أكثر"),rows([lessonRow(c.next,{showAcademy:true}),template?row({path:`/resources/${template.id}`,title:esc(tr(template.title)),text:T("Template","نموذج"),mark:icon("clipboard-list","s"),end:icon("chevron-right","s")}):"",...others.map(s=>row({path:`/cases/${s.id}`,title:esc(tr(s.title)),text:T("Another case","حالة أخرى"),mark:number(s.number),end:icon("chevron-right","s")}))].filter(Boolean)))}${runs.length>1?alert("",T("Your earlier results stay","نتائجك السابقة محفوظة"),T("Every attempt is kept, so you can see how your decisions change.","تُحفظ كل محاولة لترى كيف تتغير قراراتك.")):""}`;
}
on({
  "click case-choose":el=>{
    const r=record(open.id);r.draft=[...r.draft,Number(el.dataset.value)];const now=follow(open,r.draft);
    if(now.done){const first=!r.runs.length;r.runs=[...r.runs,{at:new Date().toISOString(),points:now.points,end:now.at,path:r.draft}].slice(-50);addActivity(first?"simulation":"",first?Math.round(lessonMinutes(open)):5);if(signedIn()&&enqueue("practice",key(open.id),{path:r.draft}))flushQueue().catch(()=>{});}
    persist();return refresh({focus:now.done?"#case-end":"#turn h2"});
  },
  "click case-restart":()=>{record(open.id).draft=[];persist();return refresh({focus:"#turn h2"});},
  "input study-field":el=>{const mine=own(open.id);mine.fields[el.dataset.i]=el.value.slice(0,1500);writeDraft(key(open.id),mine,{soon:true});},
  "change case-check":el=>{const mine=own(open.id);mine.checks[Number(el.dataset.i)]=el.checked;writeDraft(key(open.id),mine);return refresh();},
  "submit case-own":()=>{const mine=own(open.id),filled=open.sample.filter((s,i)=>(mine.fields[i]||"").trim().length>4).length;if(filled<open.sample.length-1){toast(T("Fill in at least all lines but one.","املأ كل السطور ما عدا سطرًا واحدًا على الأكثر."));return;}mine.done=true;mine.at=new Date().toISOString();writeDraft(key(open.id),mine);toast(T("Your version is saved.","حُفظت نسختك."));return refresh();}
});
const lessonMinutes=c=>Math.min(20,c.minutes);
