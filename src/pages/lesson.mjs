import {answered} from "../core/assess.mjs";
import {esc,uid} from "../core/dom.mjs";
import {catalog,details,lessonCard,loadLesson,moduleOf} from "../core/content.mjs";
import {UNIT_APPLICATION_MIN,applicationProblem} from "../core/engine.mjs";
import {on,refresh} from "../core/kit.mjs";
import {confirmRead,saveApplication,submitLessonCheck} from "../core/learning.mjs";
import {T,isDone,myDepartment,nMinutes,nMoreLetters,nQuestions,number,passMark,persist,persistSoon,progressOf,remember,state,tr} from "../core/store.mjs";
import {can,request,signedIn} from "../core/team.mjs";
import {activityMarkup} from "../ui/activity.mjs";
import {hueStyle} from "../ui/hues.mjs";
import {SPRITE,icon} from "../ui/icons.mjs";
import {plates} from "../ui/iso.mjs";
import {LANG,clipsOf} from "../ui/videos.mjs";
import {alert,button,closeDialog,external,field,fieldError,helpLink,input,levelName,linkButton,openDialog,row,rows,tag,textarea,textLink,ticks,toast} from "../ui/components.mjs";
import {lessonCode,lessonRow,markButton,skillName} from "../ui/learning.mjs";
import {questionMarkup,setAnswers,startOrder} from "../ui/questions.mjs";
import {missing} from "./missing.mjs";

// The result of the last check is shown until the learner leaves the lesson or starts again.
const results=new Map();
let lesson=null,seeds=new Map();
const seed=id=>seeds.get(id)||seeds.set(id,`${id}:${progressOf(id).attempts?.length||0}`).get(id);
const draft=id=>state.unitDrafts[id]??={};
const AI_ROWS=()=>[["inputs","inbox",T("What you give it","ما تعطيه للأداة")],["outputs","file-text",T("What you can expect","ما تتوقعه منها")],["use","circle-check",T("Good use","الاستخدام المناسب")],["fail","triangle-alert",T("How it can fail","كيف قد تخطئ")],["check","search-check",T("How to check","كيف تراجعها")],["privacy","lock",T("Confidentiality","السرية")],["approve","user-check",T("Who approves","من يعتمد")]];
const parts=l=>{const p=progressOf(l.id);return [["read",T("Learn","تعلّم"),p.readConfirmed],["steps",T("Steps","الخطوات")],["examples",T("Examples","أمثلة")],...(l.ai?[["ai",T("AI rules","قواعد الأداة")]]:[]),["activity",T("Activity","نشاط"),state.activities[l.id]?.done],["check",T("Check","اختبار"),(p.bestScore||0)>=passMark(l.id)],["apply",T("Apply","تطبيق"),(p.application||"").trim().length>=UNIT_APPLICATION_MIN],["takeaways",T("Sources","المصادر")]];};
export const page={
  details:true,title:(p,l)=>tr((l||lessonCard(p.id))?.title)||T("Not found","غير موجود"),
  crumbs(p,l){const m=l&&moduleOf(l);return m?[[T("Courses","الكورسات"),"/academies"],[tr(m.academy.title),`/academies/${m.academy.id}`],[lessonCode(l)]]:[[T("Lesson","درس")]];},
  load:({id})=>loadLesson(id),
  view({id},l){
    if(!l)return missing();lesson=l;const p=progressOf(id),m=moduleOf(l),order=m.academy.modules.flatMap(x=>x.lessons),at=order.indexOf(id),next=order[at+1],previous=order[at-1],dept=myDepartment(),lens=lensFor(l,dept),refs=(l.refs||[]).map(r=>details.sources.find(s=>s.id===r)).filter(Boolean),pre=(l.pre||[]).filter(x=>!isDone(x));
    const clips=[...(l.video?[{id:l.video.youtubeId,title:l.title,source:l.video.source,language:""}]:[]),...clipsOf(l.id).map(c=>({id:c.youtubeId,title:c.title,source:c.source,language:c.language}))];
    return `<div class="page hue" style="${hueStyle(l.academy)}"><header class="lesson-hero"><div class="lesson-hero-text"><span class="hero-kicker">${esc(tr(m.academy.title))} · <bdi>${esc(lessonCode(l))}</bdi>${l.team?` · ${T("Company content","محتوى الشركة")}`:""}</span><h1 tabindex="-1">${esc(tr(l.title))}</h1><p>${esc(tr(l.summary))}</p>
      <div class="meta"><span>${icon("clock")}${nMinutes(l.minutes)}</span><span>${icon("gauge")}${levelName(l.level)}</span><span>${icon("target")}<a href="#/skills/${l.skills[0]}">${skillName(l.skills[0])}</a></span>${isDone(id)?`<span>${icon("circle-check")}${T("Completed","مكتمل")}</span>`:p.bestScore||p.readConfirmed?`<span>${icon("circle-dot")}${T("In progress","قيد التقدم")}</span>`:""}</div>
      <div class="actions">${linkButton(`/play/${id}`,isDone(id)?T("Play again","شغّل الدرس من جديد"):T("Play the lesson","شغّل الدرس"),{variant:"light big",icon:"play"})}${markButton("lesson",id,false)}</div></div><div class="lesson-hero-art">${plates(l.academy,l.icon||"book-open",SPRITE)}</div></header>
    <section class="brief"><h2>${icon("zap")}${T("In 30 seconds","في 30 ثانية")}</h2><ul>${l.take.map(x=>`<li>${esc(tr(x))}</li>`).join("")}</ul></section>
    <div class="lesson"><article class="lesson-body">
    ${pre.length?alert("",T("Helpful first","مفيد قبله"),pre.map(x=>`<a href="#/lesson/${x}">${esc(tr(lessonCard(x)?.title))}</a>`).join(T(", ","، "))):""}
    ${l.review==="specialist"?alert("warn",T("General guidance, waiting for specialist review","إرشاد عام بانتظار مراجعة متخصص"),T("A KAD specialist should confirm this lesson against company practice, contracts and local codes before it is used as a standard.","يجب أن يؤكد متخصص من كاد هذا الدرس مقابل ممارسات الشركة والعقود والأكواد المحلية قبل اعتماده كمعيار.")):""}
    ${l.tool?alert("",T("About the tools in this lesson","عن الأدوات في هذا الدرس"),T(`Examples mention ${esc(l.tool)}. Ask IT which tools your company provides. The method works with similar tools, too.`,`تذكر الأمثلة ${esc(l.tool)}. اسأل تقنية المعلومات عن الأدوات المتاحة في شركتك. والطريقة تنطبق على أدوات مشابهة أيضًا.`)):""}
    <section id="read"><h2>${T("What you will be able to do","ما ستستطيع فعله")}</h2>${ticks(l.goals)}</section>
    ${clips.length?`<section id="watch"><h2>${clips.length>1?T("Watch","شاهد"):T("Watch: optional video","شاهد: فيديو اختياري")}</h2><div class="play-videos" id="video-slot">${clips.map((v,i)=>`<div class="play-video" id="clip-${i}"><button type="button" data-action="play-video" data-value="${esc(v.id)}" data-i="${i}" data-title="${esc(tr(v.title))}"><span class="vcard-play">${icon("play")}</span><span><b>${esc(tr(v.title))}</b><small><bdi>${esc(v.source)}</bdi>${v.language?` · ${LANG()[v.language]}`:""}</small></span></button></div>`).join("")}</div><p class="small soft" style="margin-block-start:var(--s2)">${T("Loads from YouTube only after you press Play. It does not affect your progress.","يُحمّل من يوتيوب بعد الضغط على «تشغيل» فقط، ولا يؤثر في تقدمك.")}</p></section>`:""}
    <section><h2>${T("Why it matters","لماذا هو مهم")}</h2><p class="prose">${esc(tr(l.why))}</p>${lens?`<div class="why-line"><b>${T("In your department","في قسمك")}:</b> ${esc(tr(lens))}</div>`:""}</section>
    <section class="case"><h2>${T("A situation you may know","موقف قد تعرفه")}</h2><p class="prose">${esc(tr(l.case))}</p></section>
    <section><h2>${T("The idea","الفكرة")}</h2>${l.learn?.length?`<div class="prose" style="margin-block-end:var(--s5)">${l.learn.map(x=>`<p>${esc(tr(x))}</p>`).join("")}</div>`:""}${l.ideas?.length?`<ul class="ideas">${l.ideas.map(x=>`<li>${icon("arrow-right","s")}<span>${esc(tr(x))}</span></li>`).join("")}</ul>`:""}</section>
    <section id="steps"><h2>${T("Step by step","خطوة بخطوة")}</h2><ol class="numbered prose">${l.steps.map(x=>`<li><span>${esc(tr(x))}</span></li>`).join("")}</ol></section>
    <section id="examples"><h2>${T("Compare two examples","قارن بين مثالين")}</h2><div class="compare"><div class="sample"><h3>${icon("circle-x")}${T("Weak","ضعيف")}</h3><p>${esc(tr(l.weak))}</p></div><div class="sample good"><h3>${icon("circle-check")}${T("Better","أفضل")}</h3><p>${esc(tr(l.strong))}</p></div></div><p class="why-line"><b>${T("What makes the difference","ما الذي يصنع الفرق")}:</b> ${esc(tr(l.diff))}</p></section>
    <section class="grid two"><div><h3>${T("Common mistakes","أخطاء شائعة")}</h3>${ticks(l.mistakes,"x","x")}</div><div><h3>${T("Practical tips","نصائح عملية")}</h3>${ticks(l.tips,"lightbulb")}</div></section>
    ${l.ai?`<section id="ai"><h2>${T("Before you use AI for this","قبل استخدام الذكاء الاصطناعي هنا")}</h2><dl class="ai-table">${AI_ROWS().map(([key,name,label])=>`<div><dt>${icon(name)}${label}</dt><dd>${esc(tr(l.ai[key]))}</dd></div>`).join("")}</dl></section>`:""}
    <section>${p.readConfirmed?`<p class="answer-note ok">${icon("circle-check")}<span>${T("You confirmed the reading.","أكدت قراءة الدرس.")}</span></p>`:button(T("I have read and understood this","قرأت الدرس وفهمته"),{action:"confirm-read",variant:"primary",icon:"check"})}</section>
    <section id="activity"><h2>${T("Try it","جرّب بنفسك")}</h2>${activityMarkup(l)}</section>
    <section id="check"><h2>${T("Check your understanding","اختبر فهمك")}</h2>${checkMarkup(l)}</section>
    <section id="apply"><h2>${T("Apply it at work","طبّقه في عملك")}</h2>${applyMarkup(l)}</section>
    <section><h2>${T("Reflect","تأمل")}</h2><div class="field"><label for="reflect-${id}">${esc(tr(l.reflect))}</label><p class="hint">${icon("lock","s")} ${T("Private. It stays on this device, and nobody else can read it.","خاص. يبقى على هذا الجهاز ولا يقرؤه أحد غيرك.")}</p><textarea class="textarea" id="reflect-${id}" rows="3" maxlength="4000" data-input="lesson-reflect">${esc(state.reflections[id]||"")}</textarea></div></section>
    <section id="takeaways"><h2>${T("Sources and more","المصادر والمزيد")}</h2>${refs.length?`<ul class="stack s">${refs.map(r=>`<li>${external(r.url,`${esc(r.publisher)}: ${esc(r.name)}`)}</li>`).join("")}</ul>`:`<p class="soft">${T("Written for this academy from professional practice.","كُتب لهذه الأكاديمية من واقع الممارسة المهنية.")}</p>`}${companyLinks(l)}</section>
    <section class="stack">${isDone(id)?alert("ok",T("Lesson completed","اكتمل الدرس"),T("Short review checks appear after 7 and 30 days, so that you keep it.","تظهر اختبارات مراجعة قصيرة بعد 7 و30 يومًا حتى تحتفظ بما تعلمته.")):""}${next?rows([lessonRow(next,{reason:`<b>${T("Next lesson","الدرس التالي")}</b>`})]):rows([row({path:`/academies/${m.academy.id}`,title:T("Back to the course","العودة إلى الكورس"),mark:icon("building-2","s")})])}<div class="actions">${previous?textLink(`/lesson/${previous}`,T("Previous lesson","الدرس السابق"),"arrow-left"):""}<span style="flex:1"></span>${button(T("Report a problem","أبلغ عن مشكلة"),{action:"lesson-feedback",variant:"quiet",small:true,icon:"flag"})}</div></section>
    </article><aside class="lesson-toc"><nav aria-label="${T("In this lesson","في هذا الدرس")}"><ol>${parts(l).map(([key,label,done])=>`<li><a href="#/lesson/${id}" data-action="jump" data-value="${key}">${label}${done?icon("circle-check"):""}</a></li>`).join("")}</ol></nav>
    <div class="side-extra stack"><div><h3 class="small">${T("To complete this lesson","لإكمال هذا الدرس")}</h3><ul class="steps-done small">${[[T("Confirm the reading","أكد القراءة"),p.readConfirmed],[T(`Score ${number(passMark(lesson.id))}% or more`,`احصل على ${number(passMark(lesson.id))}% أو أكثر`),(p.bestScore||0)>=passMark(l.id)],[T("Save an application","احفظ تطبيقًا"),(p.application||"").trim().length>=UNIT_APPLICATION_MIN]].map(([t,d])=>`<li class="${d?"is-done":""}">${icon(d?"circle-check":"circle-dot")}<span>${t}</span></li>`).join("")}</ul>${helpLink("complete")}</div>${l.skills.length>1?`<div><h3 class="small">${T("Skills","المهارات")}</h3><div class="chips">${l.skills.map(s=>`<a class="tag" href="#/skills/${s}">${skillName(s)}</a>`).join("")}</div></div>`:""}</div></aside></div></div>`;
  },
  after({id},l){
    if(!l)return;setAnswers("lesson",{questions:l.check,answers:draft(id).answers??={},seed:seed(id)});remember("lesson",id);state.lastLesson=id;watchSections();
  },
  leave(){results.clear();seeds=new Map();observer?.disconnect();}
};
function lensFor(l,dept){const t=catalog.tracks.find(x=>x.lessons.includes(l.id));return t&&dept?.lens?.[t.id]||null;}
function checkMarkup(l){
  const result=results.get(l.id),p=progressOf(l.id),answers=result?.answers||draft(l.id).answers||{},need=nQuestions(l.check.length);
  if(result?.queued)return alert("",T("Your answers are saved","إجاباتك محفوظة"),T("They will be graded when the connection returns.","ستُصحح عند عودة الاتصال."));
  const head=result?`<div class="result ${result.passed?"pass":"retry"}" role="status" id="check-result" tabindex="-1"><div class="score">${number(result.percent)}%</div><div><h3>${result.passed?T("Passed","اجتزت الاختبار"):T(`Not yet. You need ${number(passMark(lesson.id))}%.`,`ليس بعد. تحتاج ${number(passMark(lesson.id))}%.`)}</h3><p class="soft">${T(`${number(result.correct)} of ${number(result.total)} correct.`,`${number(result.correct)} من ${number(result.total)} صحيحة.`)} ${result.passed?T("Read the notes below.","اقرأ الملاحظات أدناه."):result.revealed?T("The right answers are shown now.","تظهر الإجابات الصحيحة الآن."):T("Read the notes and try again. The right answers appear after the third attempt.","اقرأ الملاحظات وحاول مجددًا. تظهر الإجابات الصحيحة بعد المحاولة الثالثة.")}</p></div></div>`:p.bestScore?`<p class="small soft">${T("Your best score","أفضل نتيجة")}: <b>${number(p.bestScore)}%</b> · ${T(`Attempts: ${number(p.attempts?.length||0)}`,`عدد المحاولات ${number(p.attempts?.length||0)}`)}</p>`:`<p class="small soft">${T(`${need}. Pass mark ${number(passMark(lesson.id))}%. You can repeat it as often as you like.`,`${need}. درجة النجاح ${number(passMark(lesson.id))}%. ويمكنك إعادته كما تشاء.`)}</p>`;
  return `<form class="quiz" data-form="lesson-check" novalidate>${head}${l.check.map((q,i)=>questionMarkup(q,i,{answer:answers[q.id],result:result?.items.find(x=>x.id===q.id)||null,seed:seed(l.id),scope:"lesson"})).join("")}<div class="actions">${result?button(T("Try again","حاول مرة أخرى"),{action:"lesson-retry",variant:result.passed?"":"primary",icon:"rotate-ccw"}):button(T("Submit answers","أرسل الإجابات"),{type:"submit",variant:"primary"})}</div></form>`;
}
// Links and files that the company added to a lesson in the content studio.
function companyLinks(l){
  const files=(l.files||[]).filter(f=>f?.id),links=l.links||[];if(!files.length&&!links.length)return "";
  return `<h3 style="margin-block:var(--s6) var(--s3)">${T("From your company","من شركتك")}</h3><ul class="stack s">${links.map(x=>`<li>${external(x.url,esc(tr(x.title)))}</li>`).join("")}${files.map(f=>`<li><a href="api/documents/${encodeURIComponent(f.id)}/file">${icon("download","s")} ${esc(f.title)}</a> <span class="muted small"><bdi>${esc(f.name)}</bdi></span></li>`).join("")}</ul>`;
}
function applyMarkup(l){
  const p=progressOf(l.id),text=draft(l.id).application??p.application??"",saved=(p.application||"").trim(),enough=saved.length>=UNIT_APPLICATION_MIN;
  return `<p class="prose">${esc(tr(l.apply))}</p><div class="stack" style="margin-block-start:var(--s5)">${field({id:"apply-text",label:T("What did you do or plan, and what happened?","ماذا فعلت أو تنوي أن تفعل؟ وماذا حدث؟"),hint:T(`Write at least ${number(UNIT_APPLICATION_MIN)} characters. No client names or confidential data.`,`اكتب ${number(UNIT_APPLICATION_MIN)} حرفًا على الأقل دون أسماء عملاء أو بيانات سرية.`),control:textarea({id:"apply-text",value:text,rows:5,hint:true,attrs:'data-input="lesson-apply"'})})}<div class="actions">${button(enough?T("Save changes","حفظ التعديلات"):T("Save application","حفظ التطبيق"),{action:"save-application",variant:"primary",icon:"save"})}${enough&&signedIn()&&can("evidence.own")?button(T("Share as evidence","شارك كدليل"),{action:"share-evidence",icon:"share-2"}):""}<span class="count" id="apply-count">${number(text.trim().length)} / ${number(UNIT_APPLICATION_MIN)}</span></div>${enough?`<p class="answer-note ok">${icon("circle-check")}<span>${T("Saved.","تم الحفظ.")} ${signedIn()?T("Only you can read this text, unless you share it as evidence.","أنت فقط من يقرأ هذا النص ما لم تشاركه كدليل."):""}</span></p>`:`<p class="hint">${T("The length only makes sure that the field is not empty. A real result from your work is what counts.","الطول يضمن فقط أن الحقل ليس فارغًا. المهم نتيجة حقيقية من عملك.")}</p>`}</div>`;
}
let observer=null;
function watchSections(){
  observer?.disconnect();if(!("IntersectionObserver" in window))return;
  const links=new Map([...document.querySelectorAll('.lesson-toc [data-value]')].map(a=>[a.dataset.value,a]));
  observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){for(const a of links.values())a.removeAttribute("aria-current");links.get(e.target.id)?.setAttribute("aria-current","true");}},{rootMargin:"-20% 0px -65% 0px"});
  for(const id of links.keys()){const el=document.getElementById(id);if(el)observer.observe(el);}
}
const saveDraft=persistSoon;
on({
  "click jump":el=>{const t=document.getElementById(el.dataset.value);t?.scrollIntoView({behavior:state.reducedMotion?"auto":"smooth",block:"start"});const h=t?.querySelector("h2");if(h){h.tabIndex=-1;h.focus({preventScroll:true});}},
  "click confirm-read":()=>{confirmRead(lesson.id);toast(T("Reading confirmed.","تم تأكيد القراءة."));return refresh({focus:"#activity h2"});},
  "click play-video":el=>{document.getElementById(`clip-${el.dataset.i}`).innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(el.dataset.value)}?autoplay=1&rel=0" title="${esc(el.dataset.title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe><p class="small">${external(`https://www.youtube.com/watch?v=${encodeURIComponent(el.dataset.value)}`,T("Open on YouTube","افتح على يوتيوب"))}</p>`;},
  "submit lesson-check":async form=>{
    const l=lesson,answers=draft(l.id).answers??={};
    for(const q of l.check)if(q.type==="order"&&!answers[q.id])answers[q.id]=startOrder(q,`${seed(l.id)}`);
    const open=l.check.filter(q=>!answered(q,answers[q.id]));
    if(open.length){toast(T(`Answer all questions first. ${number(open.length)} left.`,`أجب عن كل الأسئلة أولًا. المتبقي ${number(open.length)}.`));document.getElementById(`lesson-${open[0].id}`)?.scrollIntoView({block:"center"});document.getElementById(`lesson-${open[0].id}`)?.querySelector("input,select")?.focus({preventScroll:true});return;}
    const btn=form.querySelector('[type="submit"]');btn.classList.add("busy");
    try{results.set(l.id,{...await submitLessonCheck(l,answers),answers:{...answers}});}finally{btn.classList.remove("busy");}
    return refresh({focus:"#check-result"});
  },
  "click lesson-retry":()=>{results.delete(lesson.id);seeds.delete(lesson.id);if(state.unitDrafts[lesson.id])delete state.unitDrafts[lesson.id].answers;persist();return refresh({focus:"#check input,#check select"});},
  "input lesson-apply":el=>{draft(lesson.id).application=el.value.slice(0,4000);saveDraft();document.getElementById("apply-count").textContent=`${number(el.value.trim().length)} / ${number(UNIT_APPLICATION_MIN)}`;fieldError("apply-text","");},
  "input lesson-reflect":el=>{state.reflections[lesson.id]=el.value.slice(0,4000);saveDraft();},
  "click save-application":()=>{
    const text=document.getElementById("apply-text").value,problem=applicationProblem(text),left=UNIT_APPLICATION_MIN-text.trim().length;
    if(problem){fieldError("apply-text",problem==="short"?T(`Please add ${nMoreLetters(left)}: what you did and what changed.`,`أضف ${nMoreLetters(left)}: ماذا فعلت وما الذي تغيّر.`):T("Describe it in your own words: what you did, with whom, and what changed.","اكتب بكلماتك: ماذا فعلت ومع من وما الذي تغيّر."));document.getElementById("apply-text").focus();return;}
    saveApplication(lesson.id,text);toast(isDone(lesson.id)?T("Saved. The lesson is complete.","تم الحفظ. اكتمل الدرس."):T("Application saved.","تم حفظ التطبيق."));return refresh();},
  "click share-evidence":()=>evidenceDialog(lesson.id,{summary:progressOf(lesson.id).application||""}),
  "submit evidence":async form=>{
    const data={unitId:form.dataset.id,summary:val("ev-summary"),result:val("ev-result"),nextStep:val("ev-next"),link:val("ev-link").trim(),shared:document.getElementById("ev-shared").checked};let ok=true;
    for(const [id,key] of [["ev-summary","summary"],["ev-result","result"],["ev-next","nextStep"]])ok=fieldError(id,data[key].trim().length<30?T("Write at least 30 characters.","اكتب 30 حرفًا على الأقل."):"")&&ok;
    ok=fieldError("ev-link",data.link&&!/^https:\/\/\S+\.\S+/.test(data.link)?T("The link must start with https://","يجب أن يبدأ الرابط بـ https://"):"")&&ok;
    if(!ok)return;await request(form.dataset.edit?"PUT":"POST",form.dataset.edit?`/evidence/${form.dataset.edit}`:"/evidence",data);closeDialog();toast(data.shared?T("Shared with your manager.","تمت المشاركة مع مديرك."):T("Saved privately.","حُفظ بشكل خاص."));return refresh();
  },
  "click lesson-feedback":()=>openDialog({title:T("Report a problem","أبلغ عن مشكلة"),body:`<form class="form" id="feedback-form" data-form="lesson-feedback" novalidate>${field({id:"fb-text",label:T("What is unclear or wrong?","ما غير الواضح أو الخاطئ؟"),control:textarea({id:"fb-text",rows:5,max:2000})})}</form>`,foot:`<button class="btn primary" type="submit" form="feedback-form">${T("Send","إرسال")}</button>`}),
  "submit lesson-feedback":async()=>{
    const text=val("fb-text").trim();if(!fieldError("fb-text",text.length<10?T("Write at least 10 characters.","اكتب 10 أحرف على الأقل."):""))return;
    if(signedIn())await request("POST","/feedback",{lesson:lesson.id,text});else{state.issues=[{id:uid("issue"),lessonId:lesson.id,text:text.slice(0,2000),at:new Date().toISOString()},...state.issues].slice(0,200);persist();}
    closeDialog();toast(signedIn()?T("Thank you. The content team will read it.","شكرًا لك. سيقرؤها فريق المحتوى."):T("Saved on this device. You can export it in Settings.","حُفظت على هذا الجهاز ويمكنك تصديرها من الإعدادات."));
  }
});
const val=id=>document.getElementById(id)?.value||"";
export function evidenceDialog(unitId,values={},edit=""){
  openDialog({title:T("Share evidence","شارك دليلًا"),body:`<p class="soft small">${T("Your manager sees only what you write here. Remove client names and confidential data.","يرى مديرك فقط ما تكتبه هنا. احذف أسماء العملاء والبيانات السرية.")}</p><form class="form" id="evidence-form" data-form="evidence" data-id="${esc(unitId)}" data-edit="${esc(edit)}" novalidate>
  ${field({id:"ev-summary",label:T("What did you do?","ماذا فعلت؟"),control:textarea({id:"ev-summary",value:values.summary||"",rows:3})})}${field({id:"ev-result",label:T("What was the result? How do you know?","ما النتيجة؟ وكيف عرفت؟"),control:textarea({id:"ev-result",value:values.result||"",rows:3})})}${field({id:"ev-next",label:T("What will you do next?","ما خطوتك التالية؟"),control:textarea({id:"ev-next",value:values.nextStep||"",rows:2})})}${field({id:"ev-link",label:T("Link to the document","رابط المستند"),optional:true,hint:T("On your company storage, for example SharePoint. Only people with access there can open it.","على مساحة التخزين في شركتك مثل SharePoint. ولا يفتحه إلا من لديه صلاحية هناك."),control:input({id:"ev-link",type:"url",value:values.link||"",hint:true,attrs:'dir="ltr" maxlength="500" placeholder="https://"'})})}
  <label class="check"><input type="checkbox" id="ev-shared"${values.shared===false?"":" checked"}><span>${T("Share with my manager","شارك مع مديري")}</span></label></form>`,foot:`<button class="btn primary" type="submit" form="evidence-form">${T("Save","حفظ")}</button>`});
}
