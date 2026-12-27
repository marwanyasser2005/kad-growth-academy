import {esc} from "../core/dom.mjs";
import {catalog,lessonCard,skill} from "../core/content.mjs";
import {on,refresh,redraw} from "../core/kit.mjs";
import {SCALE} from "../core/skills.mjs";
import {T,dateText,number,tr} from "../core/store.mjs";
import {can,request} from "../core/team.mjs";
import {icon} from "../ui/icons.mjs";
import {button,chips,closeDialog,confirmDialog,empty,field,fieldError,linkButton,openDialog,pageHead,segments,select,tag,textarea,toast} from "../ui/components.mjs";
import {teamTabs} from "./team.mjs";
let items=[],mine=false,filter="waiting";
export const waiting=e=>!e.reviews.length||e.reviews[0].at<e.updatedAt;
export const page={
  team:true,details:true,title:()=>T("Evidence","الأدلة"),crumbs:(p,d)=>d?.mine?[[T("My learning","تعلمي"),"/learning"],[T("My evidence","أدلتي")]]:[[T("My team","فريقي"),"/team"],[T("Evidence","الأدلة")]],
  async load(p,query){mine=query.get("mine")==="1"||!can("team");const d=await request("GET",mine?"/evidence":"/team/evidence");items=d.items;return {mine};},
  view(){
    const open=items.filter(waiting),list=mine?items:filter==="waiting"?open:items.filter(e=>!waiting(e));
    return `<div class="page">${pageHead(mine?T("My evidence","أدلتي"):T("Evidence to review","أدلة للمراجعة"),mine?T("Work examples that you shared or prepared.","أمثلة عمل شاركتها أو جهزتها."):T("Look for a real result, not for nice words.","ابحث عن نتيجة حقيقية وليس عن كلمات جميلة."))}<div>${mine?"":teamTabs("/team/evidence",open.length)}<div class="stack l">${mine?"":chips([["waiting",`${T("Waiting","بانتظار المراجعة")} ${number(open.length)}`],["done",T("Reviewed","تمت مراجعتها")]],filter,"ev-filter")}
    ${list.length?list.map(card).join(""):empty("clipboard-check",mine?T("No evidence yet","لا توجد أدلة بعد"):filter==="waiting"?T("Nothing is waiting","لا يوجد ما ينتظر"):T("No reviews yet","لا توجد مراجعات بعد"),mine?T("Open a lesson that you applied at work and press “Share as evidence”.","افتح درسًا طبقته في عملك واضغط «شارك كدليل»."):T("When somebody in your team shares evidence, you get a notice.","عندما يشارك أحد من فريقك دليلًا يصلك إشعار."),mine?linkButton("/learning",T("My learning","تعلمي")):"")}</div></div></div>`;
  }
};
const part=(title,text)=>`<div><p class="small muted">${title}</p><p class="pre prose">${esc(text)}</p></div>`;
export const evidenceCard=(e,own,foot="",level=3)=>`<article class="card stack"><div class="card-head" style="margin:0"><div><h${level} style="font-size:var(--t-card)">${own?"":`${esc(e.name)}: `}<a href="#/lesson/${e.lesson}">${esc(tr(lessonCard(e.lesson)?.title||e.lesson))}</a></h${level}><p class="tiny muted">${dateText(e.updatedAt)}</p></div>${own&&!e.shared?tag(T("Private","خاص"),"line","lock"):e.reviews.length&&!waiting(e)?tag(e.reviews[0].decision==="acknowledged"?T("Accepted","مقبول"):T("One more step","خطوة إضافية"),e.reviews[0].decision==="acknowledged"?"ok":"warn"):tag(T("Waiting for review","بانتظار المراجعة"),"info")}</div>
  ${part(T("What was done","ما تم فعله"),e.summary)}${part(T("Result","النتيجة"),e.result)}${part(T("Next step","الخطوة التالية"),e.nextStep)}${e.link?`<p class="small">${icon("link","s")} <a href="${esc(e.link)}" target="_blank" rel="noopener noreferrer">${T("Open the document","افتح المستند")}</a> <span class="tiny muted"><bdi>${esc(new URL(e.link).hostname)}</bdi></span></p>`:""}
  ${e.reviews.map(r=>`<div class="why-line"><b>${esc(r.reviewer)}</b> <span class="tiny muted">${dateText(r.at)} · ${r.decision==="acknowledged"?T("accepted","قبول"):T("one more step","خطوة إضافية")}</span><p class="pre">${esc(r.comment)}</p></div>`).join("")}${foot}</article>`;
const card=e=>evidenceCard(e,mine,`<div class="actions">${mine?`${button(T("Edit","تعديل"),{action:"ev-edit",small:true,attrs:`data-id="${e.id}"`})}${button(T("Delete","حذف"),{action:"ev-delete",small:true,variant:"quiet",attrs:`data-id="${e.id}"`})}`:button(T("Review","راجع"),{action:"ev-review",small:true,variant:waiting(e)?"primary":"",attrs:`data-id="${e.id}"`})}</div>`,2);
const val=id=>document.getElementById(id)?.value||"";
on({
  "click ev-filter":el=>{filter=el.dataset.value;return redraw();},
  "click ev-edit":async el=>{const e=items.find(x=>x.id===el.dataset.id);(await import("./lesson.mjs")).evidenceDialog(e.lesson,e,e.id);},
  "click ev-delete":async el=>{if(!await confirmDialog({title:T("Delete this evidence?","حذف هذا الدليل؟"),text:T("Its reviews are deleted, too. A verified skill level stays.","تُحذف مراجعاته أيضًا، ويبقى مستوى المهارة المتحقق منه."),confirm:T("Delete","حذف"),danger:true}))return;await request("DELETE",`/evidence/${el.dataset.id}`);return refresh();},
  "click ev-review":el=>{
    const e=items.find(x=>x.id===el.dataset.id),own=lessonCard(e.lesson)?.skills||[];
    openDialog({title:T(`Review for ${esc(e.name)}`,`مراجعة لـ ${esc(e.name)}`),body:`<form class="form" id="rv-form" data-form="ev-review" data-id="${e.id}" novalidate><div class="stack s"><span class="label">${T("Decision","القرار")}</span>${segments({name:"rv-decision",label:T("Decision","القرار"),value:"acknowledged",options:[["acknowledged",T("Accept","قبول")],["revise",T("One more step","خطوة إضافية")]],attrs:'data-change="rv-decision"'})}</div>${field({id:"rv-comment",label:T("Your comment","تعليقك"),hint:T("Name one thing that worked and one next step.","اذكر شيئًا نجح وخطوة تالية واحدة."),control:textarea({id:"rv-comment",rows:4,max:2000,hint:true})})}
    <fieldset id="rv-skill-box" class="form"><legend class="label" style="margin-block-end:var(--s3)">${T("Does it show a skill level? (optional)","هل يثبت مستوى مهارة؟ (اختياري)")}</legend><div class="form-grid">${field({id:"rv-skill",label:T("Skill","المهارة"),control:select({id:"rv-skill",value:"",options:[["",T("No level","دون مستوى")],...[...own,...catalog.skills.map(s=>s.id).filter(s=>!own.includes(s))].map(s=>[s,esc(tr(skill(s)?.title))])]})})}${field({id:"rv-level",label:T("Observed level","المستوى الملاحظ"),control:select({id:"rv-level",value:2,options:SCALE.map(s=>[s.level,`${number(s.level)} · ${esc(tr(s.title))}`])})})}</div><p class="hint">${T("Record a level only if this work really shows it. It becomes a verified level.","سجّل مستوى فقط إذا كان هذا العمل يثبته فعلًا، فهو يصبح مستوى متحققًا منه.")}</p></fieldset></form>`,foot:`<button class="btn primary" type="submit" form="rv-form">${T("Send review","أرسل المراجعة")}</button>`});
  },
  "change rv-decision":el=>{document.getElementById("rv-skill-box").hidden=el.value==="revise";},
  "submit ev-review":async form=>{const comment=val("rv-comment").trim(),decision=form.querySelector('[name="rv-decision"]:checked').value;if(!fieldError("rv-comment",comment.length<10?T("Write at least 10 characters.","اكتب 10 أحرف على الأقل."):""))return;await request("POST",`/team/evidence/${form.dataset.id}/review`,{decision,comment,...(val("rv-skill")?{skill:val("rv-skill"),level:Number(val("rv-level"))}:{})});closeDialog();toast(T("Review sent.","أُرسلت المراجعة."));return refresh();}
});
