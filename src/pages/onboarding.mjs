import {addDays,esc,localDay,today} from "../core/dom.mjs";
import {details,lessonCard} from "../core/content.mjs";
import {on,refresh} from "../core/kit.mjs";
import {T,dateText,isDone,number,persist,state,tr} from "../core/store.mjs";
import {can,request,signedIn,team} from "../core/team.mjs";
import {icon} from "../ui/icons.mjs";
import {alert,bar,button,closeDialog,confirmDialog,empty,external,field,fieldError,input,linkButton,openDialog,pageHead,section,select,tag,textarea,toast} from "../ui/components.mjs";
import {planTabs} from "./plan.mjs";

export const KINDS=()=>({self:[T("You","أنت"),"user"],mentor:[T("With your mentor","مع مرشدك"),"messages-square"],manager:[T("With your manager","مع مديرك"),"users"],company:[T("Company","الشركة"),"building-2"]});
const phaseStart=[0,1,7,30,90];
const journeyOf=id=>details.journeys.find(j=>j.id===id);
// record: {done:{taskId:{at,by}}, started}. Lessons count as done when they are completed.
export function journeyView(journey,{done,start,owner="self",allowed=()=>true,action="onb-task",id=""}){
  const tasks=journey.phases.flatMap(p=>p.tasks),finished=t=>Boolean(done[t.id])||(owner==="self"&&t.lesson&&isDone(t.lesson)),n=tasks.filter(finished).length;
  return `<div class="stack l"><div class="card stack"><div class="card-head" style="margin:0"><div><h2 style="font-size:var(--t-card)">${esc(tr(journey.title))}</h2><p class="small soft">${start?`${T("Started","بدأت")} ${dateText(start)}`:""}</p></div><span class="num">${number(n)} / ${number(tasks.length)}</span></div>${bar(n/tasks.length*100,tr(journey.title))}</div>
  ${journey.phases.map((p,i)=>section(esc(tr(p.title)),`<ul class="rows">${p.tasks.map(t=>{const ok=finished(t),[who,name]=KINDS()[t.kind];return `<li class="row lead"><label class="check" style="min-height:2.25rem;align-items:center"><input type="checkbox" data-change="${action}" data-id="${t.id}" data-ref="${id}"${ok?" checked":""}${allowed(t)&&!(t.lesson&&owner==="self"&&isDone(t.lesson))?"":" disabled"} aria-label="${esc(tr(t.text))}"></label><div class="row-main">${t.lesson?`<a class="row-title" href="#/lesson/${t.lesson}">${esc(tr(t.text))}</a>`:`<span class="row-title">${esc(tr(t.text))}</span>`}<span class="row-text">${icon(name,"s")} ${who}${done[t.id]?.at||typeof done[t.id]==="string"?` · ${dateText(done[t.id]?.at||done[t.id])}`:""}</span></div><div class="end">${t.lesson&&lessonCard(t.lesson)?tag(T("Lesson","درس"),"info"):""}</div></li>`;}).join("")}</ul>`,{text:start?`${T("from","من")} ${dateText(localDay(addDays(start,phaseStart[i]??0)))}`:""})).join("")}</div>`;
}
export const page={
  details:true,title:()=>T("Onboarding","التأهيل"),crumbs:()=>[[T("Development plan","خطة التطوير"),"/plan"],[T("Onboarding","التأهيل")]],
  async load(){return signedIn()?request("GET","/onboarding").catch(()=>null):null;},
  view(p,server){
    const company=team.company?.onboarding||{},own=server?.mine,journey=own?journeyOf(own.journey):journeyOf(state.onboarding.journey);
    const info=[["welcome",T("Welcome","ترحيب")],["contacts",T("Who to ask","من تسأل")],["hours",T("Working time and leave","مواعيد العمل والإجازات")],["systems",T("Systems and access","الأنظمة والصلاحيات")]].filter(([k])=>tr(company[k]));
    return `<div class="page">${pageHead(T("Onboarding","التأهيل"),T("Clear steps for the first weeks in a new role.","خطوات واضحة للأسابيع الأولى في دور جديد."))}<div>${planTabs("/onboarding")}<div class="stack l">
    ${info.length?section(T("From your company","من شركتك"),`<div class="grid two">${info.map(([k,title])=>`<div class="card"><h3>${title}</h3><p class="soft pre">${esc(tr(company[k]))}</p></div>`).join("")}</div>`):alert("",T("Company details are not filled in yet","لم تُضف تفاصيل الشركة بعد"),T("Working hours, contacts and internal policies come from HR. This academy does not invent them. The steps below fit most design offices.","مواعيد العمل وجهات الاتصال والسياسات الداخلية تأتي من الموارد البشرية، ولا تخترعها هذه الأكاديمية. والخطوات أدناه تناسب معظم مكاتب التصميم."))}
    ${server?.guiding?.length?section(T("People you support","من تساندهم"),`<div class="stack">${server.guiding.map(o=>`<details class="card disclosure" style="border:1px solid var(--line)"><summary><span>${esc(o.person)}<br><span class="tiny muted">${esc(tr(journeyOf(o.journey)?.title))} · ${o.role==="mentor"?T("you are the mentor","أنت المرشد"):T("you are the manager","أنت المدير")}</span></span>${icon("chevron-down")}</summary><div>${journeyView(journeyOf(o.journey),{done:o.done,start:o.start,owner:"other",id:o.id,action:"onb-team-task",allowed:t=>o.role==="manager"?["manager","company","mentor"].includes(t.kind):t.kind==="mentor"})}${checkins(o,true)}</div></details>`).join("")}</div>`):""}
    ${own&&journey?`${own.mentor||own.manager?`<div class="card facts">${own.manager?`<div><dt>${T("Manager","المدير")}</dt><dd>${esc(own.manager)}</dd></div>`:""}${own.mentor?`<div><dt>${T("Mentor","المرشد")}</dt><dd>${esc(own.mentor)}</dd></div>`:""}</div>`:""}${journeyView(journey,{done:own.done,start:own.start,id:own.id,action:"onb-team-task",allowed:t=>t.kind==="self"||t.kind==="mentor"})}${checkins(own,false)}`
    :journey?`${journeyView(journey,{done:state.onboarding.done,start:state.onboarding.startedAt})}<div>${button(T("Choose another journey","اختر رحلة أخرى"),{action:"onb-reset",variant:"quiet",small:true,icon:"rotate-ccw"})}</div>`
    :section(T("Choose the journey that fits you","اختر الرحلة المناسبة لك"),`<div class="pick">${details.journeys.map(j=>`<button type="button" data-action="onb-start" data-value="${j.id}"><b>${esc(tr(j.title))}</b><span class="small soft">${esc(tr(j.summary))}</span></button>`).join("")}</div>`)}
    </div></div></div>`;
  }
};
const checkins=(o,guide)=>section(T("Check-ins","جلسات المتابعة"),`${o.checkins.length?`<ul class="stack">${o.checkins.map(c=>`<li class="card"><p class="tiny muted">${esc(c.author)} · ${dateText(c.at)}</p><p class="pre">${esc(c.text)}</p></li>`).join("")}</ul>`:`<p class="soft small">${T("No check-in yet. A short talk each week keeps the start on track.","لا توجد متابعة بعد. حديث قصير كل أسبوع يحافظ على البداية.")}</p>`}<div class="actions" style="margin-block-start:var(--s4)">${button(guide?T("Add a check-in","أضف متابعة"):T("Add a question or comment","أضف سؤالًا أو تعليقًا"),{action:"onb-checkin",small:true,icon:"plus",attrs:`data-id="${o.id}"`})}</div>`,{level:3});
on({
  "click onb-start":el=>{state.onboarding={journey:el.dataset.value,startedAt:today(),done:{}};persist();return refresh({focus:"h2"});},
  "click onb-reset":async()=>{if(!await confirmDialog({title:T("Choose another journey?","اختيار رحلة أخرى؟"),text:T("Your marked steps of this journey will be cleared. Completed lessons stay.","ستُمسح الخطوات التي حددتها في هذه الرحلة. وتبقى الدروس المكتملة."),confirm:T("Continue","متابعة")}))return;state.onboarding={journey:"",startedAt:"",done:{}};persist();return refresh();},
  "change onb-task":el=>{const {id}=el.dataset;if(el.checked)state.onboarding.done[id]=new Date().toISOString();else delete state.onboarding.done[id];persist();return refresh();},
  "change onb-team-task":async el=>{try{await request("POST",`/onboarding/${el.dataset.ref}/tasks/${el.dataset.id}`,{done:el.checked});}catch(error){el.checked=!el.checked;throw error;}return refresh();},
  "click onb-checkin":el=>openDialog({title:T("Check-in","متابعة"),body:`<form class="form" id="checkin-form" data-form="onb-checkin" data-id="${el.dataset.id}" novalidate>${field({id:"ci-text",label:T("What works, what is missing, what is next?","ما الذي يسير جيدًا؟ وما الناقص؟ وما التالي؟"),hint:T("The new colleague, the mentor and the manager can read it.","يستطيع الزميل الجديد والمرشد والمدير قراءتها."),control:textarea({id:"ci-text",rows:5,max:2000,hint:true})})}</form>`,foot:`<button class="btn primary" type="submit" form="checkin-form">${T("Save","حفظ")}</button>`}),
  "submit onb-checkin":async form=>{const text=document.getElementById("ci-text").value.trim();if(!fieldError("ci-text",text.length<10?T("Write at least 10 characters.","اكتب 10 أحرف على الأقل."):""))return;await request("POST",`/onboarding/${form.dataset.id}/checkins`,{text});closeDialog();toast(T("Saved.","تم الحفظ."));return refresh();}
});
