import {validateTextFields} from "../core/engine.mjs";
import {debounce,esc} from "../core/dom.mjs";
import {details,loadFile} from "../core/content.mjs";
import {on,refresh} from "../core/kit.mjs";
import {T,number,persist,state,tr} from "../core/store.mjs";
import {icon} from "../ui/icons.mjs";
import {alert,button,check,field,fieldError,linkButton,section,tag,textarea,toast} from "../ui/components.mjs";
import {missing} from "./missing.mjs";

let open=null;
const record=id=>state.practices[id]??={fields:{},rubric:[],status:"draft"};
export const page={
  details:true,title:(p,c)=>tr(c?.title)||T("Not found","غير موجود"),crumbs:(p,c)=>[[T("Practice lab","معمل التطبيق"),"/practice"],[tr(c?.title)||"—"]],
  async load({id}){return (await loadFile("library.json")).cases.find(c=>c.id===id)||null;},
  view({id},c){
    if(!c)return missing();open=c;const p=state.practices[id]||{fields:{},rubric:[],status:"draft"},done=p.status==="submitted",module=details.videos.modules.find(m=>m.id===c.moduleId);
    return `<div class="page"><header class="block"><div class="block-main"><span class="block-code">${esc(tr(module?.title))}</span><h1 tabindex="-1">${esc(tr(c.title))}</h1><p>${esc(tr(c.summary))}</p></div></header>
    <div class="split"><div class="stack l"><section class="case"><h2>${T("The situation","الموقف")}</h2><p class="prose">${esc(tr(c.context))}</p></section>
    ${section(T("Your answer","إجابتك"),`<form class="form" data-form="case" novalidate>${c.fields.map(f=>field({id:`case-${f.id}`,label:esc(tr(f.label)),hint:esc(tr(f.hint)),control:textarea({id:`case-${f.id}`,value:p.fields[f.id]||"",rows:3,hint:true,attrs:`data-input="case-field" data-id="${f.id}"`})})).join("")}
      <fieldset class="stack s"><legend class="label" style="margin-block-end:var(--s3)">${T("Check your answer","راجع إجابتك")}</legend>${c.rubric.map((r,i)=>check({id:`rubric-${i}`,label:esc(tr(r)),checked:p.rubric?.includes(i),attrs:`data-change="case-rubric" data-value="${i}"`})).join("")}<p class="field-error" id="case-error" role="alert"></p></fieldset>
      <div class="actions">${button(done?T("Update","تحديث"):T("Finish and compare","أنهِ وقارن"),{type:"submit",variant:"primary"})}<span class="hint">${icon("cloud-check")} ${T("Drafts are saved while you type.","تُحفظ المسودة أثناء الكتابة.")}</span></div></form>`)}
    ${done?section(T("One possible answer","إجابة محتملة"),`<div class="sample good"><p>${esc(tr(c.modelAnswer))}</p></div><p class="hint" style="margin-block-start:var(--s3)">${T("An example, not the only right answer and not a technical approval.","مثال وليس الإجابة الصحيحة الوحيدة ولا اعتمادًا فنيًا.")}</p>`,{id:"model"}):""}</div>
    <aside class="stack l"><section class="card stack"><h2 style="font-size:var(--t-card)">${T("Status","الحالة")}</h2><p>${done?tag(T("Finished","منتهية"),"ok"):tag(T("Draft","مسودة"),"line")}</p><p class="small soft">${T("Make the next action, the owner and the limits of your authority clear. You review this case yourself; nobody approves it.","وضّح الخطوة التالية والمسؤول وحدود صلاحيتك. تراجع هذه الحالة بنفسك ولا يعتمدها أحد.")}</p></section>${alert("",T("No real project data","دون بيانات مشروعات حقيقية"),T("Do not enter client or employee names.","لا تكتب أسماء عملاء أو موظفين."))}</aside></div></div>`;
  }
};
const save=debounce(()=>persist(),400);
on({
  "input case-field":el=>{const p=record(open.id);p.fields[el.dataset.id]=el.value.slice(0,4000);save();fieldError(el.id,"");},
  "change case-rubric":el=>{const p=record(open.id),i=Number(el.dataset.value);p.rubric=el.checked?[...new Set([...(p.rubric||[]),i])]:(p.rubric||[]).filter(x=>x!==i);persist();},
  "submit case":()=>{
    const p=record(open.id),bad=validateTextFields(p.fields,open.fields,30);for(const f of open.fields)fieldError(`case-${f.id}`,bad.includes(f.id)?T("Write at least 30 characters.","اكتب 30 حرفًا على الأقل."):"");
    if(bad.length){document.getElementById(`case-${bad[0]}`).focus();return;}
    const missing=open.rubric.length-(p.rubric||[]).length;document.getElementById("case-error").textContent=missing?T("Go through each point and mark it when your answer covers it.","راجع كل نقطة وحددها عندما تغطيها إجابتك."):"";if(missing)return document.querySelector('[id^="rubric-"]:not(:checked)')?.focus();
    p.status="submitted";p.submittedAt=new Date().toISOString();persist();toast(T("Finished. Compare it with the example below.","انتهيت. قارنها بالمثال أدناه."));return refresh({focus:"#model h2"});
  }
});
