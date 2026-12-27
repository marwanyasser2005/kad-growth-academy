import {debounce,esc} from "../core/dom.mjs";
import {on,refresh} from "../core/kit.mjs";
import {checkPrompt} from "../core/prompt-check.mjs";
import {T,count,number,persist,state,tr} from "../core/store.mjs";
import {icon} from "../ui/icons.mjs";
import {alert,button,copyText,field,iconButton,pageHead,rows,section,textarea,toast} from "../ui/components.mjs";
import {lessonRow} from "../ui/learning.mjs";
import {aiTabs,ownDialog} from "./prompts.mjs";
const KEY="prompt-check";
const VERDICT=()=>({empty:["",""],weak:[T("This is still a wish, not a task.","هذه ما زالت أمنية وليست مهمة."),"warn"],thin:[T("A start. The tool has to guess a lot.","بداية، لكن الأداة ستخمن كثيرًا."),"warn"],good:[T("Good. Add the missing parts if they matter here.","جيد. أضف الأجزاء الناقصة إذا كانت مهمة هنا."),"ok"],strong:[T("Complete. Now check the facts you gave.","مكتمل. راجع الآن الحقائق التي كتبتها."),"ok"]});
export function resultMarkup(text){
  const r=checkPrompt(text);if(r.verdict==="empty")return `<p class="soft">${T("The result appears here while you type.","تظهر النتيجة هنا أثناء الكتابة.")}</p>`;
  const [title,tone]=VERDICT()[r.verdict];
  return `${r.risks.length?alert("danger",T("Remove this before you use an AI tool","احذف هذا قبل استخدام أي أداة"),`${T("The text seems to contain","يبدو أن النص يحتوي على")} ${r.risks.map(x=>`${esc(tr(x.title))} (<bdi>${esc(x.sample)}</bdi>)`).join(T(", ","، "))}.`,{name:"lock"}):""}
  ${alert(tone,title,T(`${number(r.found)} of ${number(r.total)} parts found`,`وُجد ${number(r.found)} من ${number(r.total)} أجزاء`))}
  <ul class="rows">${r.parts.map(p=>`<li class="row lead"><span class="row-mark ${p.ok?"done":""}">${icon(p.ok?"check":"minus","s")}</span><div class="row-main"><span class="row-title">${esc(tr(p.title))}</span>${p.ok?"":`<span class="row-text">${esc(tr(p.tip))}</span>`}</div><div class="end">${p.ok?`<span class="sr">${T("found","موجود")}</span>`:button(T("Add","أضف"),{action:"check-add",small:true,attrs:`data-value="${esc(tr(p.add))}"`})}</div></li>`).join("")}</ul>
  ${r.vague.length?`<p class="small">${icon("info")} ${T("These words say little. Describe what you mean instead:","هذه الكلمات لا تقول الكثير. صف ما تقصده بدلًا منها:")} <b>${r.vague.map(esc).join(T(", ","، "))}</b></p>`:""}
  ${r.open.length?`<p class="small">${icon("square-pen")} ${T("Still to fill in:","ما زال يحتاج إلى تعبئة:")} <b>${r.open.map(esc).join(T(", ","، "))}</b></p>`:""}`;
}
export const page={
  details:true,title:()=>T("Prompt checker","مدقق الأوامر"),crumbs:()=>[[T("AI workspace","مساحة الذكاء الاصطناعي"),"/ai"],[T("Prompt checker","مدقق الأوامر")]],
  view(){
    const text=state.drafts[KEY]||"";
    return `<div class="page">${pageHead(T("Prompt checker","مدقق الأوامر"),T("Checks your text with fixed rules, on this device. Nothing is sent to an AI service.","يفحص نصك بقواعد ثابتة على هذا الجهاز. لا يُرسل شيء إلى أي خدمة ذكاء اصطناعي."))}<div>${aiTabs("/ai/checker")}
    <div class="grid two" style="align-items:start"><div class="stack">${field({id:"check-text",label:T("Your prompt","أمرك"),control:textarea({id:"check-text",value:text,rows:14,max:12000,attrs:'data-input="check-text"'})})}<div class="actions">${button(T("Copy","نسخ"),{action:"check-copy",icon:"copy"})}${button(T("Save in “My own”","احفظ في «أوامري»"),{action:"check-own",icon:"square-pen",variant:"quiet"})}${button(T("Clear","مسح"),{action:"check-clear",variant:"quiet"})}</div></div>
    <div class="stack" id="check-result" aria-live="polite">${resultMarkup(text)}</div></div>
    <p class="hint" style="margin-block:var(--s6)">${T("The rules look for words and patterns. They can miss something or mark a part that you wrote in another way. They do not judge whether your facts are right.","تبحث القواعد عن كلمات وأنماط، وقد تفوّت شيئًا أو تطلب جزءًا كتبته بطريقة أخرى. وهي لا تحكم على صحة حقائقك.")}</p>
    ${section(T("Learn the method","تعلّم الطريقة"),rows(["ai-prompt-parts","ai-prompt-examples","ai-prompt-steps","ai-data-classes"].map(id=>lessonRow(id)).filter(Boolean)))}</div></div>`;
  }
};
const save=debounce(()=>persist(),400),draw=debounce(text=>{const el=document.getElementById("check-result");if(el)el.innerHTML=resultMarkup(text);},150),box=()=>document.getElementById("check-text");
on({
  "input check-text":el=>{state.drafts[KEY]=el.value.slice(0,12000);save();draw(el.value);},
  "click check-add":el=>{const area=box();area.value=`${area.value.trimEnd()}\n${el.dataset.value}`;state.drafts[KEY]=area.value;persist();draw(area.value);area.focus();area.setSelectionRange(area.value.length,area.value.length);},
  "click check-copy":()=>copyText(box().value),"click check-clear":()=>{state.drafts[KEY]="";persist();return refresh({fields:false,focus:"#check-text"});},
  "click check-own":()=>{if(box().value.trim().length<10){toast(T("Write a prompt first.","اكتب أمرًا أولًا."));return;}ownDialog({id:"",title:"",text:box().value});}
});
