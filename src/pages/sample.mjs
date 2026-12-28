// A bilingual sample from the knowledge hub: read it, switch the language of the text, copy it, adapt it.
import {esc} from "../core/dom.mjs";
import {loadFile} from "../core/content.mjs";
import {on,redraw} from "../core/kit.mjs";
import {shelf} from "../core/shelves.mjs";
import {T,state,tr} from "../core/store.mjs";
import {approvalOf,approvalTag} from "../ui/approval.mjs";
import {alert,button,copyText,pageHead,rows,section} from "../ui/components.mjs";
import {lessonRow} from "../ui/learning.mjs";
import {missing} from "./missing.mjs";
import {forWhom} from "./shelf.mjs";
let open=null,language="";
const plain=(x,l)=>x.lines.map(p=>p[l].replace(/^# /,"")).join("\n");
export const page={
  details:true,title:(p,x)=>tr(x?.title)||T("Not found","غير موجود"),crumbs:(p,x)=>[[T("Knowledge hub","مركز المعرفة"),"/knowledge"],...(x?[[tr(shelf(x.section).title),`/knowledge/shelf/${x.section}`]]:[]),[tr(x?.title)||"—"]],
  async load({id}){return (await loadFile("samples.json")).find(x=>x.id===id)||null;},
  view({id},x){
    if(!x)return missing();open=x;const l=language||state.language,approved=approvalOf("sample",id)==="approved";
    return `<div class="page read">${pageHead(esc(tr(x.title)),esc(tr(x.use)),{above:`<div class="chips">${approvalTag("sample",id)}</div>`})}
    ${approved?"":alert("",T("A proposal, not a KAD standard","مقترح وليس معيارًا من كاد"),T("Names, numbers and dates are invented. If your department has its own form, use that one.","الأسماء والأرقام والتواريخ مؤلفة. وإذا كان لقسمك نموذج خاص فاستخدمه."))}
    <div class="actions no-print">${button(T("Copy","نسخ"),{action:"sample-copy",variant:"primary",icon:"copy"})}${button(l==="ar"?"English text":"النص العربي",{action:"sample-language",icon:"languages",attrs:`lang="${l==="ar"?"en":"ar"}"`})}${button(T("Print","طباعة"),{action:"print",icon:"printer",variant:"quiet"})}</div>
    <article class="card sample-text" dir="${l==="ar"?"rtl":"ltr"}" lang="${l}">${x.lines.map(p=>p[l].startsWith("# ")?`<h2>${esc(p[l].slice(2))}</h2>`:`<p>${esc(p[l]).replace(/\[[^\]]*\]/g,m=>`<mark>${m}</mark>`)}</p>`).join("")}</article>
    <p class="hint">${T("Marked places are yours to fill in. No client names, prices or personal data in examples that you share.","الأماكن المميزة تكتبها أنت. ولا أسماء عملاء أو أسعار أو بيانات شخصية في الأمثلة التي تشاركها.")}</p>
    <p class="small soft">${T("Made for","مناسب لـ")}: ${forWhom(x).map(esc).join(T(", ","، "))}</p>
    ${section(T("The lesson behind it","الدرس المرتبط"),rows([lessonRow(x.lesson,{showAcademy:true})]))}</div>`;
  },leave(){language="";}
};
on({"click sample-copy":()=>copyText(plain(open,language||state.language)),"click sample-language":()=>{language=(language||state.language)==="ar"?"en":"ar";return redraw();}});
