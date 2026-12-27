import {validateTextFields} from "../core/engine.mjs";
import {debounce,esc} from "../core/dom.mjs";
import {on,refresh} from "../core/kit.mjs";
import {T,dateText,persist,state,tr} from "../core/store.mjs";
import {icon} from "../ui/icons.mjs";
import {button,check,field,fieldError,linkButton,pageHead,tag,textarea,ticks,toast} from "../ui/components.mjs";
const FIELDS=[
  {id:"problem",label:{en:"The problem",ar:"المشكلة"},hint:{en:"One coordination, communication or handover problem. No confidential names.",ar:"مشكلة واحدة في التنسيق أو التواصل أو التسليم دون أسماء سرية."}},
  {id:"baseline",label:{en:"The situation before",ar:"الوضع قبل البدء"},hint:{en:"What did you see before you acted? Say what you cannot measure.",ar:"ماذا رأيت قبل أن تتصرف؟ اذكر ما لا تستطيع قياسه."}},
  {id:"action",label:{en:"What you did",ar:"ما فعلته"},hint:{en:"What did you really try, with whom, and within which authority?",ar:"ما الذي جربته فعلًا؟ ومع من؟ وضمن أي صلاحية؟"}},
  {id:"evidence",label:{en:"What happened",ar:"ما حدث"},hint:{en:"Observations or feedback without names. Do not invent numbers.",ar:"ملاحظات أو آراء دون أسماء. لا تختلق أرقامًا."}},
  {id:"limits",label:{en:"Other explanations",ar:"تفسيرات أخرى"},hint:{en:"What else may have caused the result? What is still uncertain?",ar:"ما الذي قد يكون سبب النتيجة أيضًا؟ وما الذي لم يتأكد؟"}},
  {id:"next",label:{en:"Your next step",ar:"خطوتك التالية"},hint:{en:"One next step and a date to look at it again.",ar:"خطوة واحدة تالية وموعد لمراجعتها."}}
];
export const page={
  title:()=>T("Leadership challenge","تحدي القيادة"),crumbs:()=>[[T("Practice lab","معمل التطبيق"),"/practice"],[T("Leadership challenge","تحدي القيادة")]],
  view(){
    const c=state.capstone,done=c.status==="submitted";
    return `<div class="page">${pageHead(T("One small change at work","تغيير صغير واحد في العمل"),T("Improve one real interaction: a clearer handover, a better meeting, a respectful feedback talk. Then write down honestly what happened.","حسّن تفاعلًا حقيقيًا واحدًا: تسليم أوضح أو اجتماع أفضل أو حديث ملاحظات محترم. ثم اكتب ما حدث بصدق."))}
    <div class="split"><form class="form" data-form="challenge" novalidate>${FIELDS.map(f=>field({id:`ch-${f.id}`,label:tr(f.label),hint:tr(f.hint),control:textarea({id:`ch-${f.id}`,value:c.fields[f.id]||"",rows:3,hint:true,attrs:`data-input="challenge-field" data-id="${f.id}"`})})).join("")}
    <div>${check({id:"ch-honest",checked:Boolean(c.honest),label:T("This describes my own work. It contains no confidential information.","هذا وصف لعملي أنا ولا يحتوي معلومات سرية."),attrs:'data-change="challenge-honest"'})}<p class="field-error" id="ch-honest-error" role="alert"></p></div>
    <div class="actions">${button(done?T("Update","تحديث"):T("Finish the challenge","أنهِ التحدي"),{type:"submit",variant:"primary"})}<span class="hint">${icon("cloud-check")} ${T("Drafts are saved while you type.","تُحفظ المسودة أثناء الكتابة.")}</span></div></form>
    <aside class="stack l"><section class="card stack"><h2 style="font-size:var(--t-card)">${T("Status","الحالة")}</h2><p>${done?`${tag(T("Finished","منتهٍ"),"ok")} <span class="tiny muted">${dateText(c.submittedAt)}</span>`:tag(T("Draft","مسودة"),"line")}</p>${ticks([{en:"Choose something you can really influence.",ar:"اختر شيئًا تستطيع التأثير فيه فعلًا."},{en:"A result that failed is also useful, if you say why.",ar:"النتيجة التي لم تنجح مفيدة أيضًا إذا ذكرت السبب."}])}${done?linkButton("/achievements",T("My achievements","إنجازاتي"),{small:true}):""}</section></aside></div></div>`;
  }
};
const save=debounce(()=>persist(),400);
on({
  "input challenge-field":el=>{state.capstone.fields[el.dataset.id]=el.value.slice(0,4000);save();fieldError(el.id,"");},
  "change challenge-honest":el=>{state.capstone.honest=el.checked;persist();},
  "submit challenge":()=>{
    const bad=validateTextFields(state.capstone.fields,FIELDS,40);for(const f of FIELDS)fieldError(`ch-${f.id}`,bad.includes(f.id)?T("Write at least 40 characters.","اكتب 40 حرفًا على الأقل."):"");
    if(bad.length){document.getElementById(`ch-${bad[0]}`).focus();return;}
    document.getElementById("ch-honest-error").textContent=state.capstone.honest?"":T("Please confirm this line.","يرجى تأكيد هذا السطر.");if(!state.capstone.honest)return document.getElementById("ch-honest").focus();
    state.capstone.status="submitted";state.capstone.submittedAt=new Date().toISOString();persist();toast(T("Challenge finished.","انتهى التحدي."));return refresh();
  }
});
