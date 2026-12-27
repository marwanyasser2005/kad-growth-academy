import {esc,uid} from "../core/dom.mjs";
import {details} from "../core/content.mjs";
import {on,refresh} from "../core/kit.mjs";
import {T,isMarked,myDepartment,number,persist,state,tr} from "../core/store.mjs";
import {available} from "../core/team.mjs";
import {icon} from "../ui/icons.mjs";
import {button,check,closeDialog,confirmDialog,copyText,empty,field,fieldError,iconButton,input,levelName,linkButton,openDialog,pageHead,row,rows,searchBox,section,select,tabs,tag,textarea,toast} from "../ui/components.mjs";
import {markButton} from "../ui/learning.mjs";

export const GROUPS=()=>({communication:T("Email and messages","البريد والرسائل"),meetings:T("Meetings","الاجتماعات"),documents:T("Documents","المستندات"),project:T("Projects","المشروعات"),design:T("Design","التصميم"),engineering:T("Engineering and site","الهندسة والموقع"),tender:T("Cost and tender","التكلفة والطرح"),data:T("Data and Excel","البيانات وExcel"),digital:T("Digital work","العمل الرقمي"),business:T("Business","الأعمال"),people:T("People and leadership","الناس والقيادة"),support:T("Office support","الدعم الإداري"),learning:T("Learning","التعلم")});
export const DATA=()=>({public:[T("Public data","بيانات عامة"),"ok"],internal:[T("Internal: approved tool only","داخلي: أداة معتمدة فقط"),"warn"],confidential:[T("Confidential: approved tool and permission","سري: أداة معتمدة وإذن"),"danger"]});
export const INPUTS=()=>({notes:T("Short notes","ملاحظات قصيرة"),text:T("A text","نص"),table:T("A table","جدول")});
export const FORMATS=()=>({text:T("Text","نص"),email:T("Email","بريد"),letter:T("Letter","خطاب"),list:T("List","قائمة"),table:T("Table","جدول"),report:T("Report","تقرير"),outline:T("Outline","مخطط"),code:T("Formula or code","معادلة أو كود"),dialogue:T("Conversation","حوار")});
const view={text:"",group:"",data:"",level:"",input:"",format:"",mine:false};
let find=null;
export const aiTabs=current=>tabs([["/ai",T("Workspace","مساحة العمل")],["/ai/prompts",T("Prompt library","مكتبة الأوامر"),details?.prompts.length],["/ai/checker",T("Prompt checker","مدقق الأوامر")],...(available("documents")?[["/ai/documents",T("Ask documents","اسأل المستندات")]]:[])],current,T("AI workspace","مساحة الذكاء الاصطناعي"));
export const page={
  details:true,title:()=>T("Prompt library","مكتبة الأوامر"),crumbs:()=>[[T("AI workspace","مساحة الذكاء الاصطناعي"),"/ai"],[T("Prompt library","مكتبة الأوامر")]],
  async load(){if(!find){const [{prepare,search}]=await Promise.all([import("../core/search.mjs")]);const index=prepare(details.prompts.map(p=>({type:"prompt",id:p.id,title:p.title,text:`${p.purpose.en} ${p.purpose.ar} ${GROUPS()[p.group]}`})));find=text=>search(index,text,{limit:200}).map(d=>details.prompts.find(p=>p.id===d.id));}},
  view(p,d,query){
    const tab=query.get("tab")||"",names=GROUPS(),dept=myDepartment(),head=`${pageHead(T("Prompt library","مكتبة الأوامر"),T("Ready texts for daily work. Fill in the marked places, copy, and check the answer before you use it.","نصوص جاهزة للعمل اليومي. املأ الأماكن المحددة وانسخ وراجع الإجابة قبل استخدامها."))}<div>${aiTabs("/ai/prompts")}`;
    const marked=details.prompts.filter(x=>isMarked("prompt",x.id)),recent=state.recent.filter(r=>r.type==="prompt").map(r=>details.prompts.find(x=>x.id===r.id)).filter(Boolean);
    const sub=`<div class="chips" style="margin-block-end:var(--s5)">${[["",T("All","الكل"),details.prompts.length],["saved",T("Saved","المحفوظة"),marked.length],["recent",T("Recently used","المستخدمة مؤخرًا"),recent.length],["mine",T("My own","أوامري"),state.prompts.own.length]].map(([k,l,n])=>`<a class="chip" href="#/ai/prompts${k?`?tab=${k}`:""}"${tab===k?' aria-current="page"':""}>${l} <span class="num">${number(n)}</span></a>`).join("")}</div>`;
    if(tab==="mine")return `<div class="page">${head}${sub}${section(T("My own prompts","أوامري الخاصة"),state.prompts.own.length?rows(state.prompts.own.map(o=>row({title:esc(o.title),text:esc(o.text.slice(0,160))+(o.text.length>160?"…":""),mark:icon("square-pen","s"),end:`${iconButton("copy",T("Copy","نسخ"),{action:"own-copy",small:true,attrs:`data-id="${o.id}"`})}${iconButton("pencil",T("Edit","تعديل"),{action:"own-edit",small:true,attrs:`data-id="${o.id}"`})}${iconButton("trash-2",T("Delete","حذف"),{action:"own-delete",small:true,attrs:`data-id="${o.id}"`})}`}))):empty("square-pen",T("Keep the prompts that work for you","احتفظ بالأوامر التي تنجح معك"),T("They stay on this device. Do not store confidential data in them.","تبقى على هذا الجهاز. لا تحفظ فيها بيانات سرية.")),{actions:button(T("New prompt","أمر جديد"),{action:"own-edit",variant:"primary",small:true,icon:"plus"})})}</div></div>`;
    const list=(tab==="saved"?marked:tab==="recent"?recent:find(view.text||"").length||view.text?(view.text.trim()?find(view.text):details.prompts):details.prompts).filter(x=>(!view.group||x.group===view.group)&&["data","level","input","format"].every(k=>!view[k]||x[k]===view[k])&&(!view.mine||!dept||x.depts?.includes(dept.id)||!x.depts?.length));
    const groups=tab||view.text.trim()?[["",list]]:Object.keys(names).map(g=>[g,list.filter(x=>x.group===g)]).filter(([,l])=>l.length);
    return `<div class="page">${head}${sub}<div class="filters">${searchBox({id:"p-search",label:T("Search prompts","ابحث في الأوامر"),value:view.text,attrs:'data-input="prompt-filter" data-key="text"'})}${field({id:"p-group",label:T("Topic","الموضوع"),control:select({id:"p-group",value:view.group,options:[["",T("All","الكل")],...Object.entries(names)],attrs:'data-change="prompt-filter" data-key="group"'})})}${field({id:"p-data",label:T("Data","البيانات"),control:select({id:"p-data",value:view.data,options:[["",T("All","الكل")],...Object.entries(DATA()).map(([k,[l]])=>[k,l])],attrs:'data-change="prompt-filter" data-key="data"'})})}${[["level",T("Difficulty","الصعوبة"),[...new Set(details.prompts.map(p=>p.level))].sort().map(l=>[l,levelName(l)])],["input",T("You have","لديك"),Object.entries(INPUTS())],["format",T("You want","تريد"),Object.entries(FORMATS())]].map(([key,label,options])=>field({id:`p-${key}`,label,control:select({id:`p-${key}`,value:view[key],options:[["",T("All","الكل")],...options],attrs:`data-change="prompt-filter" data-key="${key}"`})})).join("")}${dept?`<div style="padding-block-end:.5rem">${check({id:"p-mine",label:T("For my department","لقسمي"),checked:view.mine,attrs:'data-change="prompt-filter" data-key="mine"'})}</div>`:""}</div>
    <p class="sr" role="status">${T(`Prompts: ${number(list.length)}`,`عدد الأوامر: ${number(list.length)}`)}</p>
    <div class="stack l">${list.length?groups.map(([g,items])=>{const body=rows(items.map(x=>row({path:`/ai/prompts/${x.id}`,title:esc(tr(x.title)),text:esc(tr(x.purpose)),end:`${x.data!=="public"?tag(x.data==="internal"?T("Internal","داخلي"):T("Confidential","سري"),DATA()[x.data][1],"lock"):""}<span class="above">${markButton("prompt",x.id)}</span>`})));return g?section(names[g],body):body;}).join(""):empty("search",tab==="saved"?T("No saved prompts yet","لا توجد أوامر محفوظة بعد"):tab==="recent"?T("Nothing used yet","لم تستخدم شيئًا بعد"):T("No prompt fits","لا يوجد أمر مناسب"),tab?T("Open a prompt and it will appear here.","افتح أمرًا وسيظهر هنا."):T("Try another word or fewer filters.","جرّب كلمة أخرى أو مرشحات أقل."),tab?linkButton("/ai/prompts",T("Show all","عرض الكل")):"")}</div></div></div>`;
  }
};
export function ownDialog(item={id:"",title:"",text:""}){
  openDialog({title:item.id?T("Edit prompt","تعديل الأمر"):T("New prompt","أمر جديد"),body:`<form class="form" id="own-form" data-form="own-prompt" data-id="${esc(item.id)}" novalidate>${field({id:"own-title",label:T("Name","الاسم"),control:input({id:"own-title",value:item.title,attrs:'maxlength="120"'})})}${field({id:"own-text",label:T("Text","النص"),hint:T("Mark places to fill in with square brackets, for example [date].","ضع الأماكن المتغيرة بين قوسين مربعين، مثل [التاريخ]."),control:textarea({id:"own-text",value:item.text,rows:9,max:8000,hint:true})})}</form>`,foot:`<button class="btn primary" type="submit" form="own-form">${T("Save","حفظ")}</button>`,wide:true});
}
const set=el=>{view[el.dataset.key]=el.type==="checkbox"?el.checked:el.value;return refresh({fields:false});};
const own=id=>state.prompts.own.find(o=>o.id===id);
on({
  "input prompt-filter":set,"change prompt-filter":set,
  "click own-copy":el=>copyText(own(el.dataset.id).text),"click own-edit":el=>ownDialog(own(el.dataset.id)),
  "click own-delete":async el=>{const o=own(el.dataset.id);if(!o||!await confirmDialog({title:T("Delete this prompt?","حذف هذا الأمر؟"),text:esc(o.title),confirm:T("Delete","حذف"),danger:true}))return;state.prompts.own=state.prompts.own.filter(x=>x!==o);persist();return refresh();},
  "submit own-prompt":form=>{
    const title=document.getElementById("own-title").value.trim(),text=document.getElementById("own-text").value.trim();
    if(!fieldError("own-title",title?"":T("Give it a name.","أعطه اسمًا."))|!fieldError("own-text",text.length<10?T("Write at least 10 characters.","اكتب 10 أحرف على الأقل."):""))return;
    const item=own(form.dataset.id),at=new Date().toISOString();if(item)Object.assign(item,{title,text,at});else state.prompts.own=[{id:uid("prompt"),title,text,at},...state.prompts.own].slice(0,300);
    persist();closeDialog();toast(T("Saved in “My own”.","حُفظ في «أوامري»."));return refresh();
  }
});
