import {groups,grades} from "../core/positions.mjs";
import {roadmap} from "../core/roadmap.mjs";
import {supabase as db} from "../core/supabase.mjs";
import {esc} from "../core/dom.mjs";
import {on,refresh} from "../core/kit.mjs";
import {T,tr,state,nMinutes} from "../core/store.mjs";
import {lessonCard,loadLesson} from "../core/content.mjs";
import {button} from "../ui/components.mjs";

let preview=null,channel=null,posting=false;
const label=()=>T("My roadmap","خطة تطويري");
const paths=()=>({student:T("Student","طالب"),graduate:T("Graduate","خريج"),employee:T("Employee","موظف")});
const goals=()=>({communication:T("Communication","التواصل"),digital:T("Digital productivity","الإنتاجية الرقمية"),ai:T("AI at work","الذكاء الاصطناعي في العمل")});
const opts=items=>Object.entries(items).map(([id,text])=>`<option value="${esc(id)}">${esc(text)}</option>`).join("");
const submit=text=>button(text,{type:"submit",variant:"primary"});
const action=(text,name)=>button(text,{action:"road-"+name});
const notice=text=>{const el=document.getElementById("road-msg");if(el){el.textContent=text;el.scrollIntoView({block:"nearest"});}};
const checked=({data,error})=>{if(error)throw error;return data;};
const title=id=>esc(tr(lessonCard(id)?.title));
const invalid=()=>T("Could not save. Check your connection and try again.","تعذّر الحفظ. راجع الاتصال وحاول مرة أخرى.");
async function run(fn){
  if(posting)return;
  posting=true;
  try{await fn();}catch{notice(invalid());}finally{posting=false;}
}
function picker(live){
 const names=["متدرب","مبتدئ","متوسط","أول","قائد فريق","رئيس وحدة","مدير قسم","مدير قطاع"];
 return `<form class="card form stack" data-form="road-profile">
 ${live?`<label>${T("Full name","الاسم الكامل")}<input class="input" name="fullname" required minlength="2" maxlength="100" autocomplete="name"></label>`:""}
 <label>${T("I am a","نوع الحساب")}<select class="select" name="kind" data-change="road-kind"><option value="trainee">${T("Trainee","متدرب")}</option><option value="employee">${paths().employee}</option></select></label>
 <label id="road-edu">${T("Education","الحالة الدراسية")}<select class="select" name="education" data-change="road-kind">${opts({student:paths().student,graduate:paths().graduate})}</select></label>
 <label id="road-days">${T("Training length in days","مدة التدريب بالأيام")}<select class="select" name="duration"><option>30</option><option>45</option><option>60</option></select></label>
 <label id="road-grade" hidden>${T("Grade","الدرجة الوظيفية")}<select class="select" name="grade">${opts(Object.fromEntries(grades.map((g,i)=>[g,T(g,names[i])])))}</select></label>
 <p class="soft" id="road-hint">${hint("student")}</p>
 <label>${T("Current or target position","الوظيفة الحالية أو المستهدفة")}<select class="select" name="job" required><option value="">${T("Select a position","اختر الوظيفة")}</option>${groups.map(g=>`<optgroup label="${esc(tr(g))}">${opts(Object.fromEntries(g.jobs.map(j=>[j.id,tr(g)+" · "+tr(j)])))}</optgroup>`).join("")}</select></label>
 <label>${T("First development goal","أولوية التطوير")}<select class="select" name="goal">${opts(goals())}</select></label>
 ${submit(live?T("Submit my profile","تسجيل بياناتي"):T("Preview my roadmap","معاينة خطتي"))}</form>`;
}
function hint(kind){
 if(kind==="student")return T("Build workplace habits and present a small portfolio project.","تتدرب على مواقف العمل وتعرض مشروعًا صغيرًا لملف أعمالك.");
 if(kind==="graduate")return T("Complete a role-specific brief and handover for review. Hiring requires a separate decision.","نفّذ مهمة في تخصصك وجهّز ملف تسليم للمراجعة. التعيين بقرار مستقل من الشركة.");
 return T("Your request needs HR confirmation. Your job does not grant administrative privileges.","يحتاج الطلب لمراجعة الموارد البشرية. المسمى الوظيفي لا يمنح صلاحيات إدارية.");
}
async function load(){
 if(preview)return model(preview,[],false);
 if(!db||document.querySelector('meta[name="kad-mode"]')?.content!=="personal")return {offline:true};
 try{
  const callback=new URL(location.href);
  let callbackError=false;
  if(callback.searchParams.has("code")){
   const code=callback.searchParams.get("code");
   const flowId=callback.searchParams.get("sb_flow_id");
   try{checked(await db.auth.exchangeCodeForSession(code,flowId?{flowId}:undefined));}
   catch{callbackError=true;}
   finally{
    callback.searchParams.delete("code");callback.searchParams.delete("sb_flow_id");
    history.replaceState(history.state,"",callback);
   }
  }
  const {session}=checked(await db.auth.getSession());
  if(!session){
   const probe=await db.from("kad_journeys").select("id").limit(0).abortSignal(AbortSignal.timeout(4500));
   return {offline:!!probe.error&&probe.error.code!=="42501",callbackError};
  }
  const user=checked(await db.auth.getUser()).user;
  const rows=checked(await db.from("kad_journeys").select("*,kad_milestones(task)").eq("person",user.id));
  const j=rows.find(r=>r.state!=="closed");
  return j?{...await model(j,j.kad_milestones.map(m=>m.task),true),history:rows.filter(r=>r.state==="closed")}:{live:true};
 }catch{return {offline:true,error:true};}
}
async function model(j,done,live){
 const plan=roadmap(j,done);
 return {j,plan,live,lesson:plan.next?await loadLesson(plan.next.id):null};
}
function renderPlan({j,plan,live,lesson,history=[]}){
 const {role,remaining,steps,next,left}=plan;
 const heading=`<p>${paths()[j.path]} · ${esc(tr(role.role))} · ${esc(tr(role.group))} · ${goals()[j.goal]}</p>`;
 if(j.state==="pending")return heading+`<h2>${T("Awaiting HR confirmation","بانتظار اعتماد الموارد البشرية")}</h2><p>${hint(j.path)}</p>`+action(T("Refresh","تحديث"),"reload");
 const reasons={base:T("Foundation for your path","من أساسيات مسارك"),job:T("Selected for your role and grade","حسب وظيفتك ودرجتك"),goal:T("Your development priority","حسب هدفك الشخصي"),apply:T("Put it into practice","تطبيق في العمل")};
 const remainingText=left===null?"":T(` · ${Math.max(0,left)} days left`,` · المتبقي بالأيام ${Math.max(0,left)}`);
 return heading+`<p>${T("Completed","المكتمل")} ${steps.length-remaining.length} / ${steps.length}${remainingText}</p>
 <progress style="width:100%" aria-label="${label()}" value="${steps.length-remaining.length}" max="${steps.length}"></progress>
 ${next?`<section class="stack"><strong>${T("Your next step","خطوتك التالية")} · ${reasons[next.reason]}</strong>
 <h2>${title(next.id)}</h2><p>${nMinutes(lesson.minutes)} · ${esc(tr(lesson.why))}</p>
 <details><summary>${T("Open the activity","افتح التدريب")}</summary>
 <article class="lesson-body stack"><p>${esc(tr(lesson.case))}</p>
 <ol>${lesson.steps.map(x=>`<li>${esc(tr(x))}</li>`).join("")}</ol><p>${esc(tr(lesson.strong))}</p>
 <a href="#/lesson/${next.id}">${T("Full lesson in personal mode","الدرس الكامل في الوضع الشخصي")}</a>
 ${live?`<p>${T("Self-reported practice, separate from certified results.","تسجيل ذاتي للتطبيق، منفصل عن نتائج الشهادات.")}</p>${action(T("I practiced this step","طبّقت الخطوة"),"done")}`:""}</article></details></section>`:
 `<h2>${remaining.length?T("Training period ended","انتهت مدة التدريب"):T("Roadmap completed","أكملت الخطة")}</h2>`}
 <details><summary>${T("View the plan","عرض الخطة")}</summary><ol>${steps.map(s=>`<li>${remaining.includes(s)?"":"✓ "}${title(s.id)}</li>`).join("")}</ol></details>
 <h2>${T("Practical outcome","الناتج العملي")}</h2><p>${j.path==="employee"?T("Document one process improvement with before and after measures.","وثّق تحسينًا في إجراء من شغلك، وقارن النتيجة قبل التطبيق وبعده."):hint(j.path)}</p>
 ${live&&(!remaining.length||next)&&left!==0&&(left===null||left>0)?`<form class="form" data-form="road-file"><label>${T("Private work sample · PDF up to 5 MiB · no client information","ملف أعمال خاص بك فقط · PDF حتى 5 ميجابايت · بدون بيانات عملاء")}<input class="input" type="file" name="work" required accept="application/pdf"></label>${submit(T("Save privately","حفظ خاص"))}</form>`:""}
 ${history.map(r=>`<p>${T("Previous path","مسار سابق")} · ${paths()[r.path]} · ${r.kad_milestones.length}</p>`).join("")}
 ${live?action(T("Check server record","مراجعة سجل الخادم"),"verify"):action(T("Back to sign in or change preview","العودة للتسجيل أو تغيير المعاينة"),"reset")}`;
}
function stop(){if(channel){db.removeChannel(channel);channel=null;}}
export const page={
 title:label,load,
 view(_,data){
  const {live,j,offline,error,callbackError}=data;
  const auth=`<form class="form" data-form="road-login"><label>${T("Email","البريد الإلكتروني")}<input class="input" type="email" name="email" required autocomplete="email" dir="ltr"></label>${submit(T("Email me a registration or sign-in link","أرسل رابط التسجيل أو الدخول"))}</form>`;
  return `<div class="page read stack road-page"><h1 tabindex="-1">${label()}</h1>
  ${!live?`<p>${offline?T("Cloud registration is not available yet. Preview only. Nothing is saved.","التسجيل السحابي غير متاح حاليًا. المعاينة لا تحفظ بياناتك."):T("Preview only. Sign in to save your path.","معاينة فقط. سجّل الدخول لحفظ مسارك.")}</p>`:""}
  <p role="status" id="road-msg">${callbackError?T("This sign-in link could not be opened. Request a new link in this browser.","تعذر فتح رابط الدخول. اطلب رابطًا جديدًا من هذا المتصفح."):""}</p>
  ${!live&&!offline&&!j?auth:""}${j?renderPlan(data):picker(live)}
  ${live||error?action(T("Sign out","تسجيل الخروج"),"logout"):""}</div>`;
 },
 after(_,data){
  stop();
  if(document.querySelector('[data-form="road-profile"]'))document.querySelector('[name="kind"]').dispatchEvent(new Event("change",{bubbles:true}));
  if(data.live&&data.j){
   const id=data.j.id;
   channel=db.channel("journey-"+id).on("postgres_changes",{event:"UPDATE",schema:"public",table:"kad_journeys",filter:"id=eq."+id},()=>refresh({fields:false})).subscribe();
  }
 },leave(){stop();preview=null;this.data=null;}
};
on({
 "change road-kind":el=>{
  const f=el.form,employee=f.elements.kind.value==="employee",kind=employee?"employee":f.elements.education.value;
  for(const [id,hide] of [["edu",employee],["grade",!employee],["days",kind!=="student"]])document.getElementById("road-"+id).hidden=hide;
  document.getElementById("road-hint").textContent=hint(kind);
 },
 "submit road-profile":f=>run(async()=>{
   const v=Object.fromEntries(new FormData(f)),path=v.kind==="trainee"?v.education:"employee";
   const j={path,goal:v.goal,job:v.job,grade:path==="employee"?v.grade:path==="graduate"?"junior":"intern",days:path==="student"?Number(v.duration):null,state:"active",started:new Date().toISOString().slice(0,10)};
   if(page.data.live)checked(await db.rpc("kad_enroll",{kind:path,duration:j.days,student_name:v.fullname.trim(),position_code:j.job,level_code:j.grade,priority:j.goal}));
   else preview=j;
   await refresh({fields:false});
 }),
 "submit road-login":f=>run(async()=>{
   checked(await db.auth.signInWithOtp({email:f.elements.email.value.trim(),options:{emailRedirectTo:location.origin+"/"}}));
   notice(T("Open the email link in this browser.","افتح رابط البريد من نفس المتصفح."));
 }),
 "click road-done":()=>run(async()=>{
   const {j,plan}=page.data;
   const r=await db.from("kad_milestones").insert({journey:j.id,task:plan.next.id});
   if(r.error?.code!=="23505")checked(r);await refresh({fields:false});
 }),
 "submit road-file":f=>run(async()=>{
   const file=f.elements.work.files[0],j=page.data.j;
   if(!file||file.size>5242880||file.type!=="application/pdf"||await file.slice(0,5).text()!=="%PDF-")return notice(T("Choose a PDF up to 5 MiB.","اختر ملف PDF حتى 5 ميجابايت."));
   checked(await db.storage.from("kad-work").upload(j.person+"/"+j.id+"/"+crypto.randomUUID()+".pdf",file));
   f.reset();notice(T("Saved privately.","تم الحفظ بشكل خاص."));
 }),
 "click road-verify":()=>run(async()=>{
   const {j}=page.data;
   const result=await db.from("kad_milestones").select("task",{count:"exact",head:true}).eq("journey",j.id);
   if(result.error)throw result.error;
   notice(T("Self-reported steps on server: ","عدد الخطوات المسجلة ذاتيًا على الخادم ")+result.count);
 }),
 "click road-reset":()=>{preview=null;return refresh({fields:false});},
 "click road-reload":()=>refresh({fields:false}),
 "click road-logout":()=>run(async()=>{stop();checked(await db.auth.signOut({scope:"local"}));await refresh({fields:false});})
});
