import {esc} from "../core/dom.mjs";
import {PASS_SCORE,UNIT_APPLICATION_MIN,calculateScore,shuffle,unitComplete} from "../core/engine.mjs";
import {T,department,getTrack,getUnit,nextUnit,number,persist,state,tr,unitProgressFor,upsertUnitProgress} from "../core/store.mjs";
import {enqueue,flushQueue,team} from "../core/team.mjs";
import {academyQuestions} from "../data/academy.mjs";
import {getDepartment} from "../data/departments.mjs";
import {extLink,notice,pill,routeLink,toast} from "../ui/components.mjs";
import {icon} from "../ui/icons.mjs";
import {notFoundPage} from "./info.mjs";

const REVEAL_AFTER=3;
const optionOrder=questions=>Object.fromEntries(questions.map(q=>[q.id,shuffle(q.options.map(o=>o.id))]));
const validOrder=(q,order)=>Array.isArray(order)&&order.length===q.options.length&&q.options.every(o=>order.includes(o.id));
export function unitDraft(id){
 const questions=academyQuestions[id],draft=((state.unitDrafts??={})[id]??={});
 draft.answers??={};draft.order??={};
 for(const q of questions)if(!validOrder(q,draft.order[q.id]))draft.order[q.id]=shuffle(q.options.map(o=>o.id));
 return draft;
}
const answered=(questions,answers)=>questions.filter(q=>q.options.some(o=>o.id===answers[q.id])).length;

// One question list for units and sector checks. "result" is null while the learner is answering.
export function questionList(questions,{answers,order={},result=null}){
 return questions.map((q,i)=>{
  const ids=validOrder(q,order[q.id])?order[q.id]:q.options.map(o=>o.id),chosen=answers[q.id],right=chosen===q.correctId;
  return `<fieldset class="unit-question"><legend><span>${String(i+1).padStart(2,"0")}</span>${esc(tr(q.prompt))}</legend><div class="quiz-options">${ids.map((id,position)=>{
   const option=q.options.find(o=>o.id===id),selected=chosen===id;
   let mark="",label="";
   if(result&&selected){mark=right?"correct-option":"wrong-option";label=right?T("Your answer, correct","إجابتك صحيحة"):T("Your answer, not correct","إجابتك غير صحيحة");}
   else if(result?.revealed&&id===q.correctId){mark="correct-option";label=T("Correct answer","الإجابة الصحيحة");}
   return `<label class="quiz-option ${mark} ${selected&&!result?"selected":""}"><input type="radio" name="${q.id}" value="${id}" ${selected?"checked":""} ${result?"disabled":""}><span class="option-letter" aria-hidden="true">${String.fromCharCode(65+position)}</span><span>${esc(tr(option.text))}</span>${label?`<span class="option-mark">${icon(mark==="correct-option"?"checkCircle":"close")}<span>${label}</span></span>`:""}</label>`;
  }).join("")}</div>${result?`<p class="answer-explanation ${right?"":"is-hint"}">${icon("info")}<span>${esc(tr(q.explanation))}</span></p>`:""}</fieldset>`;
 }).join("");
}
function quizStage(unit,progress){
 const questions=academyQuestions[unit.id],draft=unitDraft(unit.id),last=!draft.retrying&&progress.last?progress.last:null,attempts=progress.attempts?.length||0;
 if(last){
  const passed=last.percent>=PASS_SCORE,right=questions.filter(q=>last.answers[q.id]===q.correctId).length;
  return `<div class="unit-result ${passed?"pass":"retry"}" id="unit-result" tabindex="-1"><strong>${number(last.percent)}%</strong><div><h3>${passed?T("Knowledge check passed","اجتزت اختبار المعرفة"):T("Not yet. You are close to the idea.","ليس بعد، لكنك قريب من الفكرة.")}</h3><p>${T(`${right} of ${questions.length} correct.`,`${number(right)} من ${number(questions.length)} صحيحة.`)} ${passed?"":last.revealed?T("The correct answers are shown below.","الإجابات الصحيحة موضحة بالأسفل."):T("Read the notes under each question, then try again. Correct answers appear after three attempts.","اقرأ الملاحظة أسفل كل سؤال ثم حاول مجددًا. تظهر الإجابات الصحيحة بعد ثلاث محاولات.")}</p></div><button class="btn ${passed?"btn-outline":"btn-red"}" type="button" data-action="retry-unit-quiz" data-id="${unit.id}">${passed?T("Practice again","تدرّب مجددًا"):T("Try again","حاول مجددًا")}</button></div><div class="unit-questions">${questionList(questions,{answers:last.answers,order:last.order||{},result:last})}</div>`;
 }
 return `<form id="unit-quiz-form" data-id="${unit.id}" novalidate>${attempts?`<p class="small muted">${T("Best score so far","أفضل درجة حتى الآن")}: ${number(progress.bestScore||0)}% · ${T("Attempts","المحاولات")}: ${number(attempts)}</p>`:""}<div class="unit-questions">${questionList(questions,{answers:draft.answers,order:draft.order})}</div><div id="unit-quiz-error" class="form-error" role="alert"></div><div class="flow-submit"><div><strong id="unit-answered">${number(answered(questions,draft.answers))} / ${number(questions.length)}</strong><small>${T("Answers are kept if you leave and come back.","تُحفظ إجاباتك إذا غادرت ثم عدت.")}</small></div><button class="btn btn-red" type="submit">${T("Check my answers","راجع إجاباتي")}${icon("arrow","directional")}</button></div></form>`;
}
const lengthLabel=length=>`${number(length)} / ${number(UNIT_APPLICATION_MIN)} ${T("characters at least","حرفًا على الأقل")}`;
export function unitPage(id){
 const unit=getUnit(id);if(!unit)return notFoundPage();
 const track=getTrack(unit.trackId),progress=unitProgressFor(id),draft=unitDraft(id),dept=getDepartment(department());
 const readDone=Boolean(progress.readConfirmed),quizDone=(progress.bestScore||0)>=PASS_SCORE,applyDone=(progress.application||"").trim().length>=UNIT_APPLICATION_MIN,complete=unitComplete(progress);
 const application=draft.application??progress.application??"",unsaved=draft.application!==undefined&&draft.application.trim()!==(progress.application||"").trim(),next=nextUnit();
 const block=(kicker,title,body,cls="")=>`<section class="unit-block ${cls}"><div><div class="eyebrow">${kicker}</div><h3>${title}</h3>${body}</div></section>`;
 const stage=(href,index,label,done,note)=>`<a class="${done?"done":""}" href="#${href}" data-section="${href}"><span>${done?icon("check"):index}</span><b>${label}</b><small>${note}</small></a>`;
 return `<nav class="unit-breadcrumb" aria-label="${T("Breadcrumb","مسار الصفحة")}"><a href="#/academy">KAD ELEVATE</a><span aria-hidden="true">/</span><a href="#/academy/${track.id}">${track.code}</a><span aria-hidden="true">/</span><strong>${String(unit.number).padStart(2,"0")}</strong></nav>
 <section class="unit-hero track-${track.id}"><div><span class="eyebrow">KAD ${track.code} · ${unit.level} · ${number(unit.estimatedMinutes)} ${T("MIN","دقيقة")}</span><h1>${esc(tr(unit.title))}</h1><p>${esc(tr(unit.principle))}</p></div><div class="unit-status-ring ${complete?"complete":""}"><strong>${number(progress.bestScore||0)}<small>%</small></strong><span>${complete?T("Complete","مكتملة"):T("Best score","أفضل درجة")}</span></div></section>
 <nav class="unit-flow-nav" aria-label="${T("Unit steps","خطوات الوحدة")}">${stage("unit-learn","01",T("Learn","تعلّم"),readDone,readDone?T("Read","تمت القراءة"):T("Read and think","اقرأ وفكّر"))}${stage("unit-check","02",T("Check","اختبر"),quizDone,quizDone?T("Passed","تم الاجتياز"):T("5 situations","5 مواقف"))}${stage("unit-apply","03",T("Apply","طبّق"),applyDone,applyDone?T("Saved","محفوظ"):T("Use it at work","استخدمها في العمل"))}</nav>
 <section class="unit-stage" id="unit-learn"><div class="stage-heading"><span class="stage-index" aria-hidden="true">01</span><div><span class="eyebrow">${T("LEARN","تعلّم")}</span><h2>${T("Understand the idea in context.","افهم الفكرة داخل سياقها.")}</h2></div></div>
 <article class="unit-content">
 ${block(T("SITUATION","الموقف"),T("Where it goes wrong","أين تتعثر الأمور"),`<p>${esc(tr(unit.scenario))}</p>`,"scenario wide")}
 ${block(T("KEY IDEAS","أفكار أساسية"),T("What good looks like","كيف تبدو الممارسة الجيدة"),`<ul class="idea-list">${unit.ideas.map(x=>`<li>${esc(tr(x))}</li>`).join("")}</ul>`,"wide")}
 ${block(T("EXAMPLE","مثال"),T("Weak and strong","ضعيف وقوي"),`<div class="compare"><div class="compare-weak"><strong>${icon("close")}${T("Weak","ضعيف")}</strong><p>${esc(tr(unit.weak))}</p></div><div class="compare-strong"><strong>${icon("check")}${T("Strong","قوي")}</strong><p>${esc(tr(unit.strong))}</p></div></div>`,"wide")}
 ${block(T("HOW TO","كيف تنفذها"),T("Four steps","أربع خطوات"),`<ol class="step-list">${unit.steps.map(x=>`<li>${esc(tr(x))}</li>`).join("")}</ol>`,"wide")}
 ${block(T("COMMON TRAP","خطأ شائع"),T("What to watch for","ما الذي تنتبه إليه"),`<p>${esc(tr(unit.mistake))}</p>`,"mistake")}
 ${block(T("YOUR MISSION","مهمتك"),T("Try this at work","جرّب هذا في العمل"),`<p>${esc(tr(unit.mission))}</p>${dept?`<p class="lens"><strong>${esc(tr(dept.title))}:</strong> ${esc(tr(dept.lens[track.id]))}</p>`:`<p class="lens"><a href="#/plan">${T("Choose your department to see a tip for your work.","اختر قسمك لتظهر لك نصيحة تناسب عملك.")}</a></p>`}`,"mission")}
 </article>
 ${unit.youtubeId?`<details class="unit-video-details"><summary>${icon("play")}${T("Optional video from","فيديو اختياري من")} ${esc(unit.videoSource)}</summary><div class="unit-video"><div class="video-container"><div id="unit-video-mount" class="video-consent"><div class="consent-content"><p>${T("Opens the official YouTube player. It never affects your progress.","يفتح مشغل يوتيوب الرسمي ولا يؤثر أبدًا في تقدمك.")}</p><button class="btn btn-white" type="button" data-action="load-unit-video" data-video="${esc(unit.youtubeId)}" data-title="${esc(tr(unit.title))}">${T("Load video","تحميل الفيديو")}${icon("play")}</button></div></div></div><div class="video-toolbar">${extLink(`https://www.youtube.com/watch?v=${unit.youtubeId}`,T("Open on YouTube","افتح على يوتيوب"))}</div></div></details>`:""}
 <label class="read-confirm"><input type="checkbox" id="unit-read" data-id="${unit.id}" ${readDone?"checked":""}><span>${T("I read this and thought about where it applies in my work.","قرأت هذا وفكرت أين ينطبق في عملي.")}</span></label></section>
 <section class="unit-stage assessment-stage" id="unit-check"><div class="stage-heading"><span class="stage-index" aria-hidden="true">02</span><div><span class="eyebrow">${T("CHECK","اختبر")}</span><h2>${T("Five situations. What would you do?","خمسة مواقف. ماذا ستفعل؟")}</h2><p>${T("Choose the best response. The order of options changes on every attempt.","اختر أفضل استجابة. يتغير ترتيب الاختيارات في كل محاولة.")}</p></div><div class="stage-meta">${pill(T("80% to pass","80% للنجاح"),"accent")}</div></div>${quizStage(unit,progress)}</section>
 <section class="unit-stage application-stage" id="unit-apply"><div class="stage-heading"><span class="stage-index" aria-hidden="true">03</span><div><span class="eyebrow">${T("APPLY","طبّق")}</span><h2>${T("What did you try at work?","ماذا جرّبت في العمل؟")}</h2><p>${T("Write what you did, what happened, and what you will change next time.","اكتب ما فعلته وما حدث وما الذي ستغيره في المرة القادمة.")}</p></div></div>
 <form id="unit-application-form" data-id="${unit.id}" novalidate><label class="application-field" for="unit-application"><span>${T("My application","تطبيقي")}</span><small>${T("Leave out client names and confidential details.","لا تكتب أسماء العملاء أو أي تفاصيل سرية.")}</small></label><textarea id="unit-application" name="application" data-id="${unit.id}" rows="6" maxlength="4000" aria-describedby="application-status">${esc(application)}</textarea><div class="field-footer" id="application-status"><span id="application-length">${lengthLabel(application.trim().length)}</span><span id="application-state">${unsaved?T("Draft kept on this device","مسودة محفوظة على هذا الجهاز"):applyDone?T("Saved","محفوظ"):""}</span></div><div id="unit-application-error" class="form-error" role="alert"></div><div class="flow-submit"><div><strong>${team.user?T("Saved to your team account","يُحفظ في حساب الفريق"):T("Saved on this device","يُحفظ على هذا الجهاز")}</strong><small>${team.user?T("Your manager sees this only if you share it.","لا يراه مديرك إلا إذا شاركته."):T("Export a backup from Settings.","يمكنك تصدير نسخة من الإعدادات.")}</small></div><button class="btn btn-red" type="submit">${applyDone?T("Update application","حدّث التطبيق"):T("Save application","احفظ التطبيق")}</button></div></form>
 ${team.user&&applyDone?`<div class="share-row">${icon("users")}<p>${T("Want feedback from your manager?","هل تريد ملاحظات من مديرك؟")}</p>${routeLink(`/team/evidence?unit=${unit.id}`,T("Share as evidence","شاركه كدليل"),"btn btn-outline","")}</div>`:""}</section>
 ${complete?`<section class="unit-done">${icon("checkCircle")}<div><h2>${T("Unit complete.","اكتملت الوحدة.")}</h2><p>${T("Next in your plan: ","التالي في خطتك: ")}${esc(tr(next.title))}</p></div>${routeLink(`/unit/${next.id}`,T("Go to next unit","انتقل إلى الوحدة التالية"),"btn btn-red")}</section>`:notice(T("A unit is complete when you confirm reading, score 80% or more, and save your application. Do them in any order.","تكتمل الوحدة بتأكيد القراءة والحصول على 80% أو أكثر وحفظ التطبيق، وبأي ترتيب."))}`;
}
function completeIfReady(id){
 const progress=upsertUnitProgress(id);
 if(!unitComplete(progress)||progress.completedAt)return false;
 progress.completedAt=new Date().toISOString();return true;
}
async function sync(kind,id,payload){
 if(!enqueue(kind,id,payload))return;
 const sent=await flushQueue();
 if(!sent)toast(team.expired?T("Your session ended. Sign in again to send your saved work.","انتهت جلستك. سجّل الدخول مجددًا لإرسال عملك المحفوظ."):T("Saved on this device. It will be sent when the connection returns.","حُفظ على هذا الجهاز وسيُرسل عند عودة الاتصال."),"warning");
}
export function confirmRead(id,checked){
 upsertUnitProgress(id).readConfirmed=checked;const done=completeIfReady(id);persist();sync("progress",id,{readConfirmed:checked});
 toast(done?T("Unit complete. Well done.","اكتملت الوحدة. أحسنت."):checked?T("Reading confirmed.","تم تأكيد القراءة."):T("Reading mark removed.","أُزيلت علامة القراءة."));
}
export function saveAnswer(id,question,option){
 const draft=unitDraft(id);draft.answers[question]=option;persist();
 const count=document.getElementById("unit-answered"),questions=academyQuestions[id];
 if(count)count.textContent=`${number(answered(questions,draft.answers))} / ${number(questions.length)}`;
}
// Returns false when some questions are still open.
export function submitUnitQuiz(id){
 const questions=academyQuestions[id],draft=unitDraft(id),open=questions.find(q=>!q.options.some(o=>o.id===draft.answers[q.id]));
 if(open){
  document.getElementById("unit-quiz-error").textContent=T("Answer all five questions first.","أجب عن الأسئلة الخمسة أولًا.");
  document.querySelector(`#unit-quiz-form [name="${open.id}"]`)?.focus();return false;
 }
 const answers=Object.fromEntries(questions.map(q=>[q.id,draft.answers[q.id]])),result=calculateScore(questions,answers),progress=upsertUnitProgress(id),at=new Date().toISOString();
 progress.attempts=[...(progress.attempts||[]),{percent:result.percent,at}].slice(-20);progress.bestScore=Math.max(progress.bestScore||0,result.percent);
 progress.last={answers,order:draft.order,percent:result.percent,revealed:result.passed||progress.attempts.length>=REVEAL_AFTER,at};
 draft.answers={};draft.order=optionOrder(questions);draft.retrying=false;
 const done=completeIfReady(id);persist();sync("quiz",id,{answers});
 toast(done?T("Unit complete. Well done.","اكتملت الوحدة. أحسنت."):result.passed?T("Passed. Now use it at work.","اجتزت الاختبار. الآن استخدمها في العمل."):T("Read the notes and try again.","اقرأ الملاحظات وحاول مجددًا."),result.passed?"success":"info");
 return true;
}
export function retryUnitQuiz(id){const draft=unitDraft(id);draft.answers={};draft.order=optionOrder(academyQuestions[id]);draft.retrying=true;persist();}
export function draftApplication(id,value){
 unitDraft(id).application=value.slice(0,4000);persist();
 const length=document.getElementById("application-length"),label=document.getElementById("application-state");
 if(length)length.textContent=lengthLabel(value.trim().length);if(label)label.textContent=T("Draft kept on this device","مسودة محفوظة على هذا الجهاز");
}
export function saveApplication(id,value){
 const text=value.trim().slice(0,4000);
 if(text.length<UNIT_APPLICATION_MIN){
  document.getElementById("unit-application-error").textContent=T(`Write at least ${UNIT_APPLICATION_MIN} characters. Your draft is kept.`,`اكتب ${number(UNIT_APPLICATION_MIN)} حرفًا على الأقل. مسودتك محفوظة.`);
  document.getElementById("unit-application")?.focus();return false;
 }
 upsertUnitProgress(id).application=text;delete unitDraft(id).application;
 const done=completeIfReady(id);persist();sync("progress",id,{application:text});
 toast(done?T("Unit complete. Well done.","اكتملت الوحدة. أحسنت."):T("Application saved.","تم حفظ التطبيق."));return true;
}
