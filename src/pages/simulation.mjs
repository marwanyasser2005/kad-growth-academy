import {shuffled} from "../core/assess.mjs";
import {debounce,esc} from "../core/dom.mjs";
import {lessonCard,loadFile,simulationCard} from "../core/content.mjs";
import {on,refresh} from "../core/kit.mjs";
import {T,addActivity,number,persist,remember,state,tr} from "../core/store.mjs";
import {feature,signedIn} from "../core/team.mjs";
import {icon} from "../ui/icons.mjs";
import {bar,button,levelName,linkButton,rows,section,textarea,ticks} from "../ui/components.mjs";
import {lessonRow,markButton,skillName} from "../ui/learning.mjs";
import {GROUPS} from "./practice.mjs";
import {missing} from "./missing.mjs";

const record=id=>state.simulations[id]??={runs:[],draft:[],reflection:""};
const LABEL=()=>[T("This costs you","هذا يكلفك"),T("Partly helpful","مفيد جزئيًا"),T("Strong move","خطوة قوية")];
const KEYS=["A","B","C","D"];
// Follows the saved choices from the first step. Returns the steps passed and the step that is open now.
export function follow(sim,path){
  const turns=[];let at=sim.first,points=0;
  for(const index of path){const step=sim.steps[at],choice=step?.choices?.[index];if(!choice)break;points+=choice.points;turns.push({step,choice,id:at});at=choice.next;}
  return {turns,at,step:sim.steps[at],points,done:Boolean(sim.steps[at]?.end)};
}
let sim=null;
export const page={
  details:true,title:(p,s)=>tr(s?.title)||T("Not found","غير موجود"),crumbs:(p,s)=>[[T("Practice lab","معمل التطبيق"),"/practice"],[tr(s?.title)||"—"]],
  async load({id}){return (await loadFile("simulations.json")).find(s=>s.id===id)||null;},
  view({id},s){
    if(!s)return missing();sim=s;const own=state.simulations[id]||{runs:[],draft:[],reflection:""},now=follow(s,own.draft),total=6;
    const order=step=>shuffled(step.choices.map((c,i)=>i),`${id}:${now.at}:${own.runs.length}`);
    return `<div class="page"><header class="block"><div class="block-main"><span class="block-code">${GROUPS()[s.group]}</span><h1 tabindex="-1">${esc(tr(s.title))}</h1><p>${esc(tr(simulationCard(id).summary||s.summary))}</p></div><div class="block-cells"><div><div class="k">${T("Level","المستوى")}</div><div class="v">${levelName(s.level)}</div></div><div><div class="k">${T("Skills","المهارات")}</div><div class="v">${s.skills.map(skillName).join(T(", ","، "))}</div></div><div><div class="k">${T("Best result","أفضل نتيجة")}</div><div class="v">${own.runs.length?`${number(Math.max(...own.runs.map(r=>r.points)))} / ${number(s.max)}`:"—"}</div></div><div style="display:flex;justify-content:flex-end;align-items:center">${markButton("sim",id,false)}</div></div></header>
    <div class="split"><div class="sim">
      <section class="case"><h2>${T("The situation","الموقف")}</h2><p class="prose">${esc(tr(s.background))}</p></section>
      ${now.turns.map((t,i)=>`<div class="turn"><p class="soft">${esc(tr(t.step.text))}</p><p class="said">${icon("arrow-right","s")} ${esc(tr(t.choice.text))}</p><div class="outcome p${t.choice.points}">${icon(t.choice.points===2?"circle-check":t.choice.points===1?"circle-alert":"circle-x")}<p><b>${LABEL()[t.choice.points]}.</b> ${esc(tr(t.choice.feedback))}</p></div></div>`).join("")}
      ${now.done?endView(s,now,own):`<div class="turn now" id="turn"><p class="tiny muted">${T(`Decision ${number(now.turns.length+1)}`,`القرار ${number(now.turns.length+1)}`)}</p><h2 tabindex="-1" style="font-size:var(--t-card)">${esc(tr(now.step.text))}</h2>${order(now.step).map((i,n)=>`<button type="button" class="choice" data-action="sim-choose" data-value="${i}"><span class="key" aria-hidden="true">${KEYS[n]}</span><span>${esc(tr(now.step.choices[i].text))}</span>${icon("chevron-right","s")}</button>`).join("")}</div>`}
    </div><aside class="stack l"><section class="card stack"><h2 style="font-size:var(--t-card)">${T("Case file","ملف الحالة")}</h2><div><h3 class="small">${T("Your goal","هدفك")}</h3><p class="small soft">${esc(tr(s.objective))}</p></div>${s.info?.length?`<div><h3 class="small">${T("What you know","ما تعرفه")}</h3>${ticks(s.info,"info","small")}</div>`:""}${s.constraints?.length?`<div><h3 class="small">${T("Limits","القيود")}</h3>${ticks(s.constraints,"lock","small")}</div>`:""}</section>
    ${own.draft.length&&!now.done?`<div>${button(T("Start again","ابدأ من جديد"),{action:"sim-restart",small:true,variant:"quiet",icon:"rotate-ccw"})}</div>`:""}</aside></div></div>`;
  },
  after({id},s){if(s&&state.recent[0]?.id!==id)remember("sim",id);}
};
function endView(s,now,own){
  const share=now.points/s.max,weak=now.turns.filter(t=>t.choice.points<2);
  return `<div class="result ${share>=.8?"pass":"retry"}" id="sim-end" tabindex="-1"><div class="score">${number(now.points)}<small> / ${number(s.max)}</small></div><div><h2 style="font-size:var(--t-card)">${share>=.8?T("You handled it well","تعاملت معه جيدًا"):share>=.5?T("Solved, but at a cost","حُلّ لكن بتكلفة"):T("This one is worth a second try","يستحق محاولة ثانية")}</h2><p class="soft">${esc(tr(now.step.text))}</p></div></div>
  ${section(T("One strong way to do it","طريقة قوية للتعامل معه"),`<div class="sample good"><p>${esc(tr(s.best))}</p></div>`)}
  ${weak.length?section(T("What to change next time","ما تغيره في المرة القادمة"),`<ul class="ticks">${weak.map(t=>`<li>${icon("arrow-right")}<span>${esc(tr(t.choice.feedback))}</span></li>`).join("")}</ul>`):""}
  ${section(T("Think about your own work","فكّر في عملك"),`<div class="field"><label for="sim-reflect">${esc(tr(s.reflect))}</label><p class="hint">${icon("lock")} ${T("Private, on this device only.","خاص وعلى هذا الجهاز فقط.")}</p><textarea class="textarea" id="sim-reflect" rows="3" maxlength="4000" data-input="sim-reflect">${esc(own.reflection)}</textarea></div>`)}
  <div class="actions">${button(T("Try again","حاول مرة أخرى"),{action:"sim-restart",variant:share<.8?"primary":"",icon:"rotate-ccw"})}${linkButton("/practice",T("More simulations","محاكاة أخرى"),{variant:share>=.8?"primary":""})}${signedIn()&&feature("ai")?linkButton(`/ai?tool=roleplay&sim=${s.id}`,T("Discuss with the AI coach","ناقش مع مدرب الذكاء الاصطناعي"),{icon:"message-circle-question"}):""}</div>
  ${lessonCard(s.next)?section(T("Go deeper","تعمق أكثر"),rows([lessonRow(s.next,{showAcademy:true})])):""}`;
}
const save=debounce(()=>persist(),400);
on({
  "click sim-choose":el=>{
    const own=record(sim.id);own.draft=[...own.draft,Number(el.dataset.value)];const now=follow(sim,own.draft);
    if(now.done){own.runs=[...own.runs,{at:new Date().toISOString(),points:now.points,end:now.at,path:own.draft}].slice(-50);if(own.runs.length===1)addActivity("simulation",7);else addActivity("",5);}
    persist();return refresh({focus:now.done?"#sim-end":"#turn h2"});
  },
  "click sim-restart":()=>{record(sim.id).draft=[];persist();return refresh({focus:"#turn h2"});},
  "input sim-reflect":el=>{record(sim.id).reflection=el.value.slice(0,4000);save();}
});
