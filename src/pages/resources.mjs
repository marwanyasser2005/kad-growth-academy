import {esc} from "../core/dom.mjs";
import {details} from "../core/content.mjs";
import {on,refresh} from "../core/kit.mjs";
import {T,number,state,tr} from "../core/store.mjs";
import {prepare,search} from "../core/search.mjs";
import {icon} from "../ui/icons.mjs";
import {empty,pageHead,row,rows,searchBox,section,tag} from "../ui/components.mjs";
import {markButton} from "../ui/learning.mjs";
export const GROUPS=()=>({people:[T("People and communication","الناس والتواصل"),"messages-square"],delivery:[T("Project delivery","تسليم المشروعات"),"package-check"],engineering:[T("Engineering and site","الهندسة والموقع"),"drafting-compass"],improvement:[T("Improvement","التحسين"),"refresh-cw"],ai:[T("AI","الذكاء الاصطناعي"),"brain-circuit"]});
let text="",index=null;
export const page={
  details:true,title:()=>T("Templates","النماذج"),
  view(){
    index??=prepare(details.templates.map(t=>({type:"template",id:t.id,title:t.title,text:`${t.purpose.en} ${t.purpose.ar}`})));const found=text.trim()?new Set(search(index,text,{limit:60}).map(d=>d.id)):null,g=GROUPS(),list=details.templates.filter(t=>!found||found.has(t.id));
    return `<div class="page">${pageHead(T("Templates","النماذج"),T("Fill them in here, then copy, print or download. Your entries stay on this device.","املأها هنا ثم انسخ أو اطبع أو نزّل. وتبقى بياناتك على هذا الجهاز."))}${searchBox({id:"t-search",label:T("Search templates","ابحث في النماذج"),value:text,attrs:'data-input="template-text"'})}
    ${list.length?Object.entries(g).map(([k,[title,name]])=>{const own=list.filter(t=>t.group===k);return own.length?section(title,rows(own.map(t=>row({path:`/resources/${t.id}`,title:esc(tr(t.title)),text:esc(tr(t.purpose)),mark:icon(name,"s"),end:`${Object.values(state.toolValues[t.id]||{}).some(v=>v?.trim())?tag(T("Filled in","معبأ"),"info"):""}<span class="above">${markButton("template",t.id)}</span>`})))):"";}).join(""):empty("search",T("No template fits","لا يوجد نموذج مناسب"),T("Try another word.","جرّب كلمة أخرى."))}
    <p class="hint">${T("General working forms, not official KAD documents. If your company has its own form, use that one.","نماذج عمل عامة وليست مستندات رسمية من كاد. وإذا كان لدى شركتك نموذج خاص فاستخدمه.")}</p></div>`;
  },leave(){text="";}
};
on({"input template-text":el=>{text=el.value;return refresh({fields:false});}});
