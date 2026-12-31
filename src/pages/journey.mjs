import {availableDivisions,availableDepartments,availableJobs,allowedGrades,gradeNames,roleLabel,findRole,priorityOptions,validProfile,validIntake} from "../core/intake.mjs";
import {roadmap} from "../core/roadmap.mjs";
import {supabase as db} from "../core/supabase.mjs";
import {downloadFile,esc,today} from "../core/dom.mjs";
import {on,refresh} from "../core/kit.mjs";
import {T,tr,isDone,dateText,nMinutes,number} from "../core/store.mjs";
import {copyOfData,fileOf,myFiles,removeAccount,removeFiles} from "../core/cloud.mjs";
import {lessonCard,loadLesson} from "../core/content.mjs";
import {button,confirmDialog} from "../ui/components.mjs";
import {myName} from "../ui/names.mjs";

let preview=null,channel=null,posting=false,review=null,selection={},authEmail="",guestPreview=false;
const label=()=>T("My roadmap","خطة تطويري");
const paths=()=>({student:T("Student","طالب"),graduate:T("Graduate","خريج"),employee:T("Employee","موظف")});
const productionOrigin='https://kad-growth-academy-main.vercel.app';
const authHost=()=>location.origin===productionOrigin||['localhost','127.0.0.1','[::1]'].includes(location.hostname);
const goals=j=>priorityOptions(j.path,j.job,j.grade);
const goalLabel=j=>tr(goals(j)[j.goal])||T("Development priority","أولوية التطوير");
const selected=(items,value="")=>items.map(([id,description])=>`<option value="${esc(id)}" ${id===value?"selected":""}>${esc(description)}</option>`).join("");
const prompt=()=>[["",T("Choose…","اختر…")]];
const select=(name,label,items,value,{hidden=false,disabled=false,change="road-select"}={})=>`<label id="road-${name}" ${hidden?"hidden":""}><span>${label}</span><select class="select" name="${name}" data-change="${change}" ${disabled?"disabled":"required"}>${selected(items,value)}</select></label>`;
const submit=text=>button(text,{type:"submit",variant:"primary"});
const action=(text,name)=>button(text,{action:"road-"+name});
const notice=text=>{const el=document.getElementById("road-msg");if(el){el.textContent=text;el.scrollIntoView({block:"nearest"});}};
const checked=({data,error})=>{if(error)throw error;return data;};
const title=id=>esc(tr(lessonCard(id)?.title));
const invalid=()=>T("Could not save. Check your connection and try again.","تعذّر الحفظ. راجع الاتصال وحاول مرة أخرى.");
async function run(fn){
  if(posting)return;
  posting=true;
  const buttons=[...document.querySelectorAll('.road-page button:not(:disabled)')];buttons.forEach(b=>b.disabled=true);
  try{await fn();}catch(error){
   if(error?.code==='23505'||error?.message?.includes('Already enrolled'))notice(T('A profile already exists. Refresh to open it.','يوجد ملف مسجل بالفعل. حدّث الصفحة لفتحه.'));
   else if(error?.status===429||error?.code==='over_email_send_rate_limit')notice(T('Too many email requests. Wait before sending another.','تم تجاوز عدد طلبات البريد. انتظر قبل إرسال طلب آخر.'));
   else if(error?.code==='NOT_REMOVED'||error?.code==='PGRST202')notice(T('Deleting is not switched on for this server yet. Your account was not deleted. Ask the person who runs the academy.','الحذف غير مفعّل على الخادم بعد. لم يُحذف حسابك. تواصل مع المسؤول عن الأكاديمية.'));
   else if(error?.code==='otp_expired')notice(T('The email code expired. Request a fresh code.','انتهت صلاحية رمز البريد. اطلب رمزًا جديدًا.'));
   else notice(invalid());
  }finally{posting=false;buttons.forEach(b=>{if(b.isConnected)b.disabled=false;});}
}
const pathOf=v=>v.kind==='employee'?'employee':v.kind==='trainee'?v.education:'';
function selectionProfile(v){const path=pathOf(v);return {path,division:v.division||'',department:v.department||'',job:v.job||'',grade:path==='student'?'intern':path==='graduate'?'junior':v.grade||'',goal:v.goal||'',days:path==='student'?Number(v.duration):null,fullName:(v.fullname||'').trim(),state:'active',started:new Date().toISOString().slice(0,10)};}
function picker(live){
 const v=selection,p=selectionProfile(v),path=p.path,employee=path==='employee',trainee=path==='student'||path==='graduate';
 const ds=availableDivisions(path),depts=availableDepartments(path,p.division),jobs=availableJobs(path,p.department),levels=allowedGrades(path,p.job);
 const priorities=Object.entries(priorityOptions(path,p.job,p.grade)).map(([id,x])=>[id,tr(x)]);
 return `<form class="card form stack road-intake" data-form="road-profile">
 <div class="road-section"><h2>${T('1. Your career stage','١. مرحلتك المهنية')}</h2><p class="soft">${T('Choose your real situation today, not the job you hope to hold later.','اختر وضعك الفعلي الآن، وليس المنصب الذي تطمح إليه مستقبلًا.')}</p></div>
 ${live?`<label>${T('Full name','الاسم الكامل')}<input class="input" name="fullname" value="${esc(v.fullname??myName())}" required minlength="2" maxlength="100" autocomplete="name" data-input="road-name"></label>`:''}
 ${select('kind',T('Account type','نوع الحساب'),[...prompt(),['trainee',T('Trainee','متدرب')],['employee',T('Employee','موظف')]],v.kind)}
 ${select('education',T('Education status','الحالة الدراسية'),[...prompt(),['student',T('Current student','طالب يدرس حاليًا')],['graduate',T('Graduate','خريج')]],v.education,{hidden:v.kind!=='trainee',disabled:v.kind!=='trainee'})}
 ${select('duration',T('Training duration','مدة التدريب'),[...prompt(),...[30,45,60].map(d=>[String(d),T(`${d} days`,`${number(d)} يومًا`)])],v.duration,{hidden:path!=='student',disabled:path!=='student'})}
 ${path?`<p class="road-hint" id="road-hint">${hint(path)}</p>`:''}
 <div class="road-section"><h2>${T('2. Your discipline','٢. مجالك وتخصصك')}</h2></div>
 <div class="road-grid">
 ${select('division',T('Business area','القطاع المهني'),[...prompt(),...ds.map(d=>[d.id,tr(d)])],p.division,{disabled:!path})}
 ${select('department',T('Department / discipline','القسم أو التخصص'),[...prompt(),...depts.map(g=>[g.id,tr(g)])],p.department,{disabled:!depts.length})}
 ${select('job',employee?T('Current job title','المسمى الوظيفي الحالي'):T('Training specialization','مجال التدريب التخصصي'),[...prompt(),...jobs.map(j=>[j.id,tr(roleLabel(path,j))])],p.job,{disabled:!jobs.length})}
 ${select('grade',T('Actual career grade','الدرجة الوظيفية الفعلية'),[...prompt(),...levels.map(g=>[g,tr(gradeNames[g])])],v.grade,{hidden:!employee,disabled:!employee||!levels.length})}
 </div>
 ${trainee&&p.job?`<p class="road-hint">${T('Training level: ','مستوى التأهيل: ')}<b>${esc(tr(gradeNames[p.grade]))}</b> · ${T('This is not a job title or management appointment.','هذا مجال تدريب وليس تعيينًا أو منصبًا إداريًا.')}</p>`:''}
 <div class="road-section"><h2>${T('3. Your first development priority','٣. أولوية تطويرك الأولى')}</h2></div>
 ${select('goal',T('Development priority','أولوية التطوير'),[...prompt(),...priorities],p.goal,{disabled:!priorities.length})}
 ${p.job&&priorities.length?`<p class="soft">${T('Your core role activities stay in the plan whatever you choose.','أنشطة تخصصك الأساسية تظل ضمن الخطة مهما كانت الأولوية المختارة.')}</p>`:''}
 <div class="road-submit">${submit(T('Review my choices','راجع اختياراتي'))}</div>
 </form>`;
}
function profileFacts(j){const found=findRole(j.job);return [[T('Career stage','المرحلة المهنية'),paths()[j.path]], [T('Department','القسم'),tr(found?.group)], [j.path==='employee'?T('Current job','الوظيفة الحالية'):T('Training specialization','مجال التدريب'),found?tr(roleLabel(j.path,found.role)):j.job],[T('Level','المستوى'),tr(gradeNames[j.grade])],[T('Development priority','أولوية التطوير'),goalLabel(j)],...(j.days?[[T('Duration','المدة'),T(`${j.days} days`,`${number(j.days)} يومًا`)]]:[])];}
const next0=plan=>plan.next?`<a class="btn primary" href="#/lesson/${plan.next.id}">${T("Open the first lesson","افتح الدرس الأول")}</a>`:"";
const factList=j=>`<dl class="road-facts">${profileFacts(j).map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v||'—')}</dd></div>`).join('')}</dl>`;
function reviewCard(live){return `<section class="card stack road-review"><h2>${T('Confirm your roadmap profile','راجع واعتمد بيانات مسارك')}</h2>${live?`<p class="small soft">${T('Saved in the cloud: your name, email, job, grade, priority and recorded steps. You and the people who run the database can see them. You can delete all of it yourself on this page.','يُحفظ في السحابة اسمك وبريدك ووظيفتك ودرجتك وأولويتك والخطوات المسجلة. تراها أنت ومن يدير قاعدة البيانات، ويمكنك حذفها كلها بنفسك من هذه الصفحة.')} <a href="#/privacy">${T('Privacy','الخصوصية')}</a></p>`:''}${live?`<p class="soft">${T('Name','الاسم')}: <b>${esc(review.fullName)}</b></p>`:''}${factList(review)}
 <p class="road-hint">${live?T('After saving, your career stage, department, role and priority are locked. HR must review any correction or transition.','بعد الحفظ تُقفل المرحلة والقسم والتخصص والدرجة والأولوية. أي تصحيح أو انتقال مهني يحتاج مراجعة الموارد البشرية.'):T('This is a preview only. No profile is saved.','هذه معاينة فقط، ولن يُحفظ ملفك.')}</p>
 <form class="form" data-form="road-confirm">${live?`<label class="road-check"><input type="checkbox" name="confirmed" required><span>${T('I confirm that these are my actual details.','أؤكد أن هذه البيانات صحيحة وتمثل وضعي الحالي.')}</span></label>`:''}<div class="actions">${button(T('Edit before saving','تعديل قبل الاعتماد'),{action:'road-edit'})}${submit(live?T('Confirm and save','اعتماد وحفظ المسار'):T('Open preview','اعرض المعاينة'))}</div></form></section>`;}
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
  let callbackError=callback.searchParams.has("error")||callback.searchParams.has("error_code")||new URLSearchParams(callback.hash.slice(1)).has("error");
  if(callbackError){for(const key of ["error","error_code","error_description"])callback.searchParams.delete(key);callback.hash="/journey";history.replaceState(history.state,"",callback);}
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
  // Authentication must not depend on an anonymous data probe: RLS denies it
  // and a slow response must not hide the sign-in form.
  if(!session)return {callbackError};
  const user=checked(await db.auth.getUser()).user,person=user.id;
  const rows=checked(await db.from("kad_journeys").select("*,kad_milestones(task)").eq("person",user.id));
  const j=rows.find(r=>r.state!=="closed");
  // A list of files that cannot be read must not hide the roadmap.
  const files=await myFiles(db,person,rows.map(r=>r.id)).catch(()=>null),mine={person,email:user.email||"",rows,files};
  return j?(validProfile(j)?{...await model(j,j.kad_milestones.map(m=>m.task),true),history:rows.filter(r=>r.state==="closed"),mine}:{live:true,j,legacy:true,mine}):{live:true,mine};
 }catch{return {offline:true,error:true};}
}
async function model(j,done,live){
 // Learning does not wait for HR. Until the confirmation the plan follows the lessons that are finished in this browser,
 // and nothing is recorded on the server.
 const pending=j.state==="pending",open=pending?{...j,state:"active"}:j,plan=roadmap(open,pending?roadmap(open).steps.map(s=>s.id).filter(isDone):done);
 return {j,plan,live,lesson:plan.next?await loadLesson(plan.next.id):null};
}
function renderPlan({j,plan,live,lesson,history=[]}){
 const {role,remaining,steps,next,left}=plan;
 const heading=`<section class="road-identity card stack"><div class="road-eyebrow">${live?T('Saved career profile','الملف المهني المحفوظ'):T('Preview','معاينة')}</div><h2>${esc(tr(roleLabel(j.path,role.role)))}</h2><p class="soft">${paths()[j.path]} · ${esc(tr(role.group))} · ${esc(tr(gradeNames[j.grade]))}</p><details><summary>${T('Profile details','بيانات المسار')}</summary>${factList(j)}${live?`<p class="road-hint">${T('Profile changes require HR review.','تغيير بيانات الملف يحتاج مراجعة الموارد البشرية.')}</p>`:''}</details></section>`;
 const pending=j.state==="pending",waiting=pending?`<section class="card stack road-wait"><h2>${T("You can start now","ابدأ التعلم الآن")}</h2><p>${T("HR still has to confirm your job details. Your plan and all lessons are open meanwhile. Finished lessons are ticked from this browser, and steps are recorded on your profile after the confirmation.","ما زالت الموارد البشرية ستعتمد بيانات وظيفتك. خطتك وكل الدروس مفتوحة لك خلال ذلك. تظهر علامة على ما تنهيه في هذا المتصفح، ويبدأ تسجيل الخطوات في ملفك بعد الاعتماد.")}</p><div class="actions">${next0(plan)}${action(T("Check for the confirmation","تحقق من الاعتماد"),"reload")}</div></section>`:"";
 const reasons={base:T("Foundation for your path","من أساسيات مسارك"),job:T("Selected for your role and grade","حسب وظيفتك ودرجتك"),goal:T("Your development priority","حسب هدفك الشخصي"),apply:T("Put it into practice","تطبيق في العمل")};
 return heading+waiting+`<section class="card stack road-progress"><div class="road-metrics"><div><span>${T('Completed activities','أنشطة مكتملة')}</span><strong>${number(steps.length-remaining.length)} / ${number(steps.length)}</strong></div><div><span>${T('Progress','نسبة التقدم')}</span><strong>${number(Math.round((steps.length-remaining.length)*100/steps.length))}%</strong></div>${left===null?'':`<div><span>${T('Days remaining','أيام متبقية')}</span><strong>${number(Math.max(0,left))}</strong></div>`}</div>
 <progress aria-label="${label()}" value="${steps.length-remaining.length}" max="${steps.length}"></progress></section>
 ${next?`<section class="card stack road-next"><strong>${T("Your next step","خطوتك التالية")} · ${reasons[next.reason]}</strong>
 <h2>${title(next.id)}</h2><p>${nMinutes(lesson.minutes)} · ${esc(tr(lesson.why))}</p>
 <details><summary>${T("Open the activity","افتح التدريب")}</summary>
 <article class="lesson-body stack"><p>${esc(tr(lesson.case))}</p>
 <ol>${lesson.steps.map(x=>`<li>${esc(tr(x))}</li>`).join("")}</ol><p>${esc(tr(lesson.strong))}</p>
 <a href="#/lesson/${next.id}">${T("Open the whole lesson","افتح الدرس كاملًا")}</a>
 ${live&&!pending?`<p>${T("Self-reported practice, separate from certified results.","تسجيل ذاتي للتطبيق، منفصل عن نتائج الشهادات.")}</p>${action(T("I practiced this step","طبّقت الخطوة"),"done")}`:""}</article></details></section>`:
 `<h2>${remaining.length?T("Training period ended","انتهت مدة التدريب"):T("Roadmap completed","أكملت الخطة")}</h2>`}
 <details><summary>${T("View the plan","عرض الخطة")}</summary><ol>${steps.map(s=>`<li>${remaining.includes(s)?"":"✓ "}<a href="#/lesson/${s.id}">${title(s.id)}</a></li>`).join("")}</ol></details>
 <h2>${T("Practical outcome","الناتج العملي")}</h2><p>${j.path==="employee"?T("Document one process improvement with before and after measures.","وثّق تحسينًا في إجراء من شغلك، وقارن النتيجة قبل التطبيق وبعده."):hint(j.path)}</p>
 ${live&&!pending&&(!remaining.length||next)&&left!==0&&(left===null||left>0)?`<form class="form" data-form="road-file"><label>${T("Private work sample · PDF up to 5 MiB · no client information","ملف أعمال خاص بك فقط · PDF حتى 5 ميجابايت · بدون بيانات عملاء")}<input class="input" type="file" name="work" required accept="application/pdf"></label>${submit(T("Save privately","حفظ خاص"))}</form>`:""}
 ${history.map(r=>`<p>${T("Previous path","مسار سابق")} · ${paths()[r.path]} · ${r.kad_milestones.length}</p>`).join("")}
 ${live?pending?"":action(T("Check server record","مراجعة سجل الخادم"),"verify"):action(T("Back to sign in or change preview","العودة للتسجيل أو تغيير المعاينة"),"reset")}`;
}
// Everything that the cloud holds about this person, with a copy, single files and the way out.
function cloudData({email,rows,files}){
 return `<details class="card road-data"><summary>${T("My data in the cloud","بياناتي في السحابة")}</summary><div class="stack">
 <p>${T("Email","البريد")}: <bdi>${esc(email)}</bdi> · ${T("saved profiles","الملفات المهنية المحفوظة")}: ${number(rows.length)} · ${T("recorded steps","الخطوات المسجلة")}: ${number(rows.reduce((n,r)=>n+(r.kad_milestones?.length||0),0))}</p>
 <h3>${T("My private files","ملفاتي الخاصة")}</h3>${files===null?`<p>${T("The files cannot be listed right now.","تعذر عرض الملفات الآن.")}</p>`:files.length?`<ul class="stack s">${files.map((f,i)=>`<li class="road-file"><span>PDF · ${f.at?dateText(f.at):"—"} · ${number(Math.max(1,Math.round(f.size/1024)))} KB</span><span class="actions">${button(T("Download","تنزيل"),{action:"road-file-get",small:true,attrs:`data-value="${i}"`})}${button(T("Delete","حذف"),{action:"road-file-drop",small:true,attrs:`data-value="${i}"`})}</span></li>`).join("")}</ul>`:`<p class="soft">${T("No files.","لا توجد ملفات.")}</p>`}
 <div class="actions">${action(T("Download a copy of my data","نزّل نسخة من بياناتي"),"export")}${button(T("Delete my cloud account","احذف حسابي السحابي"),{action:"road-forget",variant:"danger",icon:"trash-2"})}</div>
 <p class="small soft">${T("Lessons, notes and certificates in this browser are separate and stay.","الدروس والملاحظات والشهادات في هذا المتصفح منفصلة وتبقى كما هي.")}</p></div></details>`;
}
function stop(){if(channel){db.removeChannel(channel);channel=null;}}
export const page={
 title:label,load,
 view(_,data,query){
  // Support staff can open "#/journey?repair=1" for people with a link that was made before the address was corrected.
  const repair=query?.get("repair")==="1";
  const {live,j,offline,error,callbackError,legacy}=data;
  const auth=authHost()?`<section class="card stack road-auth"><h2>${T('Sign in or create an account','تسجيل الدخول أو إنشاء حساب')}</h2><p class="soft">${T('Use your own email. Confirm it before saving your career profile.','استخدم بريدك الشخصي أو بريد العمل. أكّد البريد قبل حفظ الملف المهني.')}</p><form class="form" data-form="road-login"><label>${T('Email','البريد الإلكتروني')}<input class="input" type="email" name="email" value="${esc(authEmail)}" required autocomplete="email" dir="ltr"></label><p class="small soft">${T('Your email address is saved by Supabase, the outside service behind this sign-in.','يُحفظ بريدك لدى Supabase، وهي الخدمة الخارجية التي تدير هذا الدخول.')} <a href="#/privacy">${T('What is saved and who sees it','ما الذي يُحفظ ومن يراه')}</a></p>${submit(T('Send secure sign-in email','إرسال رسالة التسجيل أو الدخول'))}</form>${authEmail?`<details><summary>${T('Received a one-time code instead?','وصلك رمز تحقق بدل الرابط؟')}</summary><form class="form" data-form="road-otp"><label>${T('Email code','رمز البريد الإلكتروني')}<input class="input" name="token" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6,10}" required maxlength="10" dir="ltr"></label>${submit(T('Verify code','تحقق من الرمز'))}</form></details>`:''}${repair?`<details open><summary>${T('Repair an old sign-in link','إصلاح رابط دخول قديم')}</summary><p class="soft">${T('Temporary recovery: in the same browser, copy the address of the failed localhost page here. Never send the link or code to anyone. An expired link needs a new request.','استعادة مؤقتة: من نفس المتصفح، انسخ عنوان صفحة localhost المعطّلة هنا. لا ترسل الرابط أو الرمز إلى أي شخص. إذا انتهت الصلاحية اطلب رسالة جديدة.')}</p><form class="form" data-form="road-recover"><label>${T('Address of the failed page','عنوان الصفحة المعطلة')}<input class="input" name="callback" type="url" required dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="2048"></label>${submit(T('Complete secure sign-in','استكمل الدخول الآمن'))}</form></details>`:`<details><summary>${T('The email did not arrive, or its link does not open?','لم تصل الرسالة أو لم يفتح الرابط؟')}</summary><ul class="stack s"><li>${T('Look in the spam folder and wait two minutes.','راجع مجلد الرسائل غير المرغوبة وانتظر دقيقتين.')}</li><li>${T('Open the newest link in this browser. Older links stop working.','افتح أحدث رابط من هذا المتصفح نفسه. الروابط الأقدم تتوقف.')}</li><li>${T('If the message holds a code, enter it here instead of opening the link.','إذا وجدت رمزًا في الرسالة فأدخله هنا بدل فتح الرابط.')}</li><li>${T('You can learn without an account. Only the saved roadmap needs one.','يمكنك التعلم دون حساب. الخطة المحفوظة وحدها تحتاج إليه.')}</li></ul></details>`}</section>`:`<section class="card stack"><h2>${T('Use the published academy for sign-in','سجّل الدخول من رابط الأكاديمية الرسمي')}</h2><a class="btn primary" href="${productionOrigin}/#/journey">${T('Open the published app','افتح الموقع المنشور')}</a></section>`;
  return `<div class="page read stack road-page"><header class="road-header"><div><span class="road-eyebrow">KAD ELEVATE</span><h1 tabindex="-1">${label()}</h1><p>${T("One career path. One clear next step.","مسار مهني واحد وخطوة تطوير واضحة.")}</p></div></header>
  ${!live&&(offline||guestPreview||j)?`<p>${offline?T("Cloud registration is not available yet. Preview only. Nothing is saved.","التسجيل السحابي غير متاح حاليًا. المعاينة لا تحفظ بياناتك."):T("Preview only. Sign in to save your path.","معاينة فقط. سجّل الدخول لحفظ مسارك.")}</p>`:""}
  <p role="status" id="road-msg">${callbackError?T("This sign-in link could not be opened. Request a new link in this browser.","تعذر فتح رابط الدخول. اطلب رابطًا جديدًا من هذا المتصفح."):""}</p>
  ${!live&&!offline&&!j?auth:''}${legacy?`<section class="card stack"><h2>${T('Your saved profile needs HR review','ملفك المحفوظ يحتاج مراجعة الموارد البشرية')}</h2><p>${T('Your previous profile does not match the new role policy. No data was deleted or changed. Ask HR to correct it before continuing.','ملفك السابق لا يتوافق مع قواعد المسارات الجديدة. لم نحذف أو نعدّل بياناتك. اطلب مراجعة الموارد البشرية قبل المتابعة.')}</p>${action(T('Refresh','تحديث'),'reload')}</section>`:j?renderPlan(data):review?reviewCard(live):(live||offline||guestPreview)?picker(live):`<section class="card stack"><p class="soft">${T("Want to see how a roadmap works before registering?","هل تريد رؤية شكل خطة التطوير قبل التسجيل؟")}</p>${action(T("Preview without saving","معاينة بدون حفظ"),"preview")}</section>`}
  ${live&&data.mine?cloudData(data.mine):""}
  ${live||error?action(T("Sign out","تسجيل الخروج"),"logout"):""}</div>`;
 },
 after(_,data){
  stop();
  if(data.live&&data.j){
   const id=data.j.id;
   channel=db.channel("journey-"+id).on("postgres_changes",{event:"UPDATE",schema:"public",table:"kad_journeys",filter:"id=eq."+id},()=>refresh({fields:false})).subscribe();
  }
 },leave(){stop();preview=null;review=null;selection={};authEmail="";guestPreview=false;this.data=null;}
};
on({
 "click road-preview":()=>{guestPreview=true;return refresh({local:true,fields:false});},
 "input road-name":el=>{selection.fullname=el.value;},
 "change road-select":el=>{
  const v=Object.fromEntries(new FormData(el.form)),name=el.name;
  const cascade={kind:['education','duration','division','department','job','grade','goal'],education:['duration','division','department','job','grade','goal'],division:['department','job','grade','goal'],department:['job','grade','goal'],job:['grade','goal'],grade:['goal']};
  selection={...selection,...v,[name]:el.value};for(const key of cascade[name]||[])delete selection[key];
  if(name==='job'&&pathOf(selection)==='employee'){const levels=allowedGrades('employee',selection.job);if(levels.length===1)selection.grade=levels[0];}
  return refresh({local:true,fields:false,keep:true});
 },
 "submit road-profile":f=>{
  selection={...selection,...Object.fromEntries(new FormData(f))};const p=selectionProfile(selection);
  if(!validIntake(p)){notice(T('Check the department, role, level and priority. Choose each field in order.','راجع القسم والتخصص والدرجة والأولوية، واختر كل حقل بالترتيب.'));return;}
  if(page.data.live&&(p.fullName.length<2||p.fullName.length>100)){notice(T('Enter your full name.','أدخل اسمك الكامل.'));return;}
  review=Object.freeze({...p});return refresh({local:true,fields:false,focus:'h2'});
 },
 "click road-edit":()=>{review=null;return refresh({local:true,fields:false});},
 "submit road-confirm":f=>run(async()=>{
  const j=review;if(!validIntake(j)||page.data.j){notice(T('Review your profile again.','راجع ملفك مرة أخرى.'));return;}
  if(page.data.live){if(!f.elements.confirmed?.checked)return;await checked(await db.rpc('kad_enroll',{kind:j.path,duration:j.days,student_name:j.fullName,position_code:j.job,level_code:j.grade,priority:j.goal}));}
  else preview=j;
  review=null;selection={};await refresh({fields:false});
 }),
 "submit road-login":f=>run(async()=>{
  if(!authHost()){notice(T('Use the published academy.','استخدم رابط الأكاديمية المنشور.'));return;}
  const email=f.elements.email.value.trim();
  checked(await db.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin+'/'}}));
  authEmail=email;await refresh({local:true,fields:false});
  notice(T('Open the newest email link in this browser. If you received a code, enter it below.','افتح أحدث رابط وصل لبريدك من نفس المتصفح. إذا وصلك رمز، أدخله بالأسفل.'));
 }),
 "submit road-otp":f=>run(async()=>{
  if(!authEmail)return;checked(await db.auth.verifyOtp({email:authEmail,token:f.elements.token.value.trim(),type:'email'}));
  authEmail='';review=null;selection={};await refresh({fields:false});
 }),
 "submit road-recover":f=>run(async()=>{
  if(!authHost())return;
  let u;try{u=new URL(f.elements.callback.value);}catch{notice(T('Enter the localhost address from the failed page.','أدخل عنوان localhost من الصفحة المعطلة.'));return;}
  const code=u.searchParams.get('code'),flowId=u.searchParams.get('sb_flow_id');
  if(!['http:','https:'].includes(u.protocol)||!['localhost','127.0.0.1','[::1]'].includes(u.hostname)||u.username||u.password||!code||code.length>512){notice(T('That is not a valid localhost callback address.','هذا ليس عنوان تأكيد localhost صالحًا.'));return;}
  f.reset();checked(await db.auth.exchangeCodeForSession(code,flowId?{flowId}:undefined));
  authEmail='';review=null;selection={};await refresh({fields:false});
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
 "click road-export":()=>{downloadFile(`kad-elevate-cloud-${today()}.json`,copyOfData({...page.data.mine,files:page.data.mine.files||[]}),"application/json");notice(T("The copy was downloaded. Keep it private.","نُزّلت النسخة. احتفظ بها في مكان خاص."));},
 "click road-file-get":el=>{const f=page.data.mine.files[Number(el.dataset.value)];return run(async()=>downloadFile(f.path.split("/").at(-1),await fileOf(db,f.path)));},
 "click road-file-drop":async el=>{
   const {person,rows,files}=page.data.mine,f=files[Number(el.dataset.value)];if(!await confirmDialog({title:T("Delete this file?","حذف هذا الملف؟"),text:T("It is removed from the cloud for good.","يُحذف من السحابة نهائيًا."),confirm:T("Delete","حذف"),danger:true}))return;
   return run(async()=>{await removeFiles(db,person,rows.map(r=>r.id),[f.path]);await refresh({fields:false});notice(T("The file was deleted.","حُذف الملف."));});
 },
 "click road-forget":async()=>{
   const {person,rows}=page.data.mine;if(!await confirmDialog({title:T("Delete your cloud account?","حذف حسابك السحابي؟"),text:T("Your email, career profile, recorded steps and private files are deleted for good. Lessons and certificates in this browser stay. Download a copy first if you may need it.","يُحذف بريدك وملفك المهني والخطوات المسجلة وملفاتك الخاصة نهائيًا. وتبقى الدروس والشهادات في هذا المتصفح. نزّل نسخة أولًا إذا كنت قد تحتاجها."),confirm:T("Delete everything","احذف كل شيء"),danger:true}))return;
   return run(async()=>{stop();await removeAccount(db,person,rows.map(r=>r.id));await db.auth.signOut({scope:"local"}).catch(()=>{});authEmail="";review=null;selection={};guestPreview=false;await refresh({fields:false});notice(T("Your cloud account and its data were deleted.","حُذف حسابك السحابي وبياناته."));});
 },
 "click road-verify":()=>run(async()=>{
   const {j}=page.data;
   const result=await db.from("kad_milestones").select("task",{count:"exact",head:true}).eq("journey",j.id);
   if(result.error)throw result.error;
   notice(T("Self-reported steps on server: ","عدد الخطوات المسجلة ذاتيًا على الخادم ")+result.count);
 }),
 "click road-reset":()=>{preview=null;review=null;selection={};guestPreview=false;return refresh({fields:false});},
 "click road-reload":()=>refresh({fields:false}),
 "click road-logout":()=>run(async()=>{stop();checked(await db.auth.signOut({scope:"local"}));authEmail="";review=null;selection={};guestPreview=false;await refresh({fields:false});})
});
