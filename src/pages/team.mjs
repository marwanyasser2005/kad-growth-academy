import {dateLabel,downloadFile,esc} from "../core/dom.mjs";
import {T,getTrack,getUnit,number,route,state,tr} from "../core/store.mjs";
import {canManage,flushQueue,refresh,request,signIn,signOut,team} from "../core/team.mjs";
import {academyTracks,academyUnits} from "../data/academy.mjs";
import {careerStages,departments,getDepartment} from "../data/departments.mjs";
import {closeModal,confirmDialog,emptyState,notice,openModal,pageHead,pill,progressBar,routeLink,toast} from "../ui/components.mjs";
import {icon} from "../ui/icons.mjs";
import {notFoundPage} from "./info.mjs";

const TOTAL=academyUnits.length;
const roleLabel=role=>({learner:T("Learner","متعلم"),manager:T("Manager","مدير"),admin:T("Administrator","مسؤول النظام")})[role]||role;
const departmentLabel=id=>getDepartment(id)?tr(getDepartment(id).title):T("Not set","غير محدد");
const unitTitle=id=>getUnit(id)?tr(getUnit(id).title):id;
const day=value=>dateLabel(value,state.language);
const today=()=>new Date().toISOString().slice(0,10);
const MESSAGES={
 OFFLINE:()=>T("The team service cannot be reached. Check your connection and try again.","تعذر الوصول إلى خدمة الفريق. تحقق من الاتصال وحاول مجددًا."),
 UNAVAILABLE:()=>T("The team service is not available on this site.","خدمة الفريق غير متاحة على هذا الموقع."),
 INVALID_CREDENTIALS:()=>T("Email or password is incorrect.","البريد أو كلمة المرور غير صحيحة."),
 RATE_LIMIT:()=>T("Too many attempts. Try again in 15 minutes.","محاولات كثيرة. حاول بعد 15 دقيقة."),
 AUTH_REQUIRED:()=>T("Your session ended. Sign in again.","انتهت جلستك. سجّل الدخول مجددًا."),
 CURRENT_PASSWORD:()=>T("The current password is incorrect.","كلمة المرور الحالية غير صحيحة."),
 WEAK_PASSWORD:()=>T("Use 12 characters or more with a letter, a number and a symbol.","استخدم 12 حرفًا أو أكثر مع حرف ورقم ورمز."),
 SAME_PASSWORD:()=>T("Choose a new password, different from the current one.","اختر كلمة مرور جديدة مختلفة عن الحالية."),
 EMAIL_EXISTS:()=>T("An account with this email already exists.","يوجد حساب بهذا البريد بالفعل."),
 INVALID_EMAIL:()=>T("Enter a valid email.","أدخل بريدًا صحيحًا."),
 INVALID_NAME:()=>T("Enter a name.","أدخل الاسم."),
 INVALID_DEPARTMENT:()=>T("The department is not valid.","القسم غير صحيح."),
 INVALID_STAGE:()=>T("The career stage is not valid.","المرحلة المهنية غير صحيحة."),
 INVALID_ROLE:()=>T("The role is not valid.","الدور غير صحيح."),
 INVALID_MANAGER:()=>T("Choose an active manager other than this person.","اختر مديرًا نشطًا غير هذا الشخص."),
 MANAGER_NOT_FOUND:()=>T("Account created, but the manager email was not found.","أُنشئ الحساب لكن بريد المدير غير موجود."),
 INVALID_EVIDENCE:()=>T("Write at least 30 characters in each field.","اكتب 30 حرفًا على الأقل في كل حقل."),
 INVALID_REVIEW:()=>T("Choose a decision and write at least 10 characters.","اختر قرارًا واكتب 10 أحرف على الأقل."),
 INVALID_ASSIGNMENT:()=>T("Choose at least one person and one unit.","اختر شخصًا واحدًا ووحدة واحدة على الأقل."),
 OWN_ACCOUNT:()=>T("You cannot make this change to your own account.","لا يمكنك إجراء هذا التغيير على حسابك."),
 LAST_ADMIN:()=>T("Keep at least one active administrator.","يجب بقاء مسؤول نشط واحد على الأقل."),
 OWN_EVIDENCE:()=>T("Another manager must review your evidence.","يجب أن يراجع مدير آخر دليلك.")
};
export const errorText=error=>MESSAGES[error.code]?.()||T("Something went wrong. Try again.","حدث خطأ. حاول مجددًا.");
const showError=(id,error)=>{const node=document.getElementById(id);if(node)node.textContent=errorText(error);if(error.status===401&&team.user)team.expired=true;};
const field=(id,label,control,hint="")=>`<div class="form-field"><label for="${id}">${label}</label>${control}${hint?`<p class="field-hint">${hint}</p>`:""}</div>`;
const options=(items,selected,empty="")=>`${empty?`<option value="">${empty}</option>`:""}${items.map(([value,label])=>`<option value="${esc(value)}" ${value===selected?"selected":""}>${esc(label)}</option>`).join("")}`;
const departmentOptions=selected=>options(departments.map(d=>[d.id,tr(d.title)]),selected,T("Not set","غير محدد"));
const stageOptions=selected=>options(careerStages.map(s=>[s.id,tr(s.title)]),selected,T("Not set","غير محدد"));
const table=(heads,rows)=>`<div class="table-scroll" tabindex="0" role="region" aria-label="${T("Table","جدول")}"><table><thead><tr>${heads.map(h=>`<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`;

export function teamLoginPage(){
 if(!team.checked)return `<div class="loading-page"><span class="spinner"></span><h1>${T("Opening Team mode…","جارٍ فتح وضع الفريق...")}</h1></div>`;
 if(!team.available)return `${pageHead(T("TEAM MODE","وضع الفريق"),T("Team accounts are not connected here.","حسابات الفريق غير متصلة هنا."),T("This site runs in Personal mode. Everything you learn is saved on this device.","يعمل هذا الموقع بالوضع الشخصي. يُحفظ كل ما تتعلمه على هذا الجهاز."))}<div class="panel prose"><h2>${T("For the platform owner","لمسؤول المنصة")}</h2><p>${T("Team mode needs the included Node service on a server with permanent storage. The steps are in docs/PRODUCTION_DEPLOYMENT.md.","يحتاج وضع الفريق إلى خدمة Node المرفقة على خادم بتخزين دائم. الخطوات في docs/PRODUCTION_DEPLOYMENT.md.")}</p>${routeLink("/plan",T("Continue with my plan","تابع خطتي"),"btn btn-red")}</div>`;
 return `<section class="team-auth"><div class="team-auth-brand"><div class="eyebrow">KAD ELEVATE · TEAM</div><h1>${T("Learn with your team.","تعلّم مع فريقك.")}</h1><p>${T("Assigned units, shared evidence and manager feedback in one place.","الوحدات المكلف بها والأدلة المشتركة وملاحظات المدير في مكان واحد.")}</p></div><div class="team-auth-form"><h2>${T("Sign in","تسجيل الدخول")}</h2><p>${T("Use the account your administrator created. Forgot your password? Ask your administrator for a new one.","استخدم الحساب الذي أنشأه المسؤول. نسيت كلمة المرور؟ اطلب من المسؤول كلمة جديدة.")}</p><form id="team-login-form">${field("team-email",T("Work email","بريد العمل"),`<input id="team-email" name="email" type="email" autocomplete="username" required maxlength="254" dir="ltr">`)}${field("team-password",T("Password","كلمة المرور"),`<input id="team-password" name="password" type="password" autocomplete="current-password" required maxlength="128" dir="ltr">`)}<div id="team-login-error" class="form-error" role="alert"></div><button class="btn btn-red btn-full" type="submit">${T("Sign in","تسجيل الدخول")}</button></form>${routeLink("/",T("Continue in Personal mode","الاستمرار في الوضع الشخصي"),"text-link","")}</div></section>`;
}
function passwordForm(first){
 return `<section class="panel password-panel"><h2>${first?T("Choose your own password","اختر كلمة مرورك"):T("Change password","تغيير كلمة المرور")}</h2>${first?`<p>${T("Replace the temporary password to open your workspace.","استبدل كلمة المرور المؤقتة لفتح مساحة العمل.")}</p>`:""}<form id="team-password-form"><input type="text" name="username" autocomplete="username" value="${esc(team.user.email)}" hidden><div class="form-row">${field("password-current",T("Current password","كلمة المرور الحالية"),`<input id="password-current" name="currentPassword" type="password" autocomplete="current-password" required dir="ltr">`)}${field("password-new",T("New password","كلمة المرور الجديدة"),`<input id="password-new" name="newPassword" type="password" autocomplete="new-password" required minlength="12" maxlength="128" dir="ltr">`,T("12 characters or more, with a letter, a number and a symbol.","12 حرفًا أو أكثر مع حرف ورقم ورمز."))}</div><div id="team-password-error" class="form-error" role="alert"></div><button class="btn btn-dark" type="submit">${T("Save password","احفظ كلمة المرور")}</button></form></section>`;
}
function tabs(active){
 const items=[["","home",T("My work","عملي")],["evidence","document",T("My evidence","أدلتي")]];
 if(canManage())items.push(["members","users",T("People","الأشخاص")],["reviews","chat",T("Reviews","المراجعات")],["report","chart",T("Report","التقرير")]);
 if(team.user.role==="admin")items.push(["accounts","settings",T("Accounts","الحسابات")],["audit","shield",T("Activity log","سجل النشاط")]);
 return `<nav class="admin-tabs" aria-label="${T("Team pages","صفحات الفريق")}">${items.map(([id,ico,label])=>`<a href="#/team${id?`/${id}`:""}" class="${active===id?"active":""}" ${active===id?'aria-current="page"':""}>${icon(ico)}${label}</a>`).join("")}</nav>`;
}
function dueLabel(item){
 if(item.status==="completed")return pill(T("Completed","مكتملة"),"complete");
 if(!item.due_at)return pill(T("No due date","دون موعد"),"muted");
 return item.due_at<today()?pill(`${T("Overdue","متأخرة")} · ${day(item.due_at)}`,"accent"):pill(`${T("Due","الموعد")} ${day(item.due_at)}`,"muted");
}
const assignmentRow=item=>`<a class="lesson-row" href="#/unit/${esc(item.unit_id)}"><span class="row-icon">${icon(item.status==="completed"?"checkCircle":"target")}</span><div><h3>${esc(unitTitle(item.unit_id))}</h3>${dueLabel(item)}</div>${icon("chevron","directional")}</a>`;
function homeTab(){
 const {progress=[],assignments=[],evidence=[],manager}=team.data,completed=progress.filter(p=>p.completed_at).length,open=assignments.filter(a=>a.status==="assigned"),waiting=(state.teamQueue||[]).length,revise=evidence.filter(e=>e.reviews[0]?.decision==="revise"&&e.updatedAt<e.reviews[0].createdAt);
 return `${waiting?notice(`${T(`${waiting} saved change(s) are waiting to be sent.`,`${number(waiting)} تغيير محفوظ بانتظار الإرسال.`)} <button class="text-link" type="button" data-action="team-sync">${T("Send now","أرسل الآن")}</button>`,"warning"):""}${revise.length?notice(`${T("Your manager asked for changes to shared evidence.","طلب مديرك تعديل دليل شاركته.")} <a href="#/team/evidence">${T("Open my evidence","افتح أدلتي")}</a>`,"warning"):""}
 <div class="admin-stats"><div class="panel"><span>${T("Units completed","وحدات مكتملة")}</span><strong>${number(completed)}<small> / ${number(TOTAL)}</small></strong></div><div class="panel"><span>${T("Open assignments","تكليفات مفتوحة")}</span><strong>${number(open.length)}</strong></div><div class="panel"><span>${T("Overdue","متأخرة")}</span><strong>${number(open.filter(a=>a.due_at&&a.due_at<today()).length)}</strong></div><div class="panel"><span>${T("Shared evidence","أدلة مشتركة")}</span><strong>${number(evidence.filter(e=>e.shared).length)}</strong></div></div>
 <div class="two-col"><section class="panel"><h2>${T("My assignments","تكليفاتي")}</h2>${assignments.length?assignments.map(assignmentRow).join(""):emptyState("target",T("Nothing assigned.","لا توجد تكليفات."),T("Your development plan shows what to learn next.","توضح خطة تطويرك ما تتعلمه بعد ذلك."),routeLink("/plan",T("Open my plan","افتح خطتي"),"btn btn-outline"))}</section><aside class="sticky-stack"><section class="panel"><h2>${T("My account","حسابي")}</h2><dl class="facts"><dt>${T("Email","البريد")}</dt><dd dir="ltr">${esc(team.user.email)}</dd><dt>${T("Role","الدور")}</dt><dd>${roleLabel(team.user.role)}</dd><dt>${T("Department","القسم")}</dt><dd>${esc(departmentLabel(team.user.department))}</dd><dt>${T("Manager","المدير")}</dt><dd>${esc(manager||T("Not set","غير محدد"))}</dd></dl><details class="plan-edit"><summary>${icon("lock")}${T("Change password","تغيير كلمة المرور")}</summary>${passwordForm(false)}</details></section><section class="panel soft-panel"><h3>${T("What your manager sees","ماذا يرى مديرك؟")}</h3><p>${T("Scores, completion and assignments. Your application text, notes and self-ratings stay private unless you share evidence.","الدرجات والإكمال والتكليفات. تبقى نصوص تطبيقك وملاحظاتك وتقديراتك الذاتية خاصة إلا إذا شاركت دليلًا.")}</p></section></aside></div>`;
}
const reviewLine=review=>`<div class="review-line">${pill(review.decision==="revise"?T("Changes requested","مطلوب تعديل"):T("Acknowledged","تم الاطلاع"),review.decision==="revise"?"accent":"complete")}<p class="preserve-lines">${esc(review.comment)}</p><small>${esc(review.reviewer)} · ${day(review.createdAt)}</small></div>`;
const evidenceBody=item=>`<dl class="evidence-body"><dt>${T("What I did","ما فعلته")}</dt><dd class="preserve-lines">${esc(item.summary)}</dd><dt>${T("What happened","ما حدث")}</dt><dd class="preserve-lines">${esc(item.result)}</dd><dt>${T("Next step","الخطوة التالية")}</dt><dd class="preserve-lines">${esc(item.nextStep)}</dd></dl>`;
function evidenceForm(item=null){
 const wanted=item?.unitId||route.params.get("unit")||"",text=(id,label,value)=>field(`evidence-${id}`,label,`<textarea id="evidence-${id}" name="${id}" rows="3" maxlength="4000" required>${esc(value||"")}</textarea>`);
 return `<form id="evidence-form" data-id="${esc(item?.id||"")}" novalidate>${field("evidence-unit",T("Unit","الوحدة"),`<select id="evidence-unit" name="unitId" ${item?"disabled":""}>${academyTracks.map(t=>`<optgroup label="KAD ${t.code}">${options(t.units.map(u=>[u.id,tr(u.title)]),wanted)}</optgroup>`).join("")}</select>`)}${text("summary",T("What did you do?","ماذا فعلت؟"),item?.summary??(wanted?state.unitProgress?.[wanted]?.application:""))}${text("result",T("What happened?","ماذا حدث؟"),item?.result)}${text("nextStep",T("What will you do next?","ما خطوتك التالية؟"),item?.nextStep)}<label class="checkbox-label"><input type="checkbox" name="shared" ${item?item.shared?"checked":"":"checked"}><span>${T("Share with my manager","شارك مع مديري")}</span></label><p class="field-hint">${T("Leave out client names and confidential details.","لا تكتب أسماء العملاء أو أي تفاصيل سرية.")}</p><div id="evidence-error" class="form-error" role="alert"></div><button class="btn btn-red" type="submit">${T("Save evidence","احفظ الدليل")}</button></form>`;
}
function evidenceTab(){
 const list=team.data.evidence||[];
 return `<div class="two-col"><section>${list.length?list.map(item=>`<article class="panel evidence-card"><div class="section-heading"><h2>${esc(unitTitle(item.unitId))}</h2>${pill(item.shared?T("Shared","مشترك"):T("Private","خاص"),item.shared?"accent":"muted")}</div><small class="muted">${day(item.updatedAt)}</small>${evidenceBody(item)}${item.reviews.map(reviewLine).join("")}<div class="form-actions"><button class="btn btn-outline" type="button" data-action="edit-evidence" data-id="${item.id}">${T("Edit","تعديل")}</button><button class="btn btn-outline" type="button" data-action="toggle-share" data-id="${item.id}">${item.shared?T("Stop sharing","أوقف المشاركة"):T("Share with manager","شارك مع المدير")}</button><button class="btn btn-danger" type="button" data-action="delete-evidence" data-id="${item.id}">${T("Delete","حذف")}</button></div></article>`).join(""):emptyState("document",T("No evidence yet.","لا توجد أدلة بعد."),T("Record one real use of a unit at work.","سجّل استخدامًا حقيقيًا واحدًا لوحدة في العمل."))}</section><aside class="panel"><h2>${T("Add evidence","أضف دليلًا")}</h2>${evidenceForm()}</aside></div>`;
}
function assignForm(members){
 return `<form id="assign-form" class="panel" novalidate><h2>${T("Assign units","تكليف بوحدات")}</h2><fieldset class="pick-list"><legend>${T("People","الأشخاص")}</legend><label class="pick-all"><input type="checkbox" data-check-all="userIds"><span>${T("Select all","اختر الكل")}</span></label><div>${members.map(m=>`<label><input type="checkbox" name="userIds" value="${m.id}"><span>${esc(m.name)}<small>${esc(departmentLabel(m.department))}</small></span></label>`).join("")}</div></fieldset>
 ${field("assign-path",T("Start from a department path","ابدأ من مسار قسم"),`<select id="assign-path" data-path-picker><option value="">${T("Choose units myself","سأختار الوحدات بنفسي")}</option>${options(departments.map(d=>[d.id,tr(d.title)]),"")}</select>`)}
 <fieldset class="pick-list"><legend>${T("Units","الوحدات")}</legend><div>${academyTracks.map(t=>`<strong>KAD ${t.code}</strong>${t.units.map(u=>`<label><input type="checkbox" name="unitIds" value="${u.id}"><span>${esc(tr(u.title))}<small>${u.level}</small></span></label>`).join("")}`).join("")}</div></fieldset>
 ${field("assign-due",T("Due date (optional)","الموعد (اختياري)"),`<input id="assign-due" name="dueAt" type="date" min="${today()}">`)}<div id="assign-error" class="form-error" role="alert"></div><button class="btn btn-red btn-full" type="submit">${T("Assign","كلّف")}</button></form>`;
}
function membersTab(id){
 const members=team.data.members||[];
 if(id){
  const detail=team.data.detail?.member.id===id?team.data.detail:null;if(!detail)return loading(()=>load(`detail`,`/api/manager/members/${encodeURIComponent(id)}`));
  const {member,progress,assignments}=detail;
  return `${routeLink("/team/members",T("All people","كل الأشخاص"),"text-link","back")}<div class="section-heading"><h2>${esc(member.name)}</h2>${pill(departmentLabel(member.department),"muted")}</div><div class="two-col"><section class="panel"><h3>${T("Progress","التقدم")}</h3>${progress.length?table([T("Unit","الوحدة"),T("Read","القراءة"),T("Best score","أفضل درجة"),T("Applied","التطبيق"),T("Status","الحالة")],progress.map(p=>`<tr><td>${esc(unitTitle(p.unit_id))}</td><td>${p.read_confirmed?T("Yes","نعم"):"—"}</td><td>${number(p.best_score)}%</td><td>${p.applied?T("Yes","نعم"):"—"}</td><td>${p.completed_at?pill(T("Completed","مكتملة"),"complete"):pill(T("In progress","قيد التقدم"),"muted")}</td></tr>`)):`<p>${T("No activity yet.","لا يوجد نشاط بعد.")}</p>`}</section><aside class="panel"><h3>${T("Assignments","التكليفات")}</h3>${assignments.length?assignments.map(a=>`<div class="assignment-line"><div><strong>${esc(unitTitle(a.unit_id))}</strong>${dueLabel(a)}</div>${a.status==="assigned"?`<button class="icon-btn" type="button" data-action="cancel-assignment" data-id="${a.id}" aria-label="${T("Cancel assignment: ","إلغاء التكليف: ")}${esc(unitTitle(a.unit_id))}">${icon("trash")}</button>`:""}</div>`).join(""):`<p>${T("Nothing assigned.","لا توجد تكليفات.")}</p>`}</aside></div>`;
 }
 if(!members.length)return emptyState("users",T("No people yet.","لا يوجد أشخاص بعد."),team.user.role==="admin"?T("Add accounts first.","أضف الحسابات أولًا."):T("Ask your administrator to link your team to you.","اطلب من المسؤول ربط فريقك بك."),team.user.role==="admin"?routeLink("/team/accounts",T("Add accounts","أضف حسابات"),"btn btn-red"):"");
 return `<div class="two-col wide-main"><section class="panel table-panel">${table([T("Name","الاسم"),T("Department","القسم"),T("Completed","مكتملة"),T("Assigned","تكليفات"),T("Last activity","آخر نشاط")],members.map(m=>`<tr><td><a href="#/team/members/${m.id}"><strong>${esc(m.name)}</strong></a><small class="table-sub">${esc(m.email)}</small></td><td>${esc(departmentLabel(m.department))}</td><td>${number(m.completed)} / ${number(TOTAL)}</td><td>${number(m.openAssignments)}${m.overdue?` ${pill(`${number(m.overdue)} ${T("overdue","متأخرة")}`,"accent")}`:""}</td><td>${m.lastActivity?day(m.lastActivity):"—"}</td></tr>`))}</section><aside>${assignForm(members)}</aside></div>`;
}
function reviewsTab(){
 const list=team.data.shared||[],waiting=list.filter(e=>!e.reviews.length||e.updatedAt>e.reviews[0].createdAt),rest=list.filter(e=>!waiting.includes(e));
 const card=(item,open)=>`<article class="panel evidence-card"><div class="section-heading"><div><h2>${esc(item.name)}</h2><small>${esc(unitTitle(item.unitId))} · ${day(item.updatedAt)}</small></div></div>${evidenceBody(item)}${item.reviews.map(reviewLine).join("")}${open&&item.userId!==team.user.id?`<form class="review-form" data-id="${item.id}" novalidate>${field(`review-${item.id}`,T("Your comment","ملاحظتك"),`<textarea id="review-${item.id}" name="comment" rows="3" maxlength="2000" required></textarea>`,T("Name what worked and one next step.","اذكر ما نجح وخطوة تالية واحدة."))}<div id="review-error-${item.id}" class="form-error" role="alert"></div><div class="form-actions"><button class="btn btn-outline" name="decision" value="revise" type="submit">${T("Ask for changes","اطلب تعديلًا")}</button><button class="btn btn-red" name="decision" value="acknowledged" type="submit">${T("Acknowledge","تأكيد الاطلاع")}</button></div></form>`:""}</article>`;
 return list.length?`<h2>${T("Waiting for you","بانتظار مراجعتك")} (${number(waiting.length)})</h2>${waiting.map(e=>card(e,true)).join("")||`<p>${T("You are up to date.","لا توجد مراجعات معلقة.")}</p>`}${rest.length?`<details class="plan-done"><summary>${T("Reviewed","تمت مراجعتها")} (${number(rest.length)})</summary>${rest.map(e=>card(e,false)).join("")}</details>`:""}`:emptyState("chat",T("No shared evidence.","لا توجد أدلة مشتركة."),T("Evidence appears here when a team member chooses to share it.","تظهر الأدلة هنا عندما يختار عضو الفريق مشاركتها."));
}
function reportTab(){
 const report=team.data.report;if(!report)return loading(()=>load("report","/api/manager/report"));
 const name=id=>id==="none"?T("No department","دون قسم"):departmentLabel(id);
 return `<div class="section-heading"><h2>${T("Learning report","تقرير التعلم")}</h2><button class="btn btn-outline" type="button" data-action="report-csv">${icon("download")}${T("Download CSV","تنزيل CSV")}</button></div>
 <section class="panel table-panel">${table([T("Department","القسم"),T("People","الأشخاص"),T("Started","بدأوا"),T("Units completed","وحدات مكتملة"),T("Progress","التقدم")],report.departments.map(d=>`<tr><td><strong>${esc(name(d.department))}</strong></td><td>${number(d.people)}</td><td>${number(d.active)}</td><td>${number(d.completed)}</td><td><div class="table-progress">${progressBar(d.percent,name(d.department))}<span>${number(d.percent)}%</span></div></td></tr>`))}</section>
 <h2>${T("By unit","حسب الوحدة")}</h2>${report.byUnit.length?`<section class="panel table-panel">${table([T("Unit","الوحدة"),T("Track","المسار"),T("Started","بدأوا"),T("Completed","أكملوا"),T("Average best score","متوسط أفضل درجة"),T("Attempts","المحاولات")],report.byUnit.map(u=>`<tr><td>${esc(unitTitle(u.unitId))}</td><td>${getUnit(u.unitId)?getTrack(getUnit(u.unitId).trackId).code:""}</td><td>${number(u.started)}</td><td>${number(u.completed)}</td><td>${u.averageBest===null?"—":`${number(u.averageBest)}%`}</td><td>${number(u.attempts)}</td></tr>`))}</section>`:`<p>${T("No activity yet.","لا يوجد نشاط بعد.")}</p>`}
 ${notice(T("Use this report to plan support, not to rank people. Scores show learning activity, not job performance.","استخدم هذا التقرير لتخطيط الدعم وليس لترتيب الأشخاص. تعبر الدرجات عن نشاط التعلم وليس الأداء الوظيفي."))}`;
}
const managerOptions=(selected,self="")=>options((team.data.accounts||[]).filter(u=>u.active&&u.role!=="learner"&&u.id!==self).map(u=>[u.id,u.name]),selected||"",T("Not set","غير محدد"));
function accountFields(user={}){
 return `${field("account-name",T("Full name","الاسم الكامل"),`<input id="account-name" name="name" maxlength="120" required value="${esc(user.name||"")}">`)}${user.id?"":field("account-email",T("Work email","بريد العمل"),`<input id="account-email" name="email" type="email" maxlength="254" required dir="ltr">`)}<div class="form-row">${field("account-role",T("Role","الدور"),`<select id="account-role" name="role">${options(["learner","manager","admin"].map(r=>[r,roleLabel(r)]),user.role||"learner")}</select>`)}${field("account-manager",T("Manager","المدير"),`<select id="account-manager" name="managerId">${managerOptions(user.managerId,user.id)}</select>`)}</div><div class="form-row">${field("account-department",T("Department","القسم"),`<select id="account-department" name="department">${departmentOptions(user.department||"")}</select>`)}${field("account-stage",T("Career stage","المرحلة المهنية"),`<select id="account-stage" name="stage">${stageOptions(user.stage||"")}</select>`)}</div>`;
}
function accountsTab(){
 const accounts=team.data.accounts;if(!accounts)return loading(()=>load("accounts","/api/admin/users","users"));
 return `<div class="section-heading"><h2>${T("Accounts","الحسابات")} (${number(accounts.filter(u=>u.active).length)})</h2><div class="form-actions"><button class="btn btn-outline" type="button" data-action="import-accounts">${icon("upload")}${T("Import a list","استيراد قائمة")}</button><button class="btn btn-red" type="button" data-action="new-account">${icon("plus")}${T("Add person","أضف شخصًا")}</button></div></div>
 <section class="panel table-panel">${table([T("Name","الاسم"),T("Role","الدور"),T("Department","القسم"),T("Manager","المدير"),T("Status","الحالة"),T("Actions","إجراءات")],accounts.map(u=>`<tr class="${u.active?"":"is-inactive"}"><td><strong>${esc(u.name)}</strong><small class="table-sub">${esc(u.email)}</small></td><td>${roleLabel(u.role)}</td><td>${esc(departmentLabel(u.department))}</td><td>${esc(accounts.find(m=>m.id===u.managerId)?.name||"—")}</td><td>${u.active?u.mustChangePassword?pill(T("Waiting for first sign-in","بانتظار أول دخول"),"muted"):pill(T("Active","نشط"),"complete"):pill(T("Inactive","غير نشط"),"muted")}</td><td><button class="btn btn-outline btn-small" type="button" data-action="edit-account" data-id="${u.id}">${T("Manage","إدارة")}</button></td></tr>`))}</section>`;
}
const EVENTS={login_success:["Signed in","تسجيل دخول"],login_failed:["Failed sign-in","محاولة دخول فاشلة"],logout:["Signed out","تسجيل خروج"],password_changed:["Changed password","تغيير كلمة المرور"],password_reset:["Reset a password","إعادة ضبط كلمة مرور"],user_created:["Created an account","إنشاء حساب"],user_updated:["Updated an account","تعديل حساب"],user_erased:["Erased an account","محو بيانات حساب"],admin_bootstrapped:["First administrator created","إنشاء أول مسؤول"],progress_updated:["Saved progress","حفظ تقدم"],quiz_graded:["Took a knowledge check","إجراء اختبار"],evidence_created:["Added evidence","إضافة دليل"],evidence_updated:["Updated evidence","تعديل دليل"],evidence_deleted:["Deleted evidence","حذف دليل"],evidence_reviewed:["Reviewed evidence","مراجعة دليل"],assignments_created:["Assigned units","تكليف بوحدات"],assignment_cancelled:["Cancelled an assignment","إلغاء تكليف"]};
function auditTab(){
 const events=team.data.audit;if(!events)return loading(()=>load("audit","/api/admin/audit","events"));
 return `<h2>${T("Latest activity","أحدث نشاط")}</h2><section class="panel table-panel">${table([T("Time","الوقت"),T("Person","الشخص"),T("Action","الإجراء"),T("Account","الحساب")],events.map(e=>`<tr><td dir="ltr">${esc(new Date(e.createdAt).toLocaleString("en-GB",{dateStyle:"medium",timeStyle:"short"}))}</td><td>${esc(e.actor||"—")}</td><td>${EVENTS[e.type]?T(...EVENTS[e.type]):esc(e.type)}</td><td>${esc(e.target||"")}</td></tr>`))}</section>${events.length&&events.length%100===0?`<button class="btn btn-outline" type="button" data-action="more-audit">${T("Show older","عرض الأقدم")}</button>`:""}`;
}
let rerender=()=>{};
export const setTeamRender=fn=>{rerender=fn;};
let pendingLoad="",failedLoad="";
function loading(start){
 if(failedLoad===route.path)return emptyState("info",T("This page could not be loaded.","تعذر تحميل هذه الصفحة."),"",`<button class="btn btn-outline" type="button" data-action="team-retry">${T("Try again","حاول مجددًا")}</button>`);
 if(pendingLoad!==route.path){pendingLoad=route.path;queueMicrotask(start);}
 return `<div class="loading-page"><span class="spinner"></span><p>${T("Loading…","جارٍ التحميل...")}</p></div>`;
}
async function load(key,path,pick=""){
 const started=route.path;
 try{const data=await request("GET",path);if(team.data)team.data[key]=pick?data[pick]:data;failedLoad="";}
 catch(error){failedLoad=started;if(error.status===401)team.expired=true;}
 finally{pendingLoad="";}
 if(route.path===started)rerender();
}
// Each visit to a team page asks for current data. The page shows what it has and updates once.
let visitedPath="",visitedAt=0;
export function leaveTeam(){visitedPath="";}
function updateOnVisit(){
 if(visitedPath===route.path||team.user.mustChangePassword)return;
 visitedPath=route.path;for(const key of ["report","accounts","audit","detail"])delete team.data[key];
 if(Date.now()-visitedAt<3000)return;
 visitedAt=Date.now();const path=route.path;
 refresh().then(()=>{if(route.path===path&&!["INPUT","TEXTAREA","SELECT"].includes(document.activeElement?.tagName))rerender();}).catch(error=>{if(error.status===401){team.expired=true;rerender();}});
}
export function teamPage(tab="",id=""){
 if(!team.user)return teamLoginPage();
 updateOnVisit();
 const head=pageHead(T("KAD ELEVATE · TEAM","KAD ELEVATE · الفريق"),T("Hello, ","أهلًا، ")+team.user.name,"",`<button class="btn btn-outline" type="button" data-action="team-logout">${icon("logout")}${T("Sign out","تسجيل الخروج")}</button>`);
 if(team.user.mustChangePassword)return head+passwordForm(true);
 const allowed={"":homeTab,evidence:evidenceTab,...(canManage()?{members:()=>membersTab(id),reviews:reviewsTab,report:reportTab}:{}),...(team.user.role==="admin"?{accounts:accountsTab,audit:auditTab}:{})};
 if(!Object.hasOwn(allowed,tab)||(id&&tab!=="members"))return notFoundPage();
 return `${head}${team.expired?notice(`${T("Your session ended. Sign out, then sign in again. Work saved on this device is kept.","انتهت جلستك. سجّل الخروج ثم ادخل مجددًا. عملك المحفوظ على هذا الجهاز باقٍ.")}`,"warning"):""}${tabs(tab)}${allowed[tab]()}`;
}
// ---- Actions ----
function secretDialog(title,rows){
 openModal(title,`<p>${T("Give each person their password privately. It is shown only once, and they must change it at first sign-in.","سلّم كل شخص كلمة مروره بشكل خاص. تظهر مرة واحدة فقط ويجب تغييرها عند أول دخول.")}</p><div class="secret-list">${rows.map(r=>`<div><span>${esc(r.email)}</span><code dir="ltr">${esc(r.password)}</code></div>`).join("")}</div><div class="form-actions">${rows.length>1?`<button class="btn btn-dark" type="button" id="save-secrets">${icon("download")}${T("Download list","تنزيل القائمة")}</button>`:""}<button class="btn btn-red" type="button" data-action="close-modal">${T("Done","تم")}</button></div>`);
 document.getElementById("save-secrets")?.addEventListener("click",()=>downloadFile("kad-temporary-passwords.csv",toCsv([["email","temporary password"],...rows.map(r=>[r.email,r.password])]),"text/csv;charset=utf-8"));
}
// Quotes every cell and defuses values that a spreadsheet would run as a formula.
export function toCsv(rows){return "\ufeff"+rows.map(row=>row.map(cell=>{const text=String(cell??"");return `"${(/^[=+\-@\t\r]/.test(text)?`'${text}`:text).replace(/"/g,'""')}"`;}).join(",")).join("\r\n");}
export function parseCsv(text){
 const rows=[];let row=[],cell="",quoted=false;const source=text.replace(/^\ufeff/,""),separator=(source.split(/\r?\n/,1)[0].match(/;/g)||[]).length>(source.split(/\r?\n/,1)[0].match(/,/g)||[]).length?";":",";
 for(let i=0;i<source.length;i++){
  const c=source[i];
  if(quoted){if(c==='"'){if(source[i+1]==='"'){cell+='"';i++;}else quoted=false;}else cell+=c;}
  else if(c==='"')quoted=true;else if(c===separator){row.push(cell);cell="";}
  else if(c==="\n"||c==="\r"){if(c==="\r"&&source[i+1]==="\n")i++;row.push(cell);rows.push(row);row=[];cell="";}
  else cell+=c;
 }
 if(cell||row.length){row.push(cell);rows.push(row);}
 return rows.map(r=>r.map(x=>x.trim())).filter(r=>r.some(Boolean));
}
function accountDialog(user=null){
 openModal(user?T("Manage account","إدارة الحساب"):T("Add person","أضف شخصًا"),`<form id="account-form" data-id="${esc(user?.id||"")}" novalidate>${accountFields(user||{})}<div id="account-error" class="form-error" role="alert"></div><div class="form-actions"><button class="btn btn-red" type="submit">${user?T("Save changes","احفظ التغييرات"):T("Create account","أنشئ الحساب")}</button></div></form>${user&&user.id!==team.user.id?`<hr><div class="form-actions">${user.active?`<button class="btn btn-outline" type="button" data-action="reset-account" data-id="${user.id}">${T("New temporary password","كلمة مرور مؤقتة جديدة")}</button><button class="btn btn-danger" type="button" data-action="deactivate-account" data-id="${user.id}">${T("Deactivate","إيقاف الحساب")}</button>`:`<button class="btn btn-outline" type="button" data-action="activate-account" data-id="${user.id}">${T("Activate","تفعيل الحساب")}</button><button class="btn btn-danger" type="button" data-action="erase-account" data-id="${user.id}">${T("Erase personal data","محو البيانات الشخصية")}</button>`}</div>`:""}`);
}
function importDialog(){
 openModal(T("Import a list","استيراد قائمة"),`<p>${T("Use a CSV file with these columns. Only name and email are required.","استخدم ملف CSV بهذه الأعمدة. الاسم والبريد فقط إلزاميان.")}</p><code class="code-line" dir="ltr">name,email,role,department,stage,manager_email</code><details><summary>${T("Accepted values","القيم المقبولة")}</summary><p class="small" dir="ltr">role: learner, manager, admin<br>department: ${departments.map(d=>d.id).join(", ")}<br>stage: ${careerStages.map(s=>s.id).join(", ")}</p></details><form id="import-form" novalidate>${field("import-file",T("CSV file (up to 200 people)","ملف CSV (حتى 200 شخص)"),`<input id="import-file" name="file" type="file" accept=".csv,text/csv" required>`)}<div id="import-error" class="form-error" role="alert"></div><div class="form-actions"><button class="btn btn-outline" type="button" data-action="account-template">${T("Download template","تنزيل نموذج")}</button><button class="btn btn-red" type="submit">${T("Import","استيراد")}</button></div></form>`);
}
const account=id=>(team.data.accounts||[]).find(u=>u.id===id);
async function reloadTeam(...keys){for(const key of keys)delete team.data[key];await refresh();rerender();}
async function attempt(action){try{await action();}catch(error){if(error.status===401)team.expired=true;toast(errorText(error),"error");}}
export async function teamAction(action,id){
 switch(action){
  case "team-retry":failedLoad="";pendingLoad="";rerender();return true;
  case "team-sync":await attempt(async()=>{const sent=await flushQueue();if(sent)await refresh();rerender();toast(sent?T("Everything is sent.","تم إرسال كل شيء."):T("Not sent yet. Try again later.","لم يُرسل بعد. حاول لاحقًا."),sent?"success":"warning");});return true;
  case "team-logout":{
   const waiting=(state.teamQueue||[]).length;
   if(waiting&&!await confirmDialog(T("Work is still waiting","ما زال هناك عمل بانتظار الإرسال"),T("Some changes have not reached the server. If you sign out now, they stay on this device until you sign in here again.","بعض التغييرات لم تصل إلى الخادم. إذا خرجت الآن فستبقى على هذا الجهاز حتى تسجل الدخول هنا مجددًا."),T("Sign out anyway","سجّل الخروج رغم ذلك")))return true;
   const remove=!waiting&&await confirmDialog(T("Is this a shared device?","هل هذا جهاز مشترك؟"),T("Notes and tools are saved only on this device. Remove them if other people use it.","تُحفظ الملاحظات والأدوات على هذا الجهاز فقط. احذفها إذا كان يستخدمه آخرون."),T("Shared: remove my copy","مشترك: احذف نسختي"),T("Mine: keep my copy","جهازي: احتفظ بها"));
   await attempt(async()=>{await signOut(!remove);location.hash="/team";rerender();toast(T("Signed out.","تم تسجيل الخروج."));});return true;
  }
  case "edit-evidence":{const item=team.data.evidence.find(e=>e.id===id);if(item)openModal(T("Edit evidence","تعديل الدليل"),evidenceForm(item));return true;}
  case "toggle-share":await attempt(async()=>{const item=team.data.evidence.find(e=>e.id===id);await request("PUT",`/api/evidence/${id}`,{shared:!item.shared});await reloadTeam();toast(item.shared?T("Sharing stopped.","توقفت المشاركة."):T("Shared with your manager.","تمت المشاركة مع مديرك."));});return true;
  case "delete-evidence":if(await confirmDialog(T("Delete this evidence?","حذف هذا الدليل؟"),T("The evidence and its reviews are removed.","سيُحذف الدليل ومراجعاته."),T("Delete","حذف")))await attempt(async()=>{await request("DELETE",`/api/evidence/${id}`);await reloadTeam();toast(T("Evidence deleted.","تم حذف الدليل."));});return true;
  case "cancel-assignment":if(await confirmDialog(T("Cancel this assignment?","إلغاء هذا التكليف؟"),T("The person keeps any progress already made.","يحتفظ الشخص بأي تقدم أحرزه."),T("Cancel assignment","إلغاء التكليف"),T("Keep it","أبقِه")))await attempt(async()=>{await request("DELETE",`/api/assignments/${id}`);await reloadTeam("detail");toast(T("Assignment cancelled.","تم إلغاء التكليف."));});return true;
  case "report-csv":{const r=team.data.report;downloadFile(`kad-learning-report-${today()}.csv`,toCsv([["name","email","department","unit","track","best score %","completed on"],...r.rows.map(x=>[x.name,x.email,x.department==="none"?"":getDepartment(x.department)?.title.en||x.department,getUnit(x.unitId)?.title.en||x.unitId,getUnit(x.unitId)?.trackId.toUpperCase()||"",x.bestScore,(x.completedAt||"").slice(0,10)])]),"text/csv;charset=utf-8");return true;}
  case "more-audit":await attempt(async()=>{const older=await request("GET",`/api/admin/audit?before=${team.data.audit.at(-1).id}`);if(older.events.length)team.data.audit.push(...older.events);else toast(T("No older activity.","لا يوجد نشاط أقدم."),"info");rerender();});return true;
  case "new-account":accountDialog();return true;
  case "edit-account":accountDialog(account(id));return true;
  case "import-accounts":importDialog();return true;
  case "account-template":downloadFile("kad-people-template.csv",toCsv([["name","email","role","department","stage","manager_email"],["Example Manager","manager@company.example","manager","architecture","leader",""],["Example Engineer","engineer@company.example","learner","mep","emerging","manager@company.example"]]),"text/csv;charset=utf-8");return true;
  case "reset-account":if(await confirmDialog(T("Create a new password?","إنشاء كلمة مرور جديدة؟"),T("The old password stops working and open sessions end.","تتوقف كلمة المرور القديمة وتنتهي الجلسات المفتوحة."),T("Create password","أنشئ كلمة المرور")))await attempt(async()=>{const user=account(id),result=await request("POST",`/api/admin/users/${id}/reset-password`,{});await reloadTeam("accounts");secretDialog(T("New temporary password","كلمة مرور مؤقتة جديدة"),[{email:user.email,password:result.temporaryPassword}]);});return true;
  case "deactivate-account":if(await confirmDialog(T("Deactivate this account?","إيقاف هذا الحساب؟"),T("The person can no longer sign in. Their records stay until you erase them.","لن يستطيع الشخص الدخول. تبقى سجلاته حتى تمحوها."),T("Deactivate","إيقاف الحساب")))await attempt(async()=>{await request("PATCH",`/api/admin/users/${id}`,{active:false});await reloadTeam("accounts");toast(T("Account deactivated.","تم إيقاف الحساب."));});return true;
  case "activate-account":await attempt(async()=>{await request("PATCH",`/api/admin/users/${id}`,{active:true});closeModal();await reloadTeam("accounts");toast(T("Account activated.","تم تفعيل الحساب."));});return true;
  case "erase-account":if(await confirmDialog(T("Erase all personal data?","محو كل البيانات الشخصية؟"),T("Name, email, progress, evidence and assignments are deleted permanently. This cannot be undone.","يُحذف الاسم والبريد والتقدم والأدلة والتكليفات نهائيًا. لا يمكن التراجع."),T("Erase permanently","محو نهائي")))await attempt(async()=>{await request("POST",`/api/admin/users/${id}/erase`,{});await reloadTeam("accounts");toast(T("Personal data erased.","تم محو البيانات الشخصية."));});return true;
 }
 return false;
}
export async function teamSubmit(form,data,submitter){
 const button=submitter||form.querySelector('button[type="submit"]'),run=async(errorId,action)=>{if(button)button.disabled=true;document.getElementById(errorId).textContent="";try{await action();}catch(error){showError(errorId,error);}finally{if(button)button.disabled=false;}};
 const text=key=>String(data.get(key)||"");
 if(form.classList.contains("review-form")){await run(`review-error-${form.dataset.id}`,async()=>{await request("POST",`/api/reviews/${form.dataset.id}`,{decision:submitter?.value,comment:text("comment")});await reloadTeam();toast(T("Review sent.","تم إرسال المراجعة."));});return true;}
 switch(form.id){
  case "team-login-form":await run("team-login-error",async()=>{await signIn(text("email"),text("password"));rerender();});return true;
  case "team-password-form":await run("team-password-error",async()=>{await request("POST","/api/auth/password",{currentPassword:text("currentPassword"),newPassword:text("newPassword")});await refresh();rerender();toast(T("Password saved.","تم حفظ كلمة المرور."));});return true;
  case "evidence-form":await run("evidence-error",async()=>{const id=form.dataset.id,body={summary:text("summary"),result:text("result"),nextStep:text("nextStep"),shared:data.has("shared")};if(id)await request("PUT",`/api/evidence/${id}`,body);else await request("POST","/api/evidence",{...body,unitId:text("unitId")});if(id)closeModal();await refresh();if(route.params.get("unit"))location.hash="/team/evidence";else rerender();toast(T("Evidence saved.","تم حفظ الدليل."));});return true;
  case "assign-form":await run("assign-error",async()=>{const result=await request("POST","/api/assignments",{userIds:data.getAll("userIds"),unitIds:data.getAll("unitIds"),dueAt:text("dueAt")||null});await reloadTeam("detail");toast(`${T(`${result.created} assignment(s) created.`,`تم إنشاء ${number(result.created)} تكليف.`)}${result.skipped?` ${T(`${result.skipped} already open or completed.`,`${number(result.skipped)} مفتوح أو مكتمل بالفعل.`)}`:""}`);});return true;
  case "account-form":await run("account-error",async()=>{const id=form.dataset.id,body={name:text("name"),role:text("role"),managerId:text("managerId")||null,department:text("department"),stage:text("stage")};
   if(id){await request("PATCH",`/api/admin/users/${id}`,body);closeModal();await reloadTeam("accounts","report");toast(T("Changes saved.","تم حفظ التغييرات."));}
   else{const result=await request("POST","/api/admin/users",{...body,email:text("email")});closeModal();await reloadTeam("accounts","report");secretDialog(T("Account created","تم إنشاء الحساب"),[{email:result.user.email,password:result.temporaryPassword}]);}});return true;
  case "import-form":await run("import-error",async()=>{
   const file=data.get("file"),fail=message=>{document.getElementById("import-error").textContent=message;};
   if(!file?.size||file.size>250000)return fail(T("Choose a CSV file smaller than 250 KB.","اختر ملف CSV أصغر من 250 كيلوبايت."));
   const [heads=[],...lines]=parseCsv(await file.text()),columns=heads.map(h=>h.toLowerCase().replace(/[\s-]+/g,"_")),cell=(line,key)=>line[columns.indexOf(key)]||"";
   if(!columns.includes("name")||!columns.includes("email"))return fail(T("The first row must contain name and email.","يجب أن يحتوي الصف الأول على name وemail."));
   if(!lines.length||lines.length>200)return fail(T("The file must contain 1 to 200 people.","يجب أن يحتوي الملف على 1 إلى 200 شخص."));
   const result=await request("POST","/api/admin/users/import",{rows:lines.map(line=>({name:cell(line,"name"),email:cell(line,"email"),role:cell(line,"role").toLowerCase()||"learner",department:cell(line,"department").toLowerCase(),stage:cell(line,"stage").toLowerCase(),managerEmail:cell(line,"manager_email")}))});
   closeModal();await reloadTeam("accounts","report");
   if(result.created.length)secretDialog(T(`${result.created.length} account(s) created`,`تم إنشاء ${number(result.created.length)} حساب`),result.created.map(x=>({email:x.user.email,password:x.temporaryPassword})));
   else openModal(T("No accounts were created","لم يُنشأ أي حساب"),"");
   if(result.errors.length)document.querySelector(".modal").insertAdjacentHTML("beforeend",`<h3>${T("Rows that need attention","صفوف تحتاج مراجعة")}</h3><ul class="idea-list">${result.errors.map(e=>`<li>${T("Row","الصف")} ${number(e.row+1)} · <span dir="ltr">${esc(e.email||"—")}</span>: ${errorText(e)}</li>`).join("")}</ul>`);
  });return true;
 }
 return false;
}
export function teamChange(el){
 if(el.dataset.checkAll){el.form.querySelectorAll(`input[name="${el.dataset.checkAll}"]`).forEach(box=>{box.checked=el.checked;});return true;}
 if("pathPicker" in el.dataset){const path=new Set(getDepartment(el.value)?.path||[]);el.form.querySelectorAll('input[name="unitIds"]').forEach(box=>{box.checked=path.has(box.value);});return true;}
 return false;
}
