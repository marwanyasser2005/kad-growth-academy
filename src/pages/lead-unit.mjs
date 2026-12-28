// One unit of KAD LEAD at one level: check, learn, decide, practise, template, use at work, look back.
import {shuffled} from "../core/assess.mjs";
import {esc,today} from "../core/dom.mjs";
import {writeDraft} from "../core/drafts.mjs";
import {leadLevel,leadUnit,loadFile} from "../core/content.mjs";
import {on,refresh} from "../core/kit.mjs";
import {followUps,unitKey,unitProgress,unitSteps,unitWork} from "../core/lead.mjs";
import {gradeCheck} from "../core/learning.mjs";
import {T,addActivity,dateText,nMinutes,nQuestions,number,outOf,persist,state,tr} from "../core/store.mjs";
import {enqueue,flushQueue,signedIn} from "../core/team.mjs";
import {hueStyle} from "../ui/hues.mjs";
import {icon} from "../ui/icons.mjs";
import {alert,bar,button,check,confirmDialog,copyText,field,fieldError,input,linkButton,pageHead,section,tag,textarea,ticks,toast} from "../ui/components.mjs";
import {approvalTag} from "../ui/approval.mjs";
import {rubricResult} from "../core/rubric.mjs";
import {rubricBox} from "../ui/rubric.mjs";
import {missing} from "./missing.mjs";
const OWNER=2,APPLY_MIN=80,EXERCISE_MIN=60;let open=null;
const work=()=>unitWork(open.level.id,open.unit.id),save=(w,soon=false)=>writeDraft(unitKey(open.level.id,open.unit.id),w,{soon});
const LABEL=()=>[T("Costly","مكلف"),T("Workable","مقبول"),T("Recommended","الأفضل هنا")],ICON=["circle-x","circle-alert","circle-check"];
const step=(n,id,title,done,body,text="")=>`<section class="section lead-step${done?" is-done":""}" id="ls-${id}"><header><h2><span class="step-n">${done?icon("check"):number(n)}</span>${title}</h2>${text?`<p>${text}</p>`:""}</header>${body}</section>`;
function diagnostic(u,w){
  return `<form class="card form" data-form="lead-check" novalidate>${u.check.map((q,i)=>{const r=w.checked?.items.find(x=>x.id===q.id);return `<fieldset class="stack s" id="lq-${q.id}"><legend class="label">${number(i+1)}. ${esc(tr(q.prompt))}</legend>${q.options.map(o=>`<label class="option"><input type="radio" name="lc-${q.id}" value="${o.id}" data-change="lead-answer" data-q="${q.id}"${w.answers[q.id]===o.id?" checked":""}${w.checked?" disabled":""}><span>${esc(tr(o.text))}</span></label>`).join("")}${r?`<div class="outcome p${r.correct?2:0}">${icon(r.correct?"circle-check":"circle-x")}<p>${esc(tr(r.why))}</p></div>`:""}</fieldset>`;}).join("")}<div class="actions">${w.checked?button(T("Answer again","أجب مجددًا"),{action:"lead-again",small:true,variant:"quiet",icon:"rotate-ccw"}):button(T("Check my answers","راجع إجاباتي"),{type:"submit",variant:"primary"})}</div></form>`;
}
function decision(d,w,key){
  const order=shuffled(d.choices.map((c,i)=>i),key),chosen=w.choice;
  if(chosen===null)return `<div class="turn now"><h3 style="font-size:var(--t-card)">${esc(tr(d.text))}</h3>${order.map((i,n)=>`<button type="button" class="choice" data-action="lead-choose" data-value="${i}"><span class="key" aria-hidden="true">${"ABCD"[n]}</span><span>${esc(tr(d.choices[i].text))}</span>${icon("chevron-right","s")}</button>`).join("")}</div>`;
  return `<div class="stack"><p class="soft">${esc(tr(d.text))}</p>${order.map(i=>{const c=d.choices[i];return `<div class="outcome p${c.points}">${icon(ICON[c.points])}<div class="stack s"><p><b>${LABEL()[c.points]}.</b> ${esc(tr(c.text))} ${i===chosen?tag(T("Your choice","اختيارك"),"a"):""}</p><p class="soft">${esc(tr(c.feedback))}</p></div></div>`;}).join("")}<div>${button(T("Decide again","قرر مجددًا"),{action:"lead-rechoose",small:true,variant:"quiet",icon:"rotate-ccw"})}</div></div>`;
}
function applySection(l,part,w){
  const written=w.apply.text.trim().length>=APPLY_MIN,ref=`lead:${l.id}.${open.unit.id}`;
  return `<div class="card form"><p><b>${esc(tr(part.apply))}</b></p>${field({id:"la-text",label:T("What did you do, and what happened?","ماذا فعلت وماذا حدث؟"),hint:T(`At least ${number(APPLY_MIN)} characters. Describe the situation without names of clients, projects or people.`,`${number(APPLY_MIN)} حرفًا على الأقل. صف الموقف دون أسماء عملاء أو مشروعات أو أشخاص.`),control:textarea({id:"la-text",value:w.apply.text,rows:4,max:4000,hint:true,attrs:'data-input="lead-apply"'})})}
  <div class="form-grid">${field({id:"la-at",label:T("Date","التاريخ"),control:input({id:"la-at",type:"date",value:w.apply.at||today(),attrs:`max="${today()}"`})})}</div>
  <div class="actions">${button(written?T("Save changes","احفظ التعديلات"):T("Save my application","احفظ التطبيق"),{action:"lead-save-apply",variant:"primary",icon:"save"})}${written&&signedIn()?linkButton(`/team/evidence?new=${encodeURIComponent(ref)}`,T("Share for review","شارك للمراجعة"),{icon:"send"}):""}</div>
  ${written?"":`<div class="no-chance">${check({id:"la-none",label:T("I have had no opportunity to use it yet. This is not a failure.","لم تتح لي فرصة استخدامه بعد. وهذا ليس إخفاقًا."),checked:Boolean(w.apply.none),attrs:'data-change="lead-none"'})}</div>`}
  ${signedIn()?"":`<p class="hint">${icon("lock","s")} ${T("Your own practice, kept on this device. It is not an approval by a manager.","ممارسة ذاتية محفوظة على هذا الجهاز. وليست اعتمادًا من مدير.")}</p>`}</div>`;
}
function looks(u,w){
  const list=followUps(w);if(!list.length)return `<p class="soft">${T("The three dates appear when you save your application.","تظهر المواعيد الثلاثة عند حفظ التطبيق.")}</p>`;
  return `<ol class="stack">${list.map(f=>`<li class="card stack s"><div class="card-head" style="margin:0"><h3>${T(`Day ${number(f.day)}`,`اليوم ${number(f.day)}`)}</h3>${tag(`${f.state==="done"?T("Done","تم"):f.state==="none"?T("No opportunity","لا فرصة"):f.state==="due"?T("Due","حان الموعد"):T("Later","لاحقًا")} · ${dateText(f.at||f.due)}`,{done:"ok",none:"line",due:"warn",later:"line"}[f.state])}</div><p>${esc(tr(u.follow[f.i]))}</p>${f.state==="due"?`${field({id:`lf-${f.day}`,label:T("Your answer","إجابتك"),control:textarea({id:`lf-${f.day}`,rows:3,max:2000})})}<div class="actions">${button(T("Save","احفظ"),{action:"lead-follow",small:true,variant:"primary",attrs:`data-day="${f.day}"`})}${button(T("I had no opportunity","لم تتح لي فرصة"),{action:"lead-follow-none",small:true,variant:"quiet",attrs:`data-day="${f.day}"`})}</div>`:f.text?`<p class="pre soft">${esc(f.text)}</p>`:""}</li>`).join("")}</ol>`;
}
export const page={
  details:true,title:p=>tr(leadUnit(p.unit)?.title)||T("Not found","غير موجود"),crumbs:p=>[["KAD LEAD","/lead"],[tr(leadLevel(p.level)?.title)||"—",`/lead/${p.level}`],[tr(leadUnit(p.unit)?.title)||"—"]],
  async load({level,unit}){if(!leadLevel(level)||!leadUnit(unit))return null;const file=await loadFile("lead.json");return {level:file.levels.find(l=>l.id===level),unit:file.units.find(u=>u.id===unit)};},
  view({level,unit},data){
    if(!data)return missing();open=data;const {level:l,unit:u}=data,part=l.units[unit],w=work(),done=Object.fromEntries(unitSteps(w)),p=unitProgress(level,unit),filled=u.fields.map(f=>[tr(f.label),(w.fields[f.id]||"").trim()]);
    return `<div class="page read hue lead-unit" style="${hueStyle("lead")}">${pageHead(esc(tr(u.title)),esc(tr(u.summary)),{above:`<div class="chips"><span class="tag a">${icon(l.icon)}${esc(tr(l.title))}</span><span class="tag line">${nMinutes(u.lesson+u.exercise)}</span>${approvalTag("lead",level)}</div>`})}
    <div class="progress-line">${bar(p.done/p.total*100,T("Steps done","الخطوات المكتملة"))}<span>${outOf(p.done,p.total)}</span></div>
    ${step(1,"check",T("Where do you stand?","أين تقف الآن؟"),done.check,diagnostic(u,w),T(`${nQuestions(u.check.length)} before you learn. A wrong answer costs nothing.`,`${nQuestions(u.check.length)} قبل التعلم. والإجابة الخاطئة لا تكلف شيئًا.`))}
    <section class="section" id="ls-learn"><header><h2>${T("The idea in five steps","الفكرة في خمس خطوات")}</h2></header><p class="soft">${T("After this unit you can","بعد هذه الوحدة تستطيع")}:</p>${ticks(u.goals,"target")}<ol class="lead-ideas">${u.learn.map((x,i)=>`<li class="card"><span class="step-n">${number(i+1)}</span><div><h3>${esc(tr(x.title))}</h3><p>${esc(tr(x.text))}</p></div></li>`).join("")}</ol>
      <h3>${T("At your level","في مستواك")}</h3><section class="case"><p>${esc(tr(part.context))}</p></section><div class="grid two"><div class="sample"><h3>${icon("circle-x")}${T("Usual","المعتاد")}</h3><p>${esc(tr(part.weak))}</p></div><div class="sample good"><h3>${icon("circle-check")}${T("Clear","الواضح")}</h3><p>${esc(tr(part.strong))}</p></div></div>
      <h3>${T("Common mistakes","أخطاء شائعة")}</h3>${ticks(u.mistakes,"circle-x","x")}</section>
    ${step(2,"decide",T("Your decision","قرارك"),done.decide,decision(part.decision,w,`${level}.${unit}`))}
    ${step(3,"exercise",T("Write it yourself","اكتبها بنفسك"),done.exercise,`<div class="card form">${field({id:"le-text",label:esc(tr(part.task)),control:textarea({id:"le-text",value:w.exercise,rows:5,max:4000,attrs:'data-input="lead-exercise"'})})}<div>${button(T("Compare with an example","قارن بمثال"),{action:"lead-model",icon:"eye"})}</div>${w.seen?`<div class="sample good"><h3>${icon("circle-check")}${T("One good version","نسخة جيدة")}</h3><p>${esc(tr(part.model))}</p></div>`:""}</div>`)}
    ${step(4,"template",T("Your template","نموذجك"),done.template,`<div class="card form">${u.fields.map(f=>field({id:`lt-${f.id}`,label:esc(tr(f.label)),control:textarea({id:`lt-${f.id}`,value:w.fields[f.id]||"",rows:2,max:1500,attrs:`placeholder="${esc(tr(f.sample))}" data-input="lead-field" data-id="${f.id}"`})})).join("")}<div class="actions">${button(T("Copy as text","انسخ كنص"),{action:"lead-copy",icon:"copy"})}${button(T("Print","اطبع"),{action:"print",icon:"printer"})}</div></div>`,T("Fill in at least four fields for a real task. The grey text is an example.","املأ أربع خانات على الأقل لمهمة حقيقية. النص الرمادي مثال."))}
    <div class="print-only"><h2>${esc(tr(u.title))}</h2><dl>${filled.map(([a,b])=>`<dt>${esc(a)}</dt><dd>${esc(b)||"................"}</dd>`).join("")}</dl></div>
    ${step(5,"apply",T("Use it at work","استخدمه في العمل"),done.apply,applySection(l,part,w))}
    ${step(6,"rubric",T("Look at your result","انظر إلى نتيجتك"),done.rubric,`<div class="card">${rubricBox({items:u.rubric,checked:w.rubric,id:"lead-rubric",must:[OWNER],title:T("Which points did your real handover contain?","أي النقاط تضمنها تسليمك الحقيقي؟")})}</div>`,T("Three of four points, and the decision owner always. In Team mode a reviewer uses the same list.","ثلاث نقاط من أربع، وصاحب القرار دائمًا. وفي وضع الفريق يستخدم المراجع القائمة نفسها."))}
    <section class="section" id="ls-follow"><header><h2>${T("Look back after 30, 60 and 90 days","راجع بعد 30 و60 و90 يومًا")}</h2><p>${T("A habit shows in time, not in a test.","العادة تظهر مع الوقت لا في اختبار.")}</p></header>${looks(u,w)}</section>
    ${p.complete?alert("ok",T("Unit finished","اكتملت الوحدة"),signedIn()?T("Share your application for review if you want it to count for a skill.","شارك تطبيقك للمراجعة إذا أردت أن يُحسب لمهارة."):T("This is your own practice record. Only a reviewer can verify a skill.","هذا سجل ممارستك الذاتية. التحقق من المهارة يكون عن طريق مراجع فقط."),{actions:linkButton("/lead",T("Back to KAD LEAD","العودة إلى KAD LEAD"))}):""}</div>`;
  },
  after(p,data){const at=new URLSearchParams(location.hash.split("?")[1]||"").get("at");if(data&&at)document.getElementById(`ls-${at}`)?.scrollIntoView();}
};
function finished(before,w){
  const now=unitSteps(w).every(([,d])=>d),id=unitKey(open.level.id,open.unit.id);
  if(now&&!before&&!state.activities[id]?.done){state.activities[id]={done:true,at:new Date().toISOString(),right:w.checked?.right||0,total:open.unit.check.length};addActivity("simulation",Math.min(30,open.unit.lesson+open.unit.exercise));persist();if(signedIn()&&enqueue("practice",id,{answers:w.answers,complete:true}))flushQueue().catch(()=>{});}
}
const change=fn=>{const w=work(),before=unitSteps(w).every(([,d])=>d);fn(w);save(w);finished(before,w);};
on({
  "change lead-answer":el=>{const w=work();w.answers[el.dataset.q]=el.value;save(w);},
  "submit lead-check":async()=>{const w=work();if(open.unit.check.some(q=>!w.answers[q.id])){toast(T("Answer all questions first.","أجب عن كل الأسئلة أولًا."));return;}const r=await gradeCheck(open.unit.check,w.answers,"keys/lead.json");change(x=>{x.checked={at:new Date().toISOString(),right:r.items.filter(i=>i.correct).length,items:r.items.map(({id,correct,why})=>({id,correct,why}))};});return refresh({focus:"#ls-check h2"});},
  "click lead-again":()=>{const w=work();w.checked=null;w.answers={};save(w);return refresh({fields:false});},
  "click lead-choose":el=>{change(w=>{w.choice=Number(el.dataset.value);});return refresh({focus:"#ls-decide h2"});},"click lead-rechoose":()=>{const w=work();w.choice=null;save(w);return refresh({focus:"#ls-decide h2"});},
  "input lead-exercise":el=>{const w=work();w.exercise=el.value.slice(0,4000);save(w,true);},
  "click lead-model":()=>{const w=work();if(w.exercise.trim().length<EXERCISE_MIN){toast(T("Write your own version first, two or three sentences.","اكتب نسختك أولًا، جملتين أو ثلاثًا."));document.getElementById("le-text")?.focus();return;}change(x=>{x.seen=true;});return refresh();},
  "input lead-field":el=>{const w=work();w.fields[el.dataset.id]=el.value.slice(0,1500);save(w,true);},
  "click lead-copy":()=>{const w=work();return copyText(open.unit.fields.map(f=>`${tr(f.label)}\n${(w.fields[f.id]||"").trim()||"—"}`).join("\n\n"));},
  "input lead-apply":el=>{const w=work();w.apply.text=el.value.slice(0,4000);if(w.apply.text.trim().length>=APPLY_MIN&&!w.apply.at)w.apply.at=today();save(w,true);},
  "change lead-none":el=>{const w=work();w.apply.none=el.checked?new Date().toISOString():"";save(w);return refresh();},
  "click lead-save-apply":()=>{const text=document.getElementById("la-text").value.trim(),at=document.getElementById("la-at").value||today();if(!fieldError("la-text",text.length<APPLY_MIN?T(`Write at least ${number(APPLY_MIN)} characters.`,`اكتب ${number(APPLY_MIN)} حرفًا على الأقل.`):"")|!fieldError("la-at",at>today()?T("Choose a day that has passed.","اختر يومًا قد مضى."):""))return;change(w=>{w.apply={text,at,none:""};});toast(T("Saved. The first look back is in 30 days.","تم الحفظ. أول مراجعة بعد 30 يومًا."));return refresh();},
  "change lead-rubric":el=>{change(w=>{w.rubric[Number(el.dataset.i)]=el.checked;});const r=rubricResult(work().rubric,[OWNER]);if(r.passed&&work().apply.text.trim().length<APPLY_MIN)toast(T("Save your application first, then it counts.","احفظ تطبيقك أولًا حتى يُحسب."));return refresh();},
  "click lead-follow":el=>{const day=el.dataset.day,text=document.getElementById(`lf-${day}`).value.trim();if(!fieldError(`lf-${day}`,text.length<20?T("Write one or two sentences.","اكتب جملة أو جملتين."):""))return;const w=work();w.follow[day]={at:today(),text:text.slice(0,2000)};save(w);toast(T("Saved.","تم الحفظ."));return refresh();},
  "click lead-follow-none":async el=>{if(!await confirmDialog({title:T("No opportunity in this time?","لم تتح فرصة خلال هذه المدة؟"),text:T("It is recorded as such and does not count against you.","يُسجل كذلك ولا يُحسب ضدك."),confirm:T("Record it","سجّله")}))return;const w=work();w.follow[el.dataset.day]={at:today(),none:true};save(w);return refresh();}
});
