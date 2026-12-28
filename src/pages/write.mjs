import {esc} from "../core/dom.mjs";
import {catalog} from "../core/content.mjs";
import {navigate,on} from "../core/kit.mjs";
import {T,persist,state,tr} from "../core/store.mjs";
import {request} from "../core/team.mjs";
import {alert,button,field,fieldError,input,pageHead,select,textarea,toast} from "../ui/components.mjs";
import {SHELVES,shelf} from "../core/shelves.mjs";
import {CATEGORIES} from "./knowledge.mjs";
import {stageOptions} from "./welcome.mjs";
let current=null;
const key=()=>`article:${current?.id||"new"}`;
export const page={
  team:true,title:p=>p.id?T("Edit article","تعديل المقال"):T("Write an article","اكتب مقالًا"),crumbs:p=>[[T("Knowledge hub","مركز المعرفة"),"/knowledge"],[p.id?T("Edit","تعديل"):T("New article","مقال جديد")]],
  async load({id}){return id?(await request("GET",`/knowledge/${encodeURIComponent(id)}`)).article:null;},
  view(p,a,q){
    current=a;let v=a||{title:"",summary:"",body:"",category:"lesson",section:shelf(q?.get("shelf"))?.id||"lessons",stages:[],lesson:"",language:state.language,tags:[],audience:[],reviewAt:"",links:[],owner:""};const draft=state.drafts[key()];if(draft)try{v={...v,...JSON.parse(draft)};}catch{}
    return `<div class="page read">${pageHead(a?T("Edit article","تعديل المقال"):T("Write an article","اكتب مقالًا"),T("Colleagues read it on a phone between two meetings. Short sentences, one topic.","يقرؤه زملاؤك على الهاتف بين اجتماعين. جمل قصيرة وموضوع واحد."))}
    ${alert("warn",T("Before you write","قبل أن تكتب"),T("No client names, prices or personal data. Do not copy pages from standards or books; name them and link to them.","لا أسماء عملاء أو أسعار أو بيانات شخصية. لا تنسخ صفحات من المعايير أو الكتب، بل اذكرها وضع رابطها."))}
    <form class="form" data-form="article" novalidate>${field({id:"a-title",label:T("Title","العنوان"),control:input({id:"a-title",value:v.title,attrs:'maxlength="160" data-input="article-draft"'})})}${field({id:"a-summary",label:T("Summary in one sentence","ملخص في جملة واحدة"),control:input({id:"a-summary",value:v.summary,attrs:'maxlength="300" data-input="article-draft"'})})}
    <div class="form-grid">${field({id:"a-section",label:T("Shelf","الرف"),control:select({id:"a-section",value:v.section||"lessons",options:SHELVES.map(s=>[s.id,tr(s.title)]),attrs:'data-change="article-draft"'})})}${field({id:"a-stage",label:T("Career stage","المرحلة المهنية"),control:select({id:"a-stage",value:v.stages?.[0]||"",options:[["",T("All stages","كل المراحل")],...stageOptions().slice(1)],attrs:'data-change="article-draft"'})})}${field({id:"a-category",label:T("Category","التصنيف"),control:select({id:"a-category",value:v.category,options:Object.entries(CATEGORIES()),attrs:'data-change="article-draft"'})})}${field({id:"a-language",label:T("Language","اللغة"),control:select({id:"a-language",value:v.language,options:[["ar","العربية"],["en","English"]],attrs:'data-change="article-draft"'})})}</div>
    ${field({id:"a-body",label:T("Text","النص"),hint:T("Use ## for a heading, - for a list and **bold** for one important word.","استخدم ## للعنوان و - للقائمة و **غامق** لكلمة مهمة."),control:textarea({id:"a-body",value:v.body,rows:16,max:30000,hint:true,attrs:'data-input="article-draft"'})})}
    <div class="form-grid">${field({id:"a-tags",label:T("Keywords","كلمات مفتاحية"),optional:true,hint:T("Separate them with commas","افصل بينها بفاصلة"),control:input({id:"a-tags",value:[].concat(v.tags).join(", "),hint:true,attrs:'maxlength="200" data-input="article-draft"'})})}${field({id:"a-owner",label:T("Owner","المسؤول"),optional:true,hint:T("The role that keeps it up to date","الدور المسؤول عن تحديثه"),control:input({id:"a-owner",value:v.owner,hint:true,attrs:'maxlength="120" data-input="article-draft"'})})}${field({id:"a-audience",label:T("Who may read it?","من يقرؤه؟"),control:select({id:"a-audience",value:v.audience[0]||"",options:[["",T("Everyone in the company","كل من في الشركة")],...catalog.departments.map(d=>[d.id,esc(tr(d.title))])],attrs:'data-change="article-draft"'})})}${field({id:"a-review",label:T("Review by","المراجعة قبل"),optional:true,control:input({id:"a-review",type:"date",value:v.reviewAt||"",attrs:'data-change="article-draft"'})})}</div>
    ${field({id:"a-lesson",label:T("Related lesson","درس مرتبط"),optional:true,control:select({id:"a-lesson",value:v.lesson||"",options:[["",T("None","لا يوجد")],...catalog.lessons.map(l=>[l.id,esc(tr(l.title))])],attrs:'data-change="article-draft"'})})}${field({id:"a-links",label:T("Links, one per line","روابط، واحد في كل سطر"),optional:true,control:textarea({id:"a-links",value:[].concat(v.links).join("\n"),rows:2,max:2000,attrs:'dir="ltr" data-input="article-draft"'})})}
    <div class="actions">${button(T("Save draft","احفظ المسودة"),{type:"submit",attrs:'value="draft"'})}${button(T("Save and send for review","احفظ وأرسل للمراجعة"),{type:"submit",variant:"primary",attrs:'value="review"'})}</div></form></div>`;
  }
};
const val=id=>document.getElementById(id).value.trim();
const collect=()=>({title:val("a-title"),summary:val("a-summary"),category:val("a-category"),section:val("a-section"),stages:val("a-stage")?[val("a-stage")]:[],lesson:val("a-lesson"),language:val("a-language"),body:val("a-body"),tags:val("a-tags").split(/[,،]/).map(x=>x.trim()).filter(Boolean).slice(0,10),owner:val("a-owner"),audience:val("a-audience")?[val("a-audience")]:[],reviewAt:val("a-review"),links:val("a-links").split("\n").map(x=>x.trim()).filter(Boolean).slice(0,10)});
const keep=()=>{state.drafts[key()]=JSON.stringify(collect());persist();};
on({
  "input article-draft":keep,"change article-draft":keep,
  "submit article":async(form,event)=>{
    const data=collect(),next=event.submitter?.value||"draft";
    if(!fieldError("a-title",data.title.length<5?T("Write a title of at least 5 characters.","اكتب عنوانًا من 5 أحرف على الأقل."):"")|!fieldError("a-summary",data.summary.length<10?T("Write one sentence.","اكتب جملة واحدة."):"")|!fieldError("a-body",data.body.length<40?T("Write at least 40 characters.","اكتب 40 حرفًا على الأقل."):"")|!fieldError("a-links",data.links.some(l=>!/^https:\/\/\S+$/.test(l))?T("Links must start with https://","يجب أن تبدأ الروابط بـ https://"):""))return;
    const old=key(),r=current?await request("PUT",`/knowledge/${current.id}`,{...data,version:current.version}):await request("POST","/knowledge",data);
    if(next==="review")await request("POST",`/knowledge/${r.id}/status`,{status:"review"});delete state.drafts[old];persist();toast(next==="review"?T("Sent for review.","أُرسل للمراجعة."):T("Draft saved.","حُفظت المسودة."));navigate(`/knowledge/article/${r.id}`);
  }
});
