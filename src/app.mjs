import {dateLabel,downloadFile,esc} from "./core/dom.mjs";
import {REFLECTION_MIN,mergeProgress,safeFilename,validYoutubeId,validateTextFields} from "./core/engine.mjs";
import {validateImport} from "./core/state.mjs";
import {T,adoptExternalChange,flushSnapshot,getLesson,lessonList,number,openRecord,persist,recordKey,rememberedAccount,replaceState,resetRecord,route,setRoute,state,tr,upsertProgress} from "./core/store.mjs";
import {connect,flushQueue,team} from "./core/team.mjs";
import {academyUnits} from "./data/academy.mjs";
import {cases,tools} from "./data/practice.mjs";
import {questionBank} from "./data/questions.mjs";
import {academyPage} from "./pages/academy.mjs";
import {countCompleted,exportBackup,profilePage,refreshStorageHealth,settingsPage} from "./pages/account.mjs";
import {adminPage,editContent,sourceExport} from "./pages/content.mjs";
import {achievementsPage,addNote,assessmentItems,assessmentPage,certificatePage,editNote,notesPage,progressPage} from "./pages/growth.mjs";
import {homePage,welcomePage} from "./pages/home.mjs";
import {aboutPage,helpPage,legalPage,notFoundPage,sourcesPage} from "./pages/info.mjs";
import {cleanupPlayer,lessonPage,loadVideo,refreshCompletion,startQuiz,submitQuiz} from "./pages/lesson.mjs";
import {leadershipPage,libraryPage} from "./pages/library.mjs";
import {planPage,savePlan} from "./pages/plan.mjs";
import {capstoneFields,capstonePage,casePage,getFieldValues,practicePage,showFieldErrors,toolkitPage} from "./pages/practice.mjs";
import {searchPage} from "./pages/search.mjs";
import {retrySectorCheck,saveSectorAnswer,sectorsPage,submitSectorCheck} from "./pages/sectors.mjs";
import {leaveTeam,setTeamRender,teamAction,teamChange,teamPage,teamSubmit} from "./pages/team.mjs";
import {confirmRead,draftApplication,retryUnitQuiz,saveAnswer,saveApplication,submitUnitQuiz,unitPage} from "./pages/unit.mjs";
import {applyTheme,closeModal,confirmDialog,extLink,notice,openModal,settleModal,systemDarkQuery,toast} from "./ui/components.mjs";
import {shell} from "./ui/shell.mjs";

const app=document.getElementById("app");
let pendingImport=null;
systemDarkQuery?.addEventListener?.("change",()=>{if(state.theme!=="light"&&state.theme!=="dark")applyTheme("system");});

function parseRoute(){
 const raw=location.hash.slice(1)||"/",[path,qs=""]=raw.split("?");
 return {path:path.startsWith("/")?path.replace(/\/+$/,"")||"/":"/404",params:new URLSearchParams(qs)};
}
// Page by first path segment. The number is the deepest path each page accepts.
const PAGES={
 "":[0,homePage],home:[1,homePage],welcome:[1,welcomePage],plan:[1,planPage],academy:[2,academyPage],unit:[2,unitPage],sectors:[2,sectorsPage],search:[1,searchPage],
 leadership:[1,leadershipPage],learn:[2,lessonPage],library:[1,()=>libraryPage()],saved:[1,()=>libraryPage(true)],practice:[2,id=>id?casePage(id):practicePage()],toolkit:[2,toolkitPage],
 assessment:[1,assessmentPage],progress:[1,progressPage],notes:[1,notesPage],capstone:[1,capstonePage],achievements:[1,achievementsPage],certificate:[1,certificatePage],
 profile:[1,profilePage],settings:[1,settingsPage],help:[1,helpPage],about:[1,aboutPage],sources:[1,sourcesPage],privacy:[1,()=>legalPage("privacy")],terms:[1,()=>legalPage("terms")],
 admin:[2,adminPage],team:[3,teamPage]
};
// Addresses from earlier releases.
const MOVED={login:"/team",register:"/team","forgot-password":"/team","reset-password":"/team",manager:"/team/members"};
function pageForRoute(){
 const [name="",...rest]=route.path.split("/").filter(Boolean),page=Object.hasOwn(PAGES,name)?PAGES[name]:null;
 if(!page||rest.length+1>Math.max(1,page[0]))return notFoundPage();
 return page[1](...rest);
}
// Pages are rebuilt as a whole, so keyboard focus is put back on the matching control.
function focusKey(){
 const el=document.activeElement;if(!el||el===document.body||!app.contains(el))return "";
 if(el.id)return `#${CSS.escape(el.id)}`;
 if(el.dataset.action)return `[data-action="${el.dataset.action}"]${el.dataset.id?`[data-id="${CSS.escape(el.dataset.id)}"]`:""}`;
 return "";
}
let renderedPath="";
function render({keepScroll=false,focus=""}={}){
 const scroll=window.scrollY,previous=keepScroll?focusKey():"";
 cleanupPlayer();setRoute(parseRoute());
 const moved=MOVED[route.path.slice(1)];if(moved){history.replaceState(null,"",`#${moved}`);setRoute(parseRoute());}
 if(!state.language&&route.path!=="/welcome")setRoute({path:"/welcome",params:new URLSearchParams()});
 const root=document.documentElement,language=state.language||"ar";
 root.lang=language;root.dir=language==="ar"?"rtl":"ltr";
 root.classList.toggle("reduced-motion",state.reducedMotion);root.classList.toggle("high-contrast",state.highContrast);applyTheme(state.theme);
 document.body.classList.remove("nav-open","modal-open");settleModal(false);
 if(!route.path.startsWith("/team"))leaveTeam();
 app.innerHTML=shell(pageForRoute());
 document.title=`${document.querySelector("main h1")?.textContent||"KAD ELEVATE"} | KAD ELEVATE Academy`;
 window.scrollTo(0,keepScroll?scroll:0);
 const target=document.querySelector(focus||previous||"none")||(!keepScroll&&renderedPath&&renderedPath!==route.path?document.getElementById("main"):null);
 target?.focus({preventScroll:!focus});
 document.querySelector(".admin-tabs .active")?.scrollIntoView({block:"nearest",inline:"center"});
 renderedPath=route.path;
 if(route.path==="/settings")refreshStorageHealth();
}
// For updates that arrive on their own: an open dialog is never replaced under the user.
let viewIsStale=false;
function refreshView(){if(document.querySelector(".modal")){viewIsStale=true;return;}render({keepScroll:true});}
document.addEventListener("kad:modal-closed",()=>{if(viewIsStale){viewIsStale=false;render({keepScroll:true});}});
setTeamRender(refreshView);
function navigate(path){if(location.hash===`#${path}`)render();else location.hash=path;}
document.addEventListener("click",async event=>{
 const section=event.target.closest("[data-section]");
 if(section){event.preventDefault();document.getElementById(section.dataset.section)?.scrollIntoView({behavior:state.reducedMotion?"auto":"smooth",block:"start"});return;}
 const skip=event.target.closest(".skip-link");if(skip){event.preventDefault();document.getElementById("main").focus();return;}
 const el=event.target.closest("[data-action]");if(!el)return;
 const action=el.dataset.action,id=el.dataset.id;
 if(action==="close-modal-backdrop"&&event.target!==el)return;
 if(el.tagName==="A"||el.tagName==="BUTTON")event.preventDefault();
 switch(action){
  case "toggle-menu":{
   const open=document.body.classList.toggle("nav-open");el.setAttribute("aria-expanded",String(open));
   if(open)document.querySelector(".sidebar .nav-link")?.focus();break;
  }
  case "close-menu":document.body.classList.remove("nav-open");document.querySelector(".mobile-menu")?.setAttribute("aria-expanded","false");break;
  case "choose-language":{
   const lang=el.dataset.lang;
   if(lang!=="ar"&&lang!=="en")break;
   state.language=lang;persist();
   toast(T("Language saved on this device. Progress is preserved.","حُفظت اللغة على هذا الجهاز. التقدم محفوظ."));
   const wanted=location.hash.slice(1);navigate(wanted&&wanted!=="/welcome"?wanted:"/");
   break;
  }
  case "language":state.language=state.language==="ar"?"en":"ar";persist();render({keepScroll:true});break;
  case "save-lesson":{
   if(!getLesson(id))break;
   state.saved=state.saved.includes(id)?state.saved.filter(x=>x!==id):[...state.saved,id];persist();
   document.querySelectorAll(`[data-action="save-lesson"][data-id="${id}"]`).forEach(btn=>{btn.classList.toggle("is-saved",state.saved.includes(id));btn.setAttribute("aria-pressed",String(state.saved.includes(id)));});
   if(route.path==="/saved")render({keepScroll:true});
   toast(state.saved.includes(id)?T("Lesson saved.","تم حفظ الدرس."):T("Lesson removed from saved items.","أُزيل الدرس من المحفوظات."));
   break;
  }
  case "start-quiz":case "retry-quiz":startQuiz(id);break;
  case "focus-reflection":document.getElementById("lesson-reflection")?.focus();document.getElementById("reflection")?.scrollIntoView({behavior:state.reducedMotion?"auto":"smooth",block:"start"});break;
  case "save-reflection":{
   const p=upsertProgress(id);p.reflection=document.getElementById("lesson-reflection").value.slice(0,4000);persist();refreshCompletion(id);
   toast(T("Reflection saved on this device.","تم حفظ التأمل على هذا الجهاز."));break;
  }
  case "quick-note":if(addNote(document.getElementById("quick-note").value,id)){document.getElementById("quick-note").value="";toast(T("Idea added to your notes.","أُضيفت الفكرة إلى ملاحظاتك."));}else toast(T("Write a note first.","اكتب ملاحظة أولًا."),"info");break;
  case "edit-note":editNote(id);break;
  case "delete-note":if(await confirmDialog(T("Delete this note?","حذف هذه الملاحظة؟"),T("This removes the local note. Exported copies will not change.","سيحذف هذا الملاحظة المحلية دون تغيير النسخ المصدرة."),T("Delete note","احذف الملاحظة"))){state.notes=state.notes.filter(n=>n.id!==id);persist();render({keepScroll:true});toast(T("Note deleted.","تم حذف الملاحظة."));}break;
  case "export-notes":downloadFile("KAD-notes.txt",state.notes.map(n=>`${dateLabel(n.at,state.language)}\n${getLesson(n.lessonId)?tr(getLesson(n.lessonId).title):""}\n${n.text}`).join("\n\n--------------------\n\n"));break;
  case "download-tool":{
   const t=tools.find(t=>t.id===id),form=document.getElementById("tool-form");if(!t||!form)break;
   const values=getFieldValues(form,t.fields);state.toolValues[id]=values;persist();
   downloadFile("KAD-"+safeFilename(id)+".txt",`${tr(t.title)}\nKAD Growth | Personal working canvas\n\n`+t.fields.map(f=>`${tr(f.label)}\n${values[f.id]||"—"}`).join("\n\n"));break;
  }
  case "export-data":exportBackup();break;
  case "export-sources":downloadFile("KAD-content-register.json",JSON.stringify(sourceExport(),null,2),"application/json");break;
  case "export-questions":downloadFile("KAD-bilingual-question-bank.json",JSON.stringify({version:1,notice:"Original formative topic-aligned questions; not official provider exams.",questions:questionBank},null,2),"application/json");break;
  case "export-issues":downloadFile("KAD-local-issue-reports.json",JSON.stringify({notice:"Locally saved; never sent by the application.",issues:state.issues},null,2),"application/json");break;
  case "reset-data":
   if(await confirmDialog(T("Reset all local learning data?","إعادة ضبط كل بيانات التعلم المحلية؟"),T("This deletes the current browser record, including notes and progress. Export a backup before proceeding.","سيحذف سجل المتصفح الحالي، بما فيه الملاحظات والتقدم. صدّر نسخة قبل المتابعة."),T("Reset this device","إعادة ضبط هذا الجهاز"))){
    await resetRecord();render();toast(T("Local data reset.","تمت إعادة ضبط البيانات المحلية."));
   }break;
   case "close-modal":case "close-modal-backdrop":closeModal();pendingImport=null;break;
   case "import-replace":
    if(pendingImport){replaceState(pendingImport);pendingImport=null;closeModal();render();toast(T("Backup imported.","تم استيراد النسخة."));}
    break;
   case "import-merge":{
    if(!pendingImport)break;
    const incoming=pendingImport;pendingImport=null;
    state.progress=mergeProgress(state.progress,incoming.progress);
    for(const [id,inc] of Object.entries(incoming.unitProgress||{})){
     const cur=state.unitProgress?.[id];if(!state.unitProgress)state.unitProgress={};
     if(!cur){state.unitProgress[id]=inc;continue;}
     state.unitProgress[id]={...cur,...inc,readConfirmed:Boolean(cur.readConfirmed||inc.readConfirmed),bestScore:Math.max(cur.bestScore||0,inc.bestScore||0),application:(String(inc.application||"").trim().length>String(cur.application||"").trim().length?inc.application:cur.application),attempts:[...(cur.attempts||[]),...(inc.attempts||[])].slice(-20),completedAt:cur.completedAt||inc.completedAt||null};
    }
    const seen=new Set(state.notes.map(n=>n.id));
    for(const n of incoming.notes||[])if(!seen.has(n.id)){state.notes.push(n);seen.add(n.id);}
    state.saved=[...new Set([...(state.saved||[]),...(incoming.saved||[])])];
    for(const [k,v] of Object.entries(incoming.quizDrafts||{}))if(!state.quizDrafts[k])state.quizDrafts[k]=v;
    for(const [k,v] of Object.entries(incoming.practices||{}))if(!state.practices[k])state.practices[k]=v;
    for(const [k,v] of Object.entries(incoming.toolValues||{}))if(!state.toolValues[k])state.toolValues[k]=v;
    if(!state.capstone?.fields||Object.keys(state.capstone.fields).length===0)state.capstone=incoming.capstone||state.capstone;
    persist();closeModal();render({keepScroll:true});toast(T("Records merged. Best evidence kept.","دُمجت السجلات مع الاحتفاظ بأفضل الأدلة."));
    break;
   }
  case "edit-content":editContent(id);break;
  case "reset-content":delete state.contentOverrides[id];persist();closeModal();render({keepScroll:true});toast(T("Original source restored.","تمت استعادة المصدر الأصلي."));break;
  case "print":window.print();break;
  case "load-video":loadVideo(id);break;
  case "load-unit-video":{
   const mount=document.getElementById("unit-video-mount");const vid=el.dataset.video;
   if(!mount||!validYoutubeId(vid))break;
   if(location.protocol==="file:"){mount.innerHTML=notice(`${T("For embedded playback open the site through a local server or a hosted URL.","للتشغيل المضمّن افتح الموقع عبر خادم محلي أو رابط مستضاف.")} ${extLink(`https://www.youtube.com/watch?v=${vid}`,T("Open on YouTube","افتح على يوتيوب"))}`,"warning");break;}
   mount.innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(vid)}?rel=0&modestbranding=1&hl=${state.language}" title="${esc(el.dataset.title||"")}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen loading="lazy"></iframe>`;
   break;
  }
  case "retry-unit-quiz":retryUnitQuiz(id);render({keepScroll:true});document.getElementById("unit-check")?.scrollIntoView({block:"start"});break;
  case "retry-sector":retrySectorCheck(id);render({keepScroll:true});break;
  default:await teamAction(action,id);
 }
});
document.addEventListener("submit",async event=>{
 const form=event.target;
 if(!(form instanceof HTMLFormElement))return;
 event.preventDefault();
 const data=new FormData(form);
 if(await teamSubmit(form,data,event.submitter))return;
 switch(form.id){
  case "global-search":case "page-search":navigate("/search?q="+encodeURIComponent(String(data.get("q")||"").trim()));break;
  case "library-filter":{
   const params=new URLSearchParams();for(const k of ["q","lang","module"]){const v=String(data.get(k)||"");if(v&&v!=="all")params.set(k,v);}
   navigate(`${route.path}?${params}`);break;
  }
  case "quiz-form":submitQuiz(form);break;
  case "unit-quiz-form":if(submitUnitQuiz(form.dataset.id))render({keepScroll:true,focus:"#unit-result"});break;
  case "unit-application-form":if(saveApplication(form.dataset.id,String(data.get("application")||"")))render({keepScroll:true});break;
  case "sector-form":if(submitSectorCheck(form.dataset.id))render({keepScroll:true,focus:"#sector-check"});break;
  case "plan-form":savePlan(data);render();toast(T("Your plan is ready.","خطتك جاهزة."));break;
  case "practice-form":{
   const c=cases.find(c=>c.id===form.dataset.id),intent=event.submitter?.value||"draft",values=getFieldValues(form,c.fields),rubric=c.rubric.map((r,i)=>data.has("rubric-"+i)?i:null).filter(i=>i!==null);
   const missing=validateTextFields(values,c.fields,30);showFieldErrors(c.fields,intent==="submit"?missing:[],30);
   if(intent==="submit"&&(missing.length||rubric.length!==c.rubric.length)){document.getElementById("practice-error").textContent=T("Complete every response and confirm all self-review statements before submitting.","أكمل كل الإجابات وأكد جميع بنود المراجعة الذاتية قبل التسليم.");return;}
   state.practices[c.id]={fields:values,rubric,status:intent==="submit"?"submitted":"draft",updatedAt:new Date().toISOString()};
   persist();render({keepScroll:true});toast(intent==="submit"?T("Practice submitted locally; no manager approval is implied.","تم تسليم التطبيق محليًا؛ دون ادعاء اعتماد المدير."):T("Practice draft saved.","حُفظت مسودة التطبيق."));break;
  }
  case "tool-form":{
   const tool=tools.find(t=>t.id===form.dataset.id);state.toolValues[tool.id]=getFieldValues(form,tool.fields);persist();toast(T("Canvas saved.","تم حفظ النموذج."));break;
  }
  case "assessment-form":{
   const values={},missing=[];
   assessmentItems.forEach(([id])=>{const v=data.get(id);if(v===null)missing.push(id);else values[id]=Number(v);});
   if(missing.length){document.getElementById("assessment-error").textContent=T("Choose a rating or Not observed for each behavior.","اختر درجة أو «لم ألاحظه» لكل سلوك.");form.querySelector(`input[name="${missing[0]}"]`)?.focus();return;}
   state.assessments[form.dataset.phase]={values,focus:String(data.get("focus")||"").trim().slice(0,1000),at:new Date().toISOString()};
   persist();toast(T("Self-reflection saved. It is separate from quiz scores.","تم حفظ المراجعة الذاتية بشكل منفصل عن درجات الاختبارات."));break;
  }
  case "note-form":if(addNote(String(data.get("text")||""),String(data.get("lessonId")||""))){render({keepScroll:true});toast(T("Note added.","أُضيفت الملاحظة."));}break;
  case "edit-note-form":{
   const n=state.notes.find(n=>n.id===form.dataset.id),text=String(data.get("text")||"").trim();
   if(n&&text){n.text=text.slice(0,4000);n.updatedAt=new Date().toISOString();persist();closeModal();render({keepScroll:true});toast(T("Note updated.","تم تحديث الملاحظة."));}break;
  }
  case "capstone-form":{
   const intent=event.submitter?.value||"draft",values=getFieldValues(form,capstoneFields),missing=validateTextFields(values,capstoneFields,40),honest=data.has("honest");
   showFieldErrors(capstoneFields,intent==="submit"?missing:[],40);
   if(intent==="submit"&&(missing.length||!honest)){document.getElementById("capstone-error").textContent=T("Complete all six fields (40 characters each) and confirm the declaration.","أكمل الحقول الستة (40 حرفًا لكل منها) وأكد الإقرار.");return;}
   state.capstone={fields:values,honest,status:intent==="submit"?"submitted":"draft",updatedAt:new Date().toISOString()};
   persist();render({keepScroll:true});toast(intent==="submit"?T("Impact challenge submitted locally.","تم تسليم تحدي الأثر محليًا."):T("Impact challenge draft saved.","حُفظت مسودة تحدي الأثر."));break;
  }
  case "profile-form":{
   state.profile.name=String(data.get("name")||"").trim().slice(0,100);savePlan(data);
   persist();render({keepScroll:true});toast(T("Your preferences are saved locally.","تفضيلاتك محفوظة محليًا."));break;
  }
  case "issue-form":{
   const text=String(data.get("text")||"").trim();if(text.length<10)return;
   state.issues.push({id:globalThis.crypto?.randomUUID?.()||`issue-${Date.now()}`,type:String(data.get("type")),text:text.slice(0,4000),at:new Date().toISOString()});
   persist();form.reset();toast(T("Report saved locally. It has not been sent.","حُفظ التقرير محليًا ولم يُرسل."));break;
  }
  case "question-selector":navigate("/admin/questions?lesson="+encodeURIComponent(String(data.get("lesson")||"")));break;
  case "content-edit-form":{
   const id=form.dataset.id,videoId=String(data.get("youtubeId")||"").trim();
   if(!validYoutubeId(videoId)){document.getElementById("content-error").textContent=T("Enter a valid 11-character YouTube ID, not a full URL.","أدخل معرّف يوتيوب صحيحًا من 11 حرفًا، وليس رابطًا كاملًا.");return;}
   state.contentOverrides[id]={youtubeId:videoId,note:String(data.get("note")||"").slice(0,2000),reviewedAt:null};
   persist();closeModal();render({keepScroll:true});toast(T("Local override saved. Source and quiz alignment need review.","حُفظ التعديل محليًا. تلزم مراجعة المصدر وتوافق الاختبار."));break;
  }
 }
});
document.addEventListener("change",async event=>{
 const el=event.target;
 if(el.matches('input[type="radio"]')&&el.closest("#quiz-form")){
  const id=el.closest("#quiz-form").dataset.id,draft=state.quizDrafts[id];if(!draft||draft.submitted)return;
  draft.answers[el.name]=el.value;persist();
  document.querySelectorAll(`input[name="${el.name}"]`).forEach(r=>r.closest(".quiz-option").classList.toggle("selected",r.checked));
  document.getElementById("answered-count").textContent=`${number(Object.keys(draft.answers).length)} / ${number(questionBank[id].length)}`;
 }
 if(el.type==="radio"&&el.closest("#unit-quiz-form,#sector-form")){
  const form=el.form;(form.id==="unit-quiz-form"?saveAnswer:saveSectorAnswer)(form.dataset.id,el.name,el.value);
  form.querySelectorAll(`input[name="${el.name}"]`).forEach(r=>r.closest(".quiz-option").classList.toggle("selected",r.checked));return;
 }
 if(el.id==="unit-read"){confirmRead(el.dataset.id,el.checked);render({keepScroll:true});return;}
 if(el.dataset.skill){state.skillRatings[el.dataset.skill]=Number(el.value);persist();render({keepScroll:true});document.querySelector(`[name="${el.name}"][value="${el.value}"]`)?.focus({preventScroll:true});return;}
 if(teamChange(el))return;
  if(el.dataset.setting){
  const key=el.dataset.setting;
  if(["reducedMotion","highContrast"].includes(key)){state[key]=Boolean(el.checked);persist();document.documentElement.classList.toggle(key==="reducedMotion"?"reduced-motion":"high-contrast",el.checked);toast(T("Preference saved.","تم حفظ التفضيل."));}
  if(key==="theme"){state.theme=el.value;persist();applyTheme(state.theme);toast(T("Preference saved.","تم حفظ التفضيل."));}
 }
 if(el.id==="import-data"&&el.files?.[0]){
  const file=el.files[0];
  try{
   if(file.size>6000000)throw new Error("Too large");
   const imported=validateImport(JSON.parse(await file.text()));
   // Restrict data keyed by known curriculum identifiers before it reaches the UI.
   const lessonIds=new Set(lessonList.map(l=>l.id)),caseIds=new Set(cases.map(c=>c.id)),toolIds=new Set(tools.map(t=>t.id));
   const unitIds=new Set(academyUnits.map(unit=>unit.id));
   for(const field of ["progress","quizDrafts","contentOverrides","questionOverrides","lessonFlags"])if(Object.keys(imported[field]).some(id=>!lessonIds.has(id)))throw new Error("Unknown lesson");
   if(Object.keys(imported.unitProgress||{}).some(id=>!unitIds.has(id)))throw new Error("Unknown unit");
   if(Object.keys(imported.practices).some(id=>!caseIds.has(id))||Object.keys(imported.toolValues).some(id=>!toolIds.has(id))||imported.saved.some(id=>!lessonIds.has(id)))throw new Error("Unknown record");
   for(const [id,d] of Object.entries(imported.quizDrafts)){
    const qs=questionBank[id],ids=new Set(qs.map(q=>q.id));
    if(!Array.isArray(d.order)||d.order.length!==qs.length||new Set(d.order).size!==qs.length||d.order.some(qid=>!ids.has(qid))||!d.answers||!d.optionOrder)throw new Error("Invalid quiz draft");
    for(const q of qs){if(!Array.isArray(d.optionOrder[q.id])||d.optionOrder[q.id].length!==4||new Set(d.optionOrder[q.id]).size!==4||d.optionOrder[q.id].some(oid=>!q.options.some(o=>o.id===oid)))throw new Error("Invalid options");}
   }
   const currentDone=countCompleted(state.progress),incomingDone=countCompleted(imported.progress);
   pendingImport=imported;
   openModal(T("Import learning record","استيراد سجل التعلم"),`<p>${T("Compare before choosing. Imported data is user-controlled and not independently verified.","قارن قبل الاختيار. البيانات المستوردة يتحكم بها المستخدم وليست متحققًا منها مستقلًا.")}</p><div class="backup-meta"><span>${T("This device","هذا الجهاز")}</span><strong>${number(currentDone)} / ${number(lessonList.length)}</strong></div><div class="backup-meta"><span>${T("Backup file","ملف النسخة")}</span><strong>${number(incomingDone)} / ${number(lessonList.length)}</strong></div><p class="small muted">${T("Merge keeps the best of both: best scores take the maximum, reflections keep the richer entry, and notes are combined. Replace discards this device's record.","الدمج يحتفظ بأفضل ما في النسختين: تُؤخذ أعلى الدرجات، ويُحتفظ بالتأمل الأكثر اكتمالًا، وتُدمج الملاحظات. الاستبدال يحذف سجل هذا الجهاز.")}</p><div class="form-actions"><button class="btn btn-outline" data-action="close-modal">${T("Cancel","إلغاء")}</button><button class="btn btn-dark" data-action="import-merge">${T("Merge","دمج")}</button><button class="btn btn-red" data-action="import-replace">${T("Replace","استبدال")}</button></div>`);
  }catch{toast(T("This file is not a valid compatible KAD backup. No data was changed.","هذا الملف ليس نسخة KAD متوافقة وصحيحة. لم تتغير البيانات."),"error");}
  el.value="";
 }
});
document.addEventListener("input",event=>{
 if(event.target.id==="unit-application"){draftApplication(event.target.dataset.id,event.target.value);return;}
 if(event.target.id!=="lesson-reflection")return;
 const id=event.target.dataset.id, value=event.target.value.slice(0,4000);
 // Save synchronously so immediate navigation, export, or page close cannot lose the last keystroke.
 upsertProgress(id).reflection=value;persist();
 const counter=document.getElementById("reflection-length");
 if(counter)counter.textContent=`${number(value.trim().length)} / ${number(REFLECTION_MIN)} ${T("minimum characters","حرفًا كحد أدنى")}`;
 refreshCompletion(id);
});
document.addEventListener("keydown",event=>{
 if(event.key==="Escape"){
  if(document.querySelector(".modal"))closeModal();
  document.body.classList.remove("nav-open");
 }
 if(event.key==="/"&&!["INPUT","TEXTAREA","SELECT"].includes(event.target.tagName)){
  event.preventDefault();document.getElementById("search-all")?.focus();
 }
 if(event.key==="Tab"&&document.querySelector(".modal")){
  const f=[...document.querySelectorAll(".modal button:not([disabled]),.modal input:not([disabled]),.modal textarea,.modal select,.modal a[href]")];
  const first=f[0],last=f.at(-1);
  if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
  else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
 }
});
window.addEventListener("hashchange",()=>render());
window.addEventListener("pagehide",()=>{flushSnapshot();cleanupPlayer();});
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")flushSnapshot();});
window.addEventListener("storage",event=>{if(adoptExternalChange(event)&&!["INPUT","TEXTAREA","SELECT"].includes(document.activeElement?.tagName))refreshView();});
window.addEventListener("online",async()=>{if(team.user&&state.teamQueue?.length&&await flushQueue())refreshView();});

async function start(){
 const {restored}=await openRecord(rememberedAccount());
 render();
 if(restored)toast(T("Your saved record was restored on this device.","تمت استعادة سجلك المحفوظ على هذا الجهاز."));
 const before=recordKey,status=/^https?:$/.test(location.protocol)?await connect():"personal";
 if(status==="ended")toast(T("Your team session ended. This is Personal mode.","انتهت جلسة الفريق. أنت الآن في الوضع الشخصي."),"info");
 const typing=["INPUT","TEXTAREA","SELECT"].includes(document.activeElement?.tagName);
 if(before!==recordKey||route.path.startsWith("/team")||status==="signed-in"&&!typing)refreshView();
}
start();
