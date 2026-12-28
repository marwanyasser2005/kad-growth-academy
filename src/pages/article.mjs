import {esc} from "../core/dom.mjs";
import {on,refresh} from "../core/kit.mjs";
import {lessonCard} from "../core/content.mjs";
import {shelf} from "../core/shelves.mjs";
import {T,dateText,isMarked,number,persist,remember,state,tr} from "../core/store.mjs";
import {request} from "../core/team.mjs";
import {icon} from "../ui/icons.mjs";
import {alert,button,closeDialog,confirmDialog,external,field,iconButton,linkButton,openDialog,pageHead,row,rows,section,tag,textarea,toast} from "../ui/components.mjs";
import {lessonRow} from "../ui/learning.mjs";
import {richText} from "../ui/rich.mjs";
import {CATEGORIES,STATUS} from "./knowledge.mjs";
let open=null;
export const page={
  team:true,title:(p,d)=>d?.article.title||T("Not found","غير موجود"),crumbs:(p,d)=>[[T("Knowledge hub","مركز المعرفة"),"/knowledge"],[d?.article.title||"—"]],
  load:({id})=>request("GET",`/knowledge/${encodeURIComponent(id)}`),
  view({id},{article:a,can,history,related=[],feedback:f}){
    open=a;const on=isMarked("article",id);
    return `<div class="page read">${pageHead(esc(a.title),esc(a.summary),{above:`<div class="actions"><span class="tag">${CATEGORIES()[a.category]}</span><a class="tag" href="#/knowledge/shelf/${a.section}">${esc(tr(shelf(a.section)?.title))}</a>${a.status!=="published"?tag(...STATUS()[a.status]):""}</div>`,actions:iconButton("bookmark",on?T("Remove from saved","إزالة من المحفوظات"):T("Save for later","حفظ لوقت لاحق"),{action:"article-mark",pressed:on,mark:true})})}
    <div class="card facts"><div><dt>${T("Owner","المسؤول")}</dt><dd>${esc(a.owner||a.author)}</dd></div><div><dt>${T("Version","الإصدار")}</dt><dd>${number(a.version)}</dd></div><div><dt>${T("Updated","آخر تحديث")}</dt><dd>${dateText(a.updatedAt)}</dd></div><div><dt>${T("Approved by","اعتمده")}</dt><dd>${esc(a.approvedBy||"—")}</dd></div><div><dt>${T("Review by","المراجعة قبل")}</dt><dd>${dateText(a.reviewAt)}</dd></div></div>
    ${a.reviewAt&&a.reviewAt<new Date().toISOString().slice(0,10)?alert("warn",T("The review date has passed","مر موعد المراجعة"),T("Check with the owner before you rely on this article.","راجع المسؤول قبل الاعتماد على هذا المقال.")):""}
    <article class="rich" dir="${a.language==="ar"?"rtl":"ltr"}" lang="${a.language}">${richText(a.body)}</article>
    ${a.links?.length?section(T("Links","روابط"),`<ul class="stack s">${a.links.map(l=>`<li>${external(l,`<bdi>${esc(l)}</bdi>`)}</li>`).join("")}</ul>`):""}${a.tags?.length?`<div class="chips">${a.tags.map(t=>`<a class="tag" href="#/search?q=${encodeURIComponent(t)}">${esc(t)}</a>`).join("")}</div>`:""}
    ${a.lesson&&lessonCard(a.lesson)?section(T("The lesson behind it","الدرس المرتبط"),rows([lessonRow(a.lesson,{showAcademy:true})])):""}${a.status==="published"||f.useful+f.not?`<section class="card stack s no-print"><h2 style="font-size:var(--t-card)">${T("Was this useful?","هل كان مفيدًا؟")}</h2><p class="small soft">${T(`Yes: ${number(f.useful)} · No: ${number(f.not)}`,`نعم: ${number(f.useful)} · لا: ${number(f.not)}`)}</p>${a.mine?"":`<div class="actions">${button(T("Yes","نعم"),{action:"article-useful",small:true,icon:"check",attrs:`data-value="1" aria-pressed="${f.mine?.useful===true}"`})}${button(T("Something is missing","ينقصه شيء"),{action:"article-lacks",small:true,attrs:`aria-pressed="${f.mine?.useful===false}"`})}</div>`}${f.texts.length?`<ul class="stack s small">${f.texts.map(t=>`<li>${esc(t)}</li>`).join("")}</ul>`:""}</section>`:""}
    ${related.length?section(T("Related articles","مقالات ذات صلة"),rows(related.map(r=>row({path:`/knowledge/article/${r.id}`,title:esc(r.title),text:esc(r.summary),mark:icon("file-text","s"),end:icon("chevron-right","s")})))):""}
    <div class="actions no-print">${can.edit?linkButton(`/knowledge/write/${a.id}`,T("Edit","تعديل"),{icon:"pencil"}):""}${can.next.map(s=>button({review:T("Send for review","أرسل للمراجعة"),approved:T("Approve","اعتماد"),published:T("Publish","نشر"),archived:T("Archive","أرشفة"),draft:T("Return to the author","أعده للكاتب")}[s],{action:"article-status",variant:["approved","published","review"].includes(s)?"primary":"",attrs:`data-value="${s}"`})).join("")}${button(T("Print","طباعة"),{action:"print",icon:"printer",variant:"quiet"})}</div>
    ${history?.length?section(T("History","السجل"),`<ul class="rows">${history.map(h=>`<li class="row"><div class="row-main"><span class="row-title">${h.version?`${T("Version","الإصدار")} ${number(h.version)}`:STATUS()[h.status]?.[0]||esc(h.status)}</span><span class="row-text">${dateText(h.at)} · ${esc(h.by)}${h.note?` · ${esc(h.note)}`:""}</span></div><div class="end">${h.version&&h.version!==a.version&&can.edit?button(T("Restore","استعادة"),{action:"article-restore",small:true,attrs:`data-value="${h.version}"`}):""}</div></li>`).join("")}</ul>`):""}</div>`;
  },after({id},d){if(d?.article.status==="published")remember("article",id,d.article.title);}
};
on({
  "click article-mark":()=>{const on=!isMarked("article",open.id);state.marks=on?[{type:"article",id:open.id,title:open.title.slice(0,300),at:new Date().toISOString()},...state.marks]:state.marks.filter(m=>!(m.type==="article"&&m.id===open.id));persist();toast(on?T("Saved. Find it in My learning.","تم الحفظ. تجده في «تعلمي»."):T("Removed from saved items.","أُزيل من المحفوظات."));return refresh();},
  "click article-useful":async()=>{await request("PUT",`/knowledge/${open.id}/feedback`,{useful:true});toast(T("Thank you.","شكرًا لك."));return refresh();},
  "click article-lacks":()=>openDialog({title:T("What is missing?","ما الذي ينقصه؟"),body:`<form class="form" id="lacks-form" data-form="article-lacks">${field({id:"lk-text",label:T("Your note","ملاحظتك"),hint:T("The author and the reviewers see the text without your name.","يرى الكاتب والمراجعون النص دون اسمك."),control:textarea({id:"lk-text",rows:3,max:1000,hint:true})})}</form>`,foot:`<button class="btn primary" type="submit" form="lacks-form">${T("Send","أرسل")}</button>`}),
  "submit article-lacks":async()=>{await request("PUT",`/knowledge/${open.id}/feedback`,{useful:false,text:document.getElementById("lk-text").value});closeDialog();toast(T("Thank you.","شكرًا لك."));return refresh();},
  "click article-status":el=>{
    const s=el.dataset.value;if(s==="draft"||s==="archived")return openDialog({title:s==="draft"?T("What should change?","ما الذي يجب تغييره؟"):T("Archive this article?","أرشفة هذا المقال؟"),body:`<form class="form" id="status-form" data-form="article-status" data-value="${s}">${field({id:"st-note",label:T("Note for the author","ملاحظة للكاتب"),control:textarea({id:"st-note",rows:4,max:1000})})}</form>`,foot:`<button class="btn primary" type="submit" form="status-form">${T("Continue","متابعة")}</button>`});
    return change(s,"");
  },
  "submit article-status":form=>{const note=document.getElementById("st-note").value;closeDialog();return change(form.dataset.value,note);},
  "click article-restore":async el=>{if(!await confirmDialog({title:T("Restore this version?","استعادة هذا الإصدار؟"),text:T("It becomes a new draft version. The newer versions stay in the history.","يصبح إصدارًا جديدًا كمسودة، وتبقى الإصدارات الأحدث في السجل."),confirm:T("Restore","استعادة")}))return;await request("POST",`/knowledge/${open.id}/restore`,{version:Number(el.dataset.value)});return refresh();}
});
async function change(status,note){await request("POST",`/knowledge/${open.id}/status`,{status,note});toast(T("Status changed.","تغيّرت الحالة."));return refresh();}
