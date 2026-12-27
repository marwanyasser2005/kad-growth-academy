import {esc,formatTime} from "../core/dom.mjs";
import {PASS_SCORE,REFLECTION_MIN,calculateScore,lessonComplete,shuffle} from "../core/engine.mjs";
import {T,difficultyLabel,effectiveVideo,getLesson,getModule,langLabel,lessonList,localLabel,number,persist,progressFor,route,state,tr,upsertProgress} from "../core/store.mjs";
import {tools} from "../data/practice.mjs";
import {questionBank} from "../data/questions.mjs";
import {notFoundPage} from "./info.mjs";
import {extLink,notice,pill,routeLink,toast} from "../ui/components.mjs";
import {icon} from "../ui/icons.mjs";

export let player=null;
export let playbackTimer=null;
export let lastPlayback=null;
export let playerReadyTimer=null;
export function lessonRequirements(l){
 const p=progressFor(l.id), ready=lessonComplete(p);
 return `<div class="lesson-checks ${ready?"all-done":""}" id="lesson-checks"><div class="optional-step">${icon("play")}<span>${T("Video resource","مصدر الفيديو")}</span><strong>${T("Optional","اختياري")}</strong></div><div class="${(p.bestScore||0)>=PASS_SCORE?"done":""}">${icon((p.bestScore||0)>=PASS_SCORE?"checkCircle":"target")}<span>${T("Quiz","الاختبار")}</span><strong>${p.attempts?.length?number(p.bestScore)+"%":T("Ready now","متاح الآن")}</strong></div><div class="${(p.reflection||"").trim().length>=REFLECTION_MIN?"done":""}">${icon((p.reflection||"").trim().length>=REFLECTION_MIN?"checkCircle":"pen")}<span>${T("Reflection","التأمل")}</span><strong>${(p.reflection||"").trim().length>=REFLECTION_MIN?T("Saved","محفوظ"):T("Write a next action","اكتب خطوتك التالية")}</strong></div></div>${ready?`<div class="completion-message">${icon("checkCircle")}${T("Lesson complete. Take one idea into your next conversation.","اكتمل الدرس. طبّق فكرة واحدة في محادثتك التالية.")}</div>`:""}`;
}
export function quizMarkup(l){
 const qs=questionBank[l.id],draft=state.quizDrafts[l.id];
 if(!draft)return `<div class="quiz-intro"><div class="quiz-intro-icon">${icon("target")}</div><div><div class="eyebrow">${T("CHECK YOUR UNDERSTANDING","اختبر فهمك")}</div><h2>${T("Make the ideas stick.","ثبّت ما تعلمته.")}</h2><p>${T("A mix of concepts, application, and hypothetical KAD workplace scenarios.","مزيج من المفاهيم والتطبيق ومواقف افتراضية مرتبطة ببيئة عمل KAD.")}</p><div class="inline-meta">${pill(number(qs.length)+" "+T("questions","أسئلة"))}${pill(T("80% to pass","80٪ للنجاح"))}${pill(T("Unlimited formative retries","إعادة تكوينية دون حد"))}</div><button class="btn btn-red" data-action="start-quiz" data-id="${l.id}">${T("Start the knowledge check","ابدأ اختبار المعرفة")}${icon("arrow","directional")}</button></div></div>`;
 const order=Array.isArray(draft.order)?draft.order:qs.map(q=>q.id);
 const ordered=order.map(id=>qs.find(q=>q.id===id)).filter(Boolean);
 const result=draft.submitted?calculateScore(qs,draft.answers||{}):null;
 return `${result?`<div class="quiz-result ${result.passed?"passed":"retry"}"><div class="result-number">${number(result.percent)}<small>%</small></div><div><h2>${result.passed?T("A strong step forward.","خطوة موفقة للأمام."):T("A chance to strengthen your understanding.","فرصة لتقوية فهمك.")}</h2><p>${number(result.correct)} ${T("correct out of","إجابة صحيحة من")} ${number(result.total)}. ${T("Read every explanation, then apply the lesson.","اقرأ تفسير كل إجابة، ثم طبّق الدرس.")}</p><span>${T("Best recorded score: ","أفضل درجة مسجلة: ")}${number(progressFor(l.id).bestScore||0)}%</span></div></div>`:`<div class="quiz-header"><div><div class="eyebrow">${T("KNOWLEDGE CHECK","اختبار المعرفة")}</div><h2>${number(qs.length)} ${T("questions. One clear next step.","أسئلة. وخطوة تالية واضحة.")}</h2></div><span id="answered-count">${number(Object.keys(draft.answers||{}).length)} / ${number(qs.length)}</span></div>`}
 <form id="quiz-form" data-id="${l.id}" novalidate>
 ${ordered.map((q,idx)=>{
 const options=(draft.optionOrder?.[q.id]||q.options.map(o=>o.id)).map(id=>q.options.find(o=>o.id===id)).filter(Boolean);
 return `<fieldset class="quiz-question ${result?(draft.answers[q.id]===q.correctId?"question-correct":"question-wrong"):""}"><legend><span class="question-num">${String(idx+1).padStart(2,"0")}</span>${esc(tr(q.prompt))}</legend><div class="quiz-options">${options.map((o,oi)=>{
 const selected=draft.answers?.[q.id]===o.id,correct=q.correctId===o.id;
 return `<label class="quiz-option ${selected?"selected":""} ${result&&correct?"correct-option":""} ${result&&selected&&!correct?"wrong-option":""}"><input type="radio" name="${q.id}" value="${o.id}" ${selected?"checked":""} ${result?"disabled":""}><span class="option-letter">${String.fromCharCode(65+oi)}</span><span>${esc(tr(o.text))}</span>${result&&correct?icon("checkCircle"):""}</label>`;
 }).join("")}</div>${result?`<div class="answer-explanation">${icon(draft.answers[q.id]===q.correctId?"checkCircle":"info")}<span>${esc(tr(q.explanation))}</span></div>`:""}</fieldset>`;
 }).join("")}
 <div class="form-error" id="quiz-error" role="alert"></div><div class="quiz-submit">${result?`<button class="btn btn-outline" type="button" data-action="retry-quiz" data-id="${l.id}">${T("Try again with a new order","أعد المحاولة بترتيب جديد")}</button><a class="btn btn-red" href="#reflection" data-action="focus-reflection">${T("Write your next action","اكتب خطوتك التالية")}${icon("arrow","directional")}</a>`:`<span class="small muted">${T("Answers are saved as you go, on this device.","تُحفظ اختياراتك أثناء الحل على هذا الجهاز.")}</span><button class="btn btn-red" type="submit">${T("Submit answers","تسليم الإجابات")}${icon("arrow","directional")}</button>`}</div></form>`;
}
export function lessonPage(id){
 const l=getLesson(id);if(!l)return notFoundPage();
 const m=getModule(l.moduleId),p=progressFor(id), index=lessonList.indexOf(l),ls=lessonList.filter(x=>x.moduleId===m.id);
 const vid=effectiveVideo(l),ytUrl=`https://www.youtube.com/watch?v=${vid}`;
 state.lastLesson=id;persist();
 return `<div class="lesson-breadcrumb"><a href="#/leadership">${T("Leadership Foundation","أساسيات القيادة")}</a>${icon("chevron","directional")}<span>${esc(tr(m.title))}</span></div>
 <div class="lesson-heading"><div><div class="eyebrow">${T("MODULE","الوحدة")} ${String(m.number).padStart(2,"0")} <span> / </span> ${T("LESSON","الدرس")} ${String(index+1).padStart(2,"0")}</div><h1>${esc(tr(l.title))}</h1><div class="inline-meta"><span>${langLabel(l.language)}</span><span>${difficultyLabel(l.difficulty)}</span><span>${number(l.questionCount)} ${T("questions","أسئلة")}</span></div></div><button class="btn btn-outline ${state.saved.includes(id)?"is-saved":""}" data-action="save-lesson" data-id="${id}" aria-pressed="${state.saved.includes(id)}">${icon("bookmark")}${T("Save lesson","حفظ الدرس")}</button></div>
 <div class="lesson-layout"><div class="lesson-main">
 <div class="video-container"><div id="video-mount" class="video-consent"><div class="video-decoration">${icon(m.icon)}</div><span class="video-source-label">KAD GROWTH <span> / </span> ${l.language==="ar"?"AR":"EN"}</span><div class="consent-content"><button class="play-button" data-action="load-video" data-id="${id}" aria-label="${T("Load YouTube player","تحميل مشغل يوتيوب")}">${icon("play")}</button><h2>${T("A new perspective starts here.","من هنا تبدأ رؤية جديدة.")}</h2><p>${T("Load the official YouTube player to watch. YouTube will receive technical data only after you choose to load it.","حمّل مشغل يوتيوب الرسمي للمشاهدة. لن يُطلب المشغل إلا بعد اختيارك، وعندها يستقبل يوتيوب بيانات تقنية.")}</p><button class="btn btn-white" data-action="load-video" data-id="${id}">${T("Load video","تحميل الفيديو")}${icon("play")}</button></div></div></div>
 <div class="video-toolbar"><div>${icon("clock")}<span id="video-duration">${p.duration?formatTime(p.duration):T("Duration available in the player","المدة تظهر عند تحميل المشغل")}</span></div>${extLink(ytUrl,T("Open video","افتح الفيديو"))}</div>
 <div id="player-message"></div>
  <div id="lesson-completion">${lessonRequirements(l)}</div>
 <div class="lesson-tab-nav"><a href="#lesson-notes" data-section="lesson-notes">${T("Practice notes","ملاحظات التطبيق")}</a><a href="#knowledge-check" data-section="knowledge-check">${T("Knowledge check","اختبار المعرفة")}</a><a href="#reflection" data-section="reflection">${T("Your next action","خطوتك التالية")}</a></div>
 <section class="panel lesson-brief" id="lesson-notes"><div class="eyebrow">${T("ORIGINAL KAD LEARNING NOTES","ملاحظات تعليمية أُعدّت للمنصة")}</div><h2>${T("From idea to everyday practice.","من الفكرة إلى الممارسة اليومية.")}</h2><div class="objectives">${l.objectives.map(o=>`<div>${icon("checkCircle")}<span>${esc(tr(o))}</span></div>`).join("")}</div>${l.brief.map((s,i)=>`<div class="brief-point"><span>${String(i+1).padStart(2,"0")}</span><p>${esc(tr(s))}</p></div>`).join("")}<div class="application-callout">${icon("briefcase")}<div><strong>${T("Try this at work","جرّب هذا في العمل")}</strong><p>${esc(tr(l.application))}</p></div></div><p class="editorial-note">${T("These notes and quizzes are independently authored topic-aligned practice, not a video transcript or an official assessment by the source. Full transcript and corporate reuse review remain required before an institutionally approved rollout.","هذه الملاحظات والاختبارات تطبيقات مستقلة مرتبطة بموضوع الدرس، وليست تفريغًا للفيديو أو اختبارًا رسميًا من الجهة المصدر. تظل مراجعة التفريغ وحقوق الاستخدام المؤسسي مطلوبة قبل إطلاق معتمد من المؤسسة.")}</p></section>
 <section class="panel quiz-panel" id="knowledge-check">${quizMarkup(l)}</section>
 <section class="panel reflection-panel" id="reflection"><div class="eyebrow">${T("TURN LEARNING INTO ACTION","حوّل التعلّم إلى إجراء")}</div><h2>${T("What will you do differently?","ما الذي ستفعله بشكل مختلف؟")}</h2><p>${T("Name one real behavior to try, the context, and how you will know it helped. Avoid client names, confidential drawings, or sensitive project information.","سمِّ سلوكًا ستجربه وسياقه وكيف ستعرف أنه أفاد. تجنب أسماء العملاء والرسومات السرية وبيانات المشاريع الحساسة.")}</p><label for="lesson-reflection" class="sr-only">${T("Your application reflection","تأملك حول التطبيق")}</label><textarea id="lesson-reflection" data-id="${id}" rows="5" maxlength="4000" placeholder="${T("In my next coordination meeting, I will...","في اجتماع التنسيق التالي، سأقوم بـ...")}">${esc(p.reflection||"")}</textarea><div class="field-footer"><span id="reflection-length">${number((p.reflection||"").trim().length)} / ${number(REFLECTION_MIN)} ${T("minimum characters","حرفًا كحد أدنى")}</span><span id="reflection-saved">${localLabel()}</span></div><button class="btn btn-dark" data-action="save-reflection" data-id="${id}">${icon("check")}${T("Save reflection","حفظ التأمل")}</button></section>
 <div class="lesson-bottom-nav">${index>0?routeLink(`/learn/${lessonList[index-1].id}`,T("Previous lesson","الدرس السابق"),"btn btn-outline","back"):"<span></span>"}${index<lessonList.length-1?routeLink(`/learn/${lessonList[index+1].id}`,T("Next lesson","الدرس التالي"),"btn btn-red","arrow"):routeLink("/capstone",T("Go to impact challenge","انتقل لتحدي الأثر"),"btn btn-red")}</div>
 </div><aside class="lesson-sidebar"><div class="panel in-module"><div class="eyebrow">${T("IN THIS MODULE","في هذه الوحدة")}</div><h3>${esc(tr(m.title))}</h3>${ls.map((x,i)=>`<a class="module-lesson ${x.id===id?"current":""}" href="#/learn/${x.id}"><span>${lessonComplete(progressFor(x.id))?icon("check"):String(i+1).padStart(2,"0")}</span><div>${esc(tr(x.title))}<small>${langLabel(x.language)} · ${number(x.questionCount)} ${T("questions","أسئلة")}</small></div></a>`).join("")}<a class="module-lesson practice-entry" href="#/practice/${m.practiceId}">${icon("layers")}<div>${T("Apply the module","طبّق الوحدة")}<small>${T("A hypothetical KAD scenario","موقف افتراضي لبيئة KAD")}</small></div></a></div>
 <div class="panel"><span class="tool-icon">${icon("briefcase")}</span><h3>${T("A tool for your next meeting.","أداة لاجتماعك التالي.")}</h3><p>${T("Put the idea into a simple, editable canvas.","حوّل الفكرة إلى نموذج بسيط قابل للتعديل.")}</p>${routeLink(`/toolkit/${tools.find(t=>t.moduleId===m.id)?.id}`,T("Open the toolkit","افتح الأداة"),"text-link")}</div>
 <div class="panel note-quick"><h3>${T("Capture an idea","سجل فكرة")}</h3><label class="sr-only" for="quick-note">${T("Personal note","ملاحظة شخصية")}</label><textarea id="quick-note" rows="4" maxlength="4000" placeholder="${T("An idea worth keeping...","فكرة تستحق الاحتفاظ...")}"></textarea><button class="btn btn-outline btn-full" data-action="quick-note" data-id="${id}">${icon("plus")}${T("Add to my notes","أضف إلى ملاحظاتي")}</button></div>
 <p class="small muted">${T("Video language and interface language are independent. Caption availability is not pre-verified; check the player's CC control.","لغة الفيديو مستقلة عن لغة الواجهة. توافر الترجمة غير متحقق منه مسبقًا؛ راجع زر CC في المشغل.")}</p></aside></div>`;
}
export function cleanupPlayer(){
 if(playbackTimer)clearInterval(playbackTimer);
 if(playerReadyTimer)clearTimeout(playerReadyTimer);
 playbackTimer=null;playerReadyTimer=null;lastPlayback=null;
 if(player){try{player.destroy();}catch{}player=null;}
}
export function refreshCompletion(id){
 const l=getLesson(id);if(!l)return;
 const p=upsertProgress(id);
 if(lessonComplete(p)&&!p.completedAt){p.completedAt=new Date().toISOString();persist();}
 const node=document.getElementById("lesson-completion");
 if(node)node.innerHTML=lessonRequirements(l);
}
export function startQuiz(id){
  const qs=questionBank[id];if(!qs)return;
 state.quizDrafts[id]={order:shuffle(qs.map(q=>q.id)),optionOrder:Object.fromEntries(qs.map(q=>[q.id,shuffle(q.options.map(o=>o.id))])),answers:{},submitted:false,startedAt:new Date().toISOString()};
 persist();
 document.getElementById("knowledge-check").innerHTML=quizMarkup(getLesson(id));
 document.getElementById("knowledge-check").scrollIntoView({behavior:state.reducedMotion?"auto":"smooth",block:"start"});
}
export function submitQuiz(form){
  const id=form.dataset.id,qs=questionBank[id],draft=state.quizDrafts[id];
  if(!qs||!draft||draft.submitted)return;
 const missing=qs.filter(q=>!q.options.some(o=>o.id===draft.answers[q.id]));
 if(missing.length){
  document.getElementById("quiz-error").textContent=T(`Please answer all questions. ${missing.length} remain.`,`يرجى الإجابة عن كل الأسئلة. المتبقي: ${number(missing.length)}.`);
  form.querySelector(`input[name="${missing[0].id}"]`)?.focus();
  return;
 }
 const result=calculateScore(qs,draft.answers),p=upsertProgress(id);
 draft.submitted=true;draft.submittedAt=new Date().toISOString();
 p.bestScore=Math.max(p.bestScore||0,result.percent);
 p.attempts=[...(p.attempts||[]),{...result,at:draft.submittedAt}].slice(-100);
 persist();document.getElementById("knowledge-check").innerHTML=quizMarkup(getLesson(id));
 refreshCompletion(id);
 document.getElementById("knowledge-check").scrollIntoView({behavior:state.reducedMotion?"auto":"smooth",block:"start"});
 toast(result.passed?T("Knowledge check passed. Add your application reflection.","اجتزت اختبار المعرفة. أضف تأملك حول التطبيق."):T("Review the explanations and try again when ready.","راجع التفسيرات وأعد المحاولة عندما تستعد."),result.passed?"success":"info");
}
export function playerFailure(id,message){
 const el=document.getElementById("player-message");
 if(el)el.innerHTML=notice(`${esc(message)} ${extLink(`https://www.youtube.com/watch?v=${effectiveVideo(getLesson(id))}`,T("Open on YouTube","افتح على يوتيوب"))}`,"warning");
}
export let youtubeApiPromise=null;
export function loadYoutubeApi(){
 if(globalThis.YT?.Player)return Promise.resolve();
 if(youtubeApiPromise)return youtubeApiPromise;
 youtubeApiPromise=new Promise((resolve,reject)=>{
  const existing=window.onYouTubeIframeAPIReady;
  window.onYouTubeIframeAPIReady=()=>{if(typeof existing==="function")existing();resolve();};
  const script=document.createElement("script");script.src="https://www.youtube.com/iframe_api";script.async=true;script.referrerPolicy="strict-origin-when-cross-origin";
  script.onerror=()=>{youtubeApiPromise=null;script.remove();reject(new Error("YouTube API unavailable"));};
  document.head.appendChild(script);
 });
 return youtubeApiPromise;
}
export async function loadVideo(id){
 const l=getLesson(id),mount=document.getElementById("video-mount");if(!l||!mount||mount.dataset.loading)return;
 if(location.protocol==="file:"){
  playerFailure(id,T("For embedded playback, open this site through the included local server (npm run dev) or a hosted URL. The standalone file can still use the original YouTube link.","للتشغيل المضمّن، افتح الموقع عبر الخادم المحلي المرفق (npm run dev) أو عنوان مستضاف. يمكنك استخدام رابط يوتيوب الأصلي من الملف المستقل."));
  return;
 }
 mount.dataset.loading="true";
 mount.innerHTML=`<div class="player-loading"><span class="loading-spinner"></span><p>${T("Loading the official player...","جارٍ تحميل المشغل الرسمي...")}</p></div>`;
 playerReadyTimer=setTimeout(()=>playerFailure(id,T("The player is taking longer than expected. Network policies or source restrictions may prevent playback.","المشغل يستغرق وقتًا أطول من المتوقع. قد تمنع سياسات الشبكة أو قيود المصدر التشغيل.")),14000);
 try{
  await loadYoutubeApi();
  if(route.path!==`/learn/${id}`||!document.getElementById("video-mount"))return;
  mount.innerHTML='<div id="youtube-player"></div>';
  player=new YT.Player("youtube-player",{
   host:"https://www.youtube-nocookie.com",videoId:effectiveVideo(l),width:"100%",height:"100%",
   playerVars:{playsinline:1,rel:0,origin:location.origin,hl:state.language,enablejsapi:1},
   events:{
    onReady:e=>{
     clearTimeout(playerReadyTimer);
     const frame=e.target.getIframe();frame.title=tr(l.title);frame.setAttribute("referrerpolicy","strict-origin-when-cross-origin");frame.setAttribute("allow","accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share");frame.setAttribute("allowfullscreen","");
     const duration=e.target.getDuration();if(duration>0){upsertProgress(id).duration=duration;persist();document.getElementById("video-duration").textContent=formatTime(duration);}
     document.getElementById("player-message").innerHTML="";
    },
    onStateChange:e=>{
     if(playbackTimer)clearInterval(playbackTimer);
     lastPlayback=null;
     if(e.data===YT.PlayerState.PLAYING){
      const duration=player.getDuration();if(duration>0){upsertProgress(id).duration=duration;document.getElementById("video-duration").textContent=formatTime(duration);persist();}
     }
    },
    onError:e=>{
     clearTimeout(playerReadyTimer);
     playerFailure(id,T(`YouTube could not play this video (code ${e.data}). Use the source link; embedding may be restricted.`,`تعذر تشغيل الفيديو من يوتيوب (الرمز ${e.data}). استخدم رابط المصدر؛ قد توجد قيود على التضمين.`));
    }
   }
  });
 }catch{
  if(route.path===`/learn/${id}`){clearTimeout(playerReadyTimer);playerFailure(id,T("YouTube could not be reached. The lesson notes and quiz remain available.","تعذر الاتصال بيوتيوب. تظل ملاحظات الدرس والاختبار متاحين."));mount.dataset.loading="";mount.innerHTML=`<div class="player-loading">${icon("info")}<p>${T("Player unavailable","المشغل غير متاح")}</p><button class="btn btn-white" data-action="load-video" data-id="${id}">${T("Try again","حاول مجددًا")}</button></div>`;}
 }
}
