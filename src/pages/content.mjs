import {dateLabel,esc} from "../core/dom.mjs";
import {canonicalLessonId} from "../core/engine.mjs";
import {T,countQuestions,effectiveVideo,getLesson,langLabel,lessonList,number,route,state,tr} from "../core/store.mjs";
import {curriculum} from "../data/curriculum.mjs";
import {cases} from "../data/practice.mjs";
import {questionBank} from "../data/questions.mjs";
import {notFoundPage} from "./info.mjs";
import {emptyState,notice,openModal,pageHead,pill,routeLink} from "../ui/components.mjs";
import {icon} from "../ui/icons.mjs";

export function adminTabs(active="overview"){
 return `<nav class="admin-tabs" aria-label="${T("Administration pages","صفحات الإدارة")}">${[
 ["overview","/admin",T("Overview","نظرة عامة")],
 ["content","/admin/content",T("Content register","سجل المحتوى")],
 ["questions","/admin/questions",T("Question bank","بنك الأسئلة")],
 ["reports","/admin/reports",T("Local reports","التقارير المحلية")]
 ].map(([id,href,label])=>`<a href="#${href}" class="${active===id?"active":""}">${label}</a>`).join("")}</nav>`;
}
export function adminNotice(){return notice(T("Open-edition administration: visible without login and limited to this browser. It is not a protected staff system. Content edits are local overrides; they do not publish to other users.","إدارة النسخة المفتوحة: متاحة دون تسجيل ومحدودة بهذا المتصفح. ليست نظام موظفين محميًا. تعديلات المحتوى محلية ولا تُنشر للمستخدمين الآخرين."),"warning");}
export function adminPage(sub="overview",id=""){
 let out=pageHead(T("CONTENT & LEARNING OPERATIONS","إدارة المحتوى والتعلّم"),T("Build a learning system that lasts.","ابنِ نظام تعلم يستمر."),T("Curate carefully, publish deliberately, and keep the evidence honest.","اختر المحتوى بعناية، وانشره بتروٍ، وحافظ على صدق الأدلة."));
 out+=adminNotice()+adminTabs(sub);
 if(sub==="overview"){
  return out+`<div class="admin-stats"><div class="panel"><span>${T("Published lessons","دروس منشورة")}</span><strong>${number(lessonList.length)}</strong></div><div class="panel"><span>${T("Original bilingual questions","أسئلة أصلية ثنائية اللغة")}</span><strong>${countQuestions()}</strong></div><div class="panel"><span>${T("Applied scenarios","مواقف تطبيقية")}</span><strong>${number(cases.length)}</strong></div></div>
  <div class="two-col"><section class="panel"><h2>${T("The publishing workflow","عملية النشر")}</h2><div class="timeline-list">${[
 [T("Source review","مراجعة المصدر"),T("Official origin, free access, embed behavior, and reuse status.","الأصل الرسمي والإتاحة والتضمين وحالة الاستخدام.")],
 [T("Editorial alignment","المطابقة التحريرية"),T("Audit the full video or transcript against objectives and questions.","دقق الفيديو أو التفريغ كاملًا مقابل الأهداف والأسئلة.")],
 [T("Bilingual assessment QA","جودة التقييم ثنائي اللغة"),T("Review distractors, correct answers, explanations, and reading clarity.","راجع البدائل والإجابات الصحيحة والتفسيرات والوضوح.")],
 [T("Practice and accessibility","التطبيق وإمكانية الوصول"),T("Add a relevant scenario, test keyboard access, and verify mobile layouts.","أضف موقفًا مناسبًا واختبر لوحة المفاتيح وعرض الهاتف.")],
 [T("Publish and recheck","النشر وإعادة المراجعة"),T("Publish only approved content; recheck links and rights at a chosen interval.","انشر المحتوى المعتمد فقط وأعد فحص الروابط والحقوق دوريًا.")]
 ].map(([t,d],i)=>`<div><span>${i+1}</span><div><h3>${t}</h3><p>${d}</p></div></div>`).join("")}</div></section><aside>${routeLink("/admin/content",T("Review the content register","راجع سجل المحتوى"),"btn btn-red")}</aside></div>`;
 }
 if(sub==="content"){
  return out+`<div class="panel"><div class="section-heading"><h2>${T("Leadership content register","سجل محتوى القيادة")}</h2><button class="btn btn-outline" data-action="export-sources">${icon("download")}${T("Export","تصدير")}</button></div><p>${T("Edit a replacement YouTube ID or reviewer note locally. Saving invalidates the earlier title/URL match for that override until it is manually checked. Quizzes do not automatically change to match a replacement video.","عدّل معرّف فيديو بديل أو ملاحظة مراجع محليًا. يُلغي الحفظ صلاحية المطابقة السابقة للتعديل حتى مراجعته يدويًا. لا تتغير الاختبارات تلقائيًا لتطابق فيديو بديل.")}</p><div class="table-scroll"><table><thead><tr><th>${T("Lesson / source","الدرس / المصدر")}</th><th>${T("Language","اللغة")}</th><th>${T("Questions","الأسئلة")}</th><th>${T("Provider","المزود")}</th><th>${T("Reuse","الاستخدام")}</th><th>${T("Edit","تعديل")}</th></tr></thead><tbody>${lessonList.map(l=>`<tr><td><strong>${esc(tr(l.title))}</strong><small class="table-sub mono">${canonicalLessonId(l)}</small>${state.contentOverrides[l.id]?pill(T("Local override","تعديل محلي"),"accent"):""}</td><td>${langLabel(l.language)}</td><td>${l.questionCount}</td><td>${T("YouTube embed (preview)","تضمين يوتيوب (معاينة)")}</td><td>${T("Review required","تحتاج مراجعة")}</td><td><button class="icon-btn" data-action="edit-content" data-id="${l.id}" aria-label="${T("Edit lesson","تعديل الدرس")}">${icon("pen")}</button></td></tr>`).join("")}</tbody></table></div></div>`;
 }
 if(sub==="questions"){
  const selected=lessonList.find(l=>l.id===route.params.get("lesson"))||lessonList[0];
  return out+`<div class="panel"><div class="section-heading"><h2>${T("Original formative question bank","بنك الأسئلة التكوينية الأصلي")}</h2><button class="btn btn-outline" data-action="export-questions">${icon("download")}${T("Export all questions","تصدير كل الأسئلة")}</button></div><form id="question-selector" class="filter-bar"><label for="question-lesson">${T("Lesson","الدرس")}</label><select id="question-lesson" name="lesson">${lessonList.map(l=>`<option value="${l.id}" ${l.id===selected.id?"selected":""}>${esc(tr(l.title))} (${l.questionCount})</option>`).join("")}</select><button class="btn btn-dark" type="submit">${T("Show","عرض")}</button></form><p class="small muted">${T("There are","يوجد")} ${number(countQuestions())} ${T("authored questions, not a larger generated bank. Retakes shuffle questions and options. Answer keys are client-side and are not secure exam material.","سؤالًا مؤلفًا، وليس بنكًا أكبر مولّدًا. تعيد المحاولات ترتيب الأسئلة والاختيارات. مفاتيح الإجابة في جانب المستخدم وليست مادة اختبار مؤمن")}</p>
  ${questionBank[selected.id].map((q,i)=>`<details class="bank-question" ${i===0?"open":""}><summary><span>${String(i+1).padStart(2,"0")}</span>${esc(tr(q.prompt))}${icon("plus")}</summary><div class="bank-question-body">${q.options.map(o=>`<div class="${o.id===q.correctId?"bank-correct":""}">${icon(o.id===q.correctId?"checkCircle":"minus")}<span>${esc(tr(o.text))}</span></div>`).join("")}<p>${esc(tr(q.explanation))}</p><small class="mono">${q.id}</small></div></details>`).join("")}</div>`;
 }
 if(sub==="reports"){
  return out+`<div class="panel"><div class="section-heading"><h2>${T("Locally recorded issues","المشكلات المسجلة محليًا")}</h2><button class="btn btn-outline" data-action="export-issues">${icon("download")}${T("Export reports","تصدير التقارير")}</button></div>${state.issues.length?state.issues.map(i=>`<div class="issue-record"><div>${pill(i.type||"issue","muted")}<span class="small muted">${dateLabel(i.at,state.language)}</span></div><p class="preserve-lines">${esc(i.text)}</p><small>${T("Local only · not sent","محلي فقط · لم يُرسل")}</small></div>`).join(""):emptyState("document",T("No local reports.","لا توجد تقارير محلية."),T("Issue reports saved in Help will appear here. No external ticket system is connected.","تظهر هنا التقارير المحفوظة من المساعدة. لا يوجد نظام تذاكر خارجي متصل."),routeLink("/help",T("Open help","افتح المساعدة"),"btn btn-outline"))}</div>`;
 }
 return notFoundPage();
}
export function sourceExport(){
 return {
  release:curriculum.version,
  verification:"Public title and URL matched; playback, exact duration, captions, and institutional reuse are not pre-verified.",
  originalQuestions:"119 topic-aligned formative questions, based on platform-authored practice notes; not official source assessments.",
  sources:lessonList.map(l=>({id:l.id,canonicalId:canonicalLessonId(l),title:l.title,source:l.source,provider:"youtube_embed",strictKadVideoMode:false,youtubeUrl:`https://www.youtube.com/watch?v=${effectiveVideo(l)}`,language:l.language,questionCount:l.questionCount,verification:l.verification,localOverride:state.contentOverrides[l.id]||null}))
 };
}
export function editContent(id){
 const l=getLesson(id),o=state.contentOverrides[id]||{};
 openModal(T("Local content override","تعديل محلي للمحتوى"),`<p>${esc(tr(l.title))}</p><form id="content-edit-form" data-id="${id}" novalidate><div class="form-field"><label for="edit-video-id">YouTube ID</label><input id="edit-video-id" name="youtubeId" dir="ltr" maxlength="11" value="${esc(o.youtubeId||l.youtubeId)}" required pattern="[A-Za-z0-9_-]{11}"><p class="field-hint">${T("11 characters only. A replacement invalidates the old source check and does not rewrite the quiz.","11 حرفًا فقط. الفيديو البديل يلغي التحقق السابق ولا يعيد كتابة الاختبار.")}</p></div><div class="form-field"><label for="edit-review-note">${T("Reviewer note","ملاحظة المراجع")}</label><textarea id="edit-review-note" name="note" maxlength="2000" rows="4">${esc(o.note||"")}</textarea></div><div id="content-error" class="form-error" role="alert"></div><div class="form-actions"><button class="btn btn-outline" type="button" data-action="reset-content" data-id="${id}">${T("Restore original","استعادة الأصل")}</button><button class="btn btn-red" type="submit">${T("Save locally","حفظ محلي")}</button></div></form>`);
}
