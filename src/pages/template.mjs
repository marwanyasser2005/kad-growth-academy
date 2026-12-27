import {debounce,downloadFile,esc,safeFilename,today} from "../core/dom.mjs";
import {loadFile} from "../core/content.mjs";
import {on,refresh} from "../core/kit.mjs";
import {T,dateText,persist,remember,state,tr} from "../core/store.mjs";
import {icon} from "../ui/icons.mjs";
import {button,confirmDialog,copyText,field,pageHead,textarea,ticks,toast} from "../ui/components.mjs";
import {markButton} from "../ui/learning.mjs";
import {missing} from "./missing.mjs";
import {GROUPS} from "./resources.mjs";
let open=null;
const values=id=>state.toolValues[id]??={};
const lines=()=>open.fields.map((f,i)=>[tr(f),(state.toolValues[open.id]?.[`f${i+1}`]||"").trim()]);
const asText=()=>`${tr(open.title)}\n${dateText(today())}\n\n${lines().map(([l,v])=>`${l}:\n${v||"—"}`).join("\n\n")}\n`;
// Word opens an HTML document with this header as a normal, editable file.
const asWord=()=>`<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="${state.language}" dir="${state.language==="ar"?"rtl":"ltr"}"><head><meta charset="utf-8"><title>${esc(tr(open.title))}</title></head><body style="font-family:Arial,sans-serif;direction:${state.language==="ar"?"rtl":"ltr"}"><h1>${esc(tr(open.title))}</h1><p>${dateText(today())}</p><table border="1" cellspacing="0" cellpadding="8" width="100%">${lines().map(([l,v])=>`<tr><th width="30%" align="${state.language==="ar"?"right":"left"}">${esc(l)}</th><td>${esc(v).replace(/\n/g,"<br>")||"&nbsp;"}</td></tr>`).join("")}</table></body></html>`;
export const page={
  details:true,title:(p,t)=>tr(t?.title)||T("Not found","غير موجود"),crumbs:(p,t)=>[[T("Templates","النماذج"),"/resources"],[tr(t?.title)||"—"]],
  async load({id}){return (await loadFile("templates.json")).find(t=>t.id===id)||null;},
  view({id},t){
    if(!t)return missing();open=t;const v=state.toolValues[id]||{};
    return `<div class="page">${pageHead(esc(tr(t.title)),esc(tr(t.purpose)),{above:`<div><span class="tag">${GROUPS()[t.group][0]}</span></div>`,actions:markButton("template",id,false)})}<div class="split"><form class="card form" data-form="template" novalidate>${t.fields.map((f,i)=>field({id:`f${i+1}`,label:esc(tr(f)),control:textarea({id:`f${i+1}`,value:v[`f${i+1}`]||"",rows:3,attrs:`data-input="template-field" data-id="f${i+1}"`})})).join("")}<p class="hint">${icon("cloud-check")} ${T("Saved on this device while you type.","يُحفظ على هذا الجهاز أثناء الكتابة.")}</p></form>
    <aside class="stack l no-print"><section class="card stack"><h2 style="font-size:var(--t-card)">${T("Use it","استخدمه")}</h2>${button(T("Copy as text","انسخ كنص"),{action:"template-copy",icon:"copy",variant:"primary"})}${button(T("Download for Word","نزّل لبرنامج Word"),{action:"template-word",icon:"download"})}${button(T("Print or save as PDF","اطبع أو احفظ PDF"),{action:"print",icon:"printer"})}${button(T("Clear all fields","مسح كل الحقول"),{action:"template-clear",variant:"quiet"})}</section>
    ${t.tips?.length?`<section class="card stack"><h2 style="font-size:var(--t-card)">${T("Tips","نصائح")}</h2>${ticks(t.tips,"lightbulb","small")}</section>`:""}<p class="hint">${T("Do not enter confidential client data on a shared device.","لا تكتب بيانات عملاء سرية على جهاز مشترك.")}</p></aside></div></div>`;
  },after({id},t){if(t&&state.recent[0]?.id!==id)remember("template",id);}
};
const save=debounce(()=>persist(),400);
on({
  "input template-field":el=>{values(open.id)[el.dataset.id]=el.value.slice(0,4000);save();},
  "click template-copy":()=>copyText(asText()),"click template-word":()=>{downloadFile(`${safeFilename(open.id)}-${today()}.doc`,`\ufeff${asWord()}`,"application/msword");toast(T("Downloaded.","تم التنزيل."));},
  "click template-clear":async()=>{if(!await confirmDialog({title:T("Clear all fields?","مسح كل الحقول؟"),text:T("The text you wrote in this form will be deleted.","سيُحذف النص الذي كتبته في هذا النموذج."),confirm:T("Clear","مسح"),danger:true}))return;state.toolValues[open.id]={};persist();return refresh({fields:false});}
});
