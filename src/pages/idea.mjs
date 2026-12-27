import {downloadFile,esc,safeFilename} from "../core/dom.mjs";
import {navigate,on,refresh} from "../core/kit.mjs";
import {T,dateText,number,persist,state} from "../core/store.mjs";
import {request,signedIn} from "../core/team.mjs";
import {button,closeDialog,confirmDialog,field,fieldError,input,linkButton,openDialog,pageHead,section,select,tag,textarea,toast} from "../ui/components.mjs";
import {EFFORT,FIELDS,STAGES} from "./innovation.mjs";
import {missing} from "./missing.mjs";
let open=null;
export const page={feature:"ideas",
  title:(p,i)=>i?.title||T("Not found","غير موجود"),crumbs:(p,i)=>[[T("Innovation hub","مركز الابتكار"),"/innovation"],[i?.title||"—"]],
  async load({id}){if(signedIn())return request("GET",`/ideas/${encodeURIComponent(id)}`);const i=state.ideas.find(x=>x.id===id);return i?{id,at:i.at,stage:"",mine:true,...i.fields,events:[],can:{edit:true,next:[]}}:null;},
  view({id},i){
    if(!i)return missing();open=i;const s=STAGES();
    return `<div class="page read">${pageHead(esc(i.title),`${dateText(i.at)}${i.author?` · ${esc(i.author)}`:""}`,{above:`<div>${i.stage?tag(...s[i.stage]):tag(T("On this device","على هذا الجهاز"),"line")}</div>`})}
    <dl class="stack l">${FIELDS().filter(([k])=>i[k]).map(([k,label])=>`<div><dt class="label">${label}</dt><dd class="pre prose">${esc(i[k])}</dd></div>`).join("")}</dl>
    <div class="grid two"><section class="card"><h2 style="font-size:var(--t-card)">${T("Estimate","التقدير")}</h2><dl class="stack s small"><div><dt class="hint">${T("Effort","الجهد")}</dt><dd>${EFFORT()[i.effort]||"—"}</dd></div><div><dt class="hint">${T("Hours saved per month","الساعات الموفرة شهريًا")}</dt><dd>${i.saving?number(i.saving):"—"}</dd></div></dl><p class="hint">${T("Before the test. Not proven.","قبل التجربة، وغير مثبت.")}</p></section>
    <section class="card"><h2 style="font-size:var(--t-card)">${T("Measured result","النتيجة المقاسة")}</h2>${i.measured?`<p class="pre">${esc(i.measured)}</p>${i.measuredHours!==null&&i.measuredHours!==undefined?`<p class="small"><b>${number(i.measuredHours)}</b> ${T("hours per month, measured","ساعة شهريًا، مقاسة")}</p>`:""}`:`<p class="soft small">${T("Nothing measured yet. It is filled in after a pilot.","لا قياس بعد. يُملأ بعد التجربة.")}</p>`}</section></div>
    ${i.owner?`<p><b>${T("Owner of the next step","المسؤول عن الخطوة التالية")}:</b> ${esc(i.owner)}</p>`:""}
    <div class="actions no-print">${i.can.edit?linkButton(`/innovation?new=1&edit=${i.id}`,T("Edit","تعديل"),{icon:"pencil"}):""}${i.can.next.length?button(T("Change the stage","غيّر المرحلة"),{action:"idea-move",variant:"primary"}):""}${button(T("Print","طباعة"),{action:"print",icon:"printer"})}${i.stage?"":`${button(T("Download","تنزيل"),{action:"idea-download",icon:"download"})}${button(T("Delete","حذف"),{action:"idea-delete",variant:"quiet"})}`}</div>
    ${i.stage?section(T("Discussion and history","النقاش والسجل"),`<ul class="stack">${i.events.map(e=>`<li class="card"><p class="tiny muted">${esc(e.by)} · ${dateText(e.at)}${e.stage?` · ${s[e.stage][0]}`:""}</p>${e.note?`<p class="pre">${esc(e.note)}</p>`:""}</li>`).join("")||`<li class="soft">${T("No comments yet.","لا توجد تعليقات بعد.")}</li>`}</ul><form class="stack" data-form="idea-comment" style="margin-block-start:var(--s5)" novalidate>${field({id:"ic-text",label:T("Add a comment or answer","أضف تعليقًا أو إجابة"),control:textarea({id:"ic-text",rows:3,max:2000})})}<div>${button(T("Send","إرسال"),{type:"submit"})}</div></form>`):""}</div>`;
  }
};
const val=id=>document.getElementById(id)?.value.trim()||"";
on({
  "click idea-move":()=>openDialog({title:T("Change the stage","غيّر المرحلة"),body:`<form class="form" id="move-form" data-form="idea-move" novalidate>${field({id:"mv-stage",label:T("New stage","المرحلة الجديدة"),control:select({id:"mv-stage",options:open.can.next.map(k=>[k,STAGES()[k][0]]),attrs:'data-change="idea-stage-pick"'})})}${field({id:"mv-note",label:T("Reason or question for the author","السبب أو سؤال لصاحب الفكرة"),control:textarea({id:"mv-note",rows:3,max:2000})})}${field({id:"mv-owner",label:T("Owner of the next step","المسؤول عن الخطوة التالية"),optional:true,control:input({id:"mv-owner",value:open.owner||"",attrs:'maxlength="120"'})})}<div id="mv-measured"${open.can.next[0]==="implemented"?"":" hidden"}><div class="form">${field({id:"mv-result",label:T("Measured result","النتيجة المقاسة"),hint:T("How was it measured, and compared with what?","كيف قيست؟ وبماذا قورنت؟"),control:textarea({id:"mv-result",value:open.measured||"",rows:3,max:2000,hint:true})})}${field({id:"mv-hours",label:T("Hours saved per month (measured)","الساعات الموفرة شهريًا (مقاسة)"),optional:true,control:input({id:"mv-hours",type:"number",value:open.measuredHours??"",attrs:'min="0" max="10000"'})})}</div></div></form>`,foot:`<button class="btn primary" type="submit" form="move-form">${T("Save","حفظ")}</button>`}),
  "change idea-stage-pick":el=>{document.getElementById("mv-measured").hidden=el.value!=="implemented";},
  "submit idea-move":async()=>{
    const stage=val("mv-stage"),note=val("mv-note");if(!fieldError("mv-note",["info","declined"].includes(stage)&&note.length<10?T("Tell the author why, in at least 10 characters.","وضّح السبب لصاحب الفكرة في 10 أحرف على الأقل."):"")|!fieldError("mv-result",stage==="implemented"&&val("mv-result").length<10?T("Describe the measured result, or write that it was not measured.","صف النتيجة المقاسة أو اكتب أنها لم تُقس."):""))return;
    await request("POST",`/ideas/${open.id}/stage`,{stage,note,owner:val("mv-owner"),...(stage==="implemented"?{measured:val("mv-result"),measuredHours:val("mv-hours")===""?null:Number(val("mv-hours"))}:{})});closeDialog();toast(T("Stage changed. The author gets a notice.","تغيّرت المرحلة ووصل إشعار لصاحب الفكرة."));return refresh();
  },
  "submit idea-comment":async()=>{const text=val("ic-text");if(!fieldError("ic-text",text.length<3?T("Write a comment.","اكتب تعليقًا."):""))return;await request("POST",`/ideas/${open.id}/comments`,{text});return refresh({fields:false});},
  "click idea-download":()=>downloadFile(`${safeFilename(open.title)||"idea"}.txt`,`${open.title}\n${dateText(open.at)}\n\n${FIELDS().map(([k,l])=>`${l}\n${open[k]||"—"}`).join("\n\n")}\n\n${T("Effort","الجهد")}: ${EFFORT()[open.effort]||"—"}\n${T("Hours saved per month (estimate)","الساعات الموفرة شهريًا (تقدير)")}: ${open.saving||"—"}\n`),
  "click idea-delete":async()=>{if(!await confirmDialog({title:T("Delete this idea?","حذف هذه الفكرة؟"),text:esc(open.title),confirm:T("Delete","حذف"),danger:true}))return;state.ideas=state.ideas.filter(i=>i.id!==open.id);persist();navigate("/innovation");}
});
