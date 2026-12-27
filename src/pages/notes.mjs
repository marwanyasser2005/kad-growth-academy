import {downloadFile,esc,today,uid} from "../core/dom.mjs";
import {catalog,lessonCard} from "../core/content.mjs";
import {on,refresh} from "../core/kit.mjs";
import {normalize} from "../core/search.mjs";
import {T,dateText,number,persist,state,tr} from "../core/store.mjs";
import {icon} from "../ui/icons.mjs";
import {button,closeDialog,confirmDialog,empty,field,fieldError,iconButton,openDialog,pageHead,searchBox,section,select,textarea,toast} from "../ui/components.mjs";
let text="";
export const page={
  title:()=>T("Notes","ملاحظاتي"),
  view(){
    const q=normalize(text),list=[...state.notes].reverse().filter(n=>!q||normalize(`${n.text} ${tr(lessonCard(n.lessonId)?.title)||""}`).includes(q));
    return `<div class="page">${pageHead(T("Notes","ملاحظاتي"),T("Private. They stay on this device and nobody else can read them.","خاصة. تبقى على هذا الجهاز ولا يقرؤها أحد غيرك."),{actions:state.notes.length?button(T("Export","تصدير"),{action:"notes-export",small:true,icon:"download"}):""})}
    <div class="split"><div class="stack">${state.notes.length>4?searchBox({id:"n-search",label:T("Search your notes","ابحث في ملاحظاتك"),value:text,attrs:'data-input="notes-search"'}):""}${list.length?`<ul class="stack">${list.map(n=>`<li class="card stack s"><p class="pre">${esc(n.text)}</p><div class="card-head" style="margin:0;align-items:center"><span class="tiny muted">${dateText(n.at)}${lessonCard(n.lessonId)?` · <a href="#/lesson/${n.lessonId}">${esc(tr(lessonCard(n.lessonId).title))}</a>`:""}</span><span>${iconButton("pencil",T("Edit","تعديل"),{action:"note-edit",small:true,attrs:`data-id="${esc(n.id)}"`})}${iconButton("trash-2",T("Delete","حذف"),{action:"note-delete",small:true,attrs:`data-id="${esc(n.id)}"`})}</span></div></li>`).join("")}</ul>`:empty("notebook-pen",state.notes.length?T("No note fits","لا توجد ملاحظة مناسبة"):T("No notes yet","لا توجد ملاحظات بعد"),T("Write down one sentence that you want to remember.","اكتب جملة واحدة تريد تذكرها."))}</div>
    <aside><form class="card form" data-form="note" novalidate><h2 style="font-size:var(--t-card)">${T("New note","ملاحظة جديدة")}</h2>${field({id:"note-text",label:T("Text","النص"),control:textarea({id:"note-text",rows:5})})}${field({id:"note-lesson",label:T("About a lesson","عن درس"),optional:true,control:select({id:"note-lesson",options:[["",T("General","عام")],...catalog.lessons.map(l=>[l.id,esc(tr(l.title))])]})})}<div>${button(T("Save note","احفظ الملاحظة"),{type:"submit",variant:"primary"})}</div></form></aside></div></div>`;
  },leave(){text="";}
};
on({
  "input notes-search":el=>{text=el.value;return refresh({fields:false});},
  "submit note":()=>{const value=document.getElementById("note-text").value.trim();if(!fieldError("note-text",value?"":T("Write something first.","اكتب شيئًا أولًا.")))return;state.notes.push({id:uid("note"),text:value.slice(0,4000),lessonId:document.getElementById("note-lesson").value,at:new Date().toISOString()});persist();toast(T("Note saved.","حُفظت الملاحظة."));return refresh({fields:false});},
  "click note-edit":el=>{const n=state.notes.find(x=>x.id===el.dataset.id);if(n)openDialog({title:T("Edit note","تعديل الملاحظة"),body:`<form class="form" id="note-form" data-form="note-edit" data-id="${esc(n.id)}">${field({id:"note-new",label:T("Text","النص"),control:textarea({id:"note-new",value:n.text,rows:7})})}</form>`,foot:`<button class="btn primary" type="submit" form="note-form">${T("Save","حفظ")}</button>`});},
  "submit note-edit":form=>{const n=state.notes.find(x=>x.id===form.dataset.id),value=document.getElementById("note-new").value.trim();if(n&&value){n.text=value.slice(0,4000);persist();}closeDialog();return refresh();},
  "click note-delete":async el=>{if(!await confirmDialog({title:T("Delete this note?","حذف هذه الملاحظة؟"),text:T("It cannot be restored.","لا يمكن استعادتها."),confirm:T("Delete","حذف"),danger:true}))return;state.notes=state.notes.filter(n=>n.id!==el.dataset.id);persist();return refresh();},
  "click notes-export":()=>downloadFile(`kad-elevate-notes-${today()}.txt`,state.notes.map(n=>`${n.at?.slice(0,10)||""} ${tr(lessonCard(n.lessonId)?.title)||""}\n${n.text}`).join("\n\n---\n\n"))
});
