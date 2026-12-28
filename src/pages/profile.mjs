import {esc} from "../core/dom.mjs";
import {catalog} from "../core/content.mjs";
import {on,refresh} from "../core/kit.mjs";
import {T,myStage,persist,state,tr} from "../core/store.mjs";
import {request,signedIn,team} from "../core/team.mjs";
import {icon} from "../ui/icons.mjs";
import {button,check,field,fieldError,input,pageHead,section,select,textarea,toast,toggle} from "../ui/components.mjs";
import {nameFields,namesMissing,readNames,saveNames} from "../ui/names.mjs";
import {departmentOptions,stageOptions,timeOptions} from "./welcome.mjs";
export const ROLE_NAMES=()=>({employee:T("Employee","موظف"),mentor:T("Mentor","مرشد"),manager:T("Manager","مدير"),head:T("Department head","رئيس قسم"),author:T("Content author","كاتب محتوى"),reviewer:T("Content reviewer","مراجع محتوى"),hr:T("HR and learning","الموارد البشرية والتعلم"),executive:T("Executive","الإدارة التنفيذية"),admin:T("System administrator","مسؤول النظام")});
export const page={
  details:true,title:()=>T("Profile","الملف الشخصي"),
  async load(){return signedIn()?request("GET","/profile").catch(()=>null):null;},
  view(p,data){
    const own=state.profile,managed=signedIn();
    return `<div class="page read">${pageHead(T("Profile","الملف الشخصي"),managed?esc(team.user.email):T("It stays on this device and shapes your suggestions.","يبقى على هذا الجهاز ويحدد اقتراحاتك."))}
    <form class="card form" data-form="profile" novalidate><div class="stack s">${nameFields("pf-name",{optional:!managed})}<p class="hint">${T("Used in greetings and on your certificates, each in its own language.","يُستخدم في الترحيب وعلى شهاداتك، كل اسم بلغته.")}</p></div>
    <div class="form-grid">${field({id:"pf-department",label:T("Department","القسم"),control:select({id:"pf-department",value:own.department,options:departmentOptions(),attrs:managed&&team.user.department?"disabled":""})})}${field({id:"pf-stage",label:T("Career stage","المرحلة المهنية"),control:select({id:"pf-stage",value:own.role,options:stageOptions(),attrs:managed&&team.user.stage?"disabled":""})})}${field({id:"pf-time",label:T("Time for learning","وقت التعلم"),control:select({id:"pf-time",value:own.weeklyGoal,options:timeOptions()})})}</div>
    ${myStage()?`<p class="hint">${esc(tr(myStage().title))}: ${esc(tr(myStage().summary))}</p>`:""}
    <fieldset class="stack s"><legend class="label" style="margin-block-end:var(--s3)">${T("Sectors you work on","القطاعات التي تعمل فيها")}</legend><div class="form-grid" style="gap:var(--s2)">${catalog.sectors.map(s=>check({id:`pf-s-${s.id}`,label:esc(tr(s.title)),checked:own.sectors.includes(s.id),value:s.id,attrs:'data-sector="1"'})).join("")}</div></fieldset>
    <div>${button(T("Save profile","احفظ الملف"),{type:"submit",variant:"primary"})}</div>${managed?`<p class="hint">${T("You can add the spelling that is missing. For any other change of name, department or stage, ask HR.","يمكنك إضافة الاسم الناقص بإحدى اللغتين. ولأي تغيير آخر في الاسم أو القسم أو المرحلة راجع الموارد البشرية.")}</p>`:""}</form>
    ${data?`<form class="card form" data-form="directory" novalidate><h2 style="font-size:var(--t-card)">${T("Help colleagues","ساعد زملاءك")}</h2>${toggle({id:"dir-on",label:T("Show me in the directory","أظهرني في الدليل"),hint:T("Colleagues see your name, title and topics. Off by default.","يرى الزملاء اسمك ومسماك وموضوعاتك. متوقف افتراضيًا."),checked:data.visible})}${field({id:"dir-title",label:T("Job title","المسمى الوظيفي"),optional:true,control:input({id:"dir-title",value:data.title,attrs:'maxlength="120"'})})}${field({id:"dir-about",label:T("What can people ask you about?","عمّ يمكن سؤالك؟"),optional:true,control:textarea({id:"dir-about",value:data.about,rows:2,max:500})})}
    <fieldset><legend class="label" style="margin-block-end:var(--s3)">${T("Topics (up to six)","الموضوعات (حتى ستة)")}</legend><div class="form-grid" style="gap:var(--s2)">${catalog.skills.map(s=>check({id:`dir-${s.id}`,label:esc(tr(s.title)),checked:data.skills.includes(s.id),value:s.id,attrs:'data-topic="1"'})).join("")}</div></fieldset><div>${button(T("Save","حفظ"),{type:"submit"})}</div></form>
    <section class="card stack"><h2 style="font-size:var(--t-card)">${T("Account","الحساب")}</h2><dl class="facts"><div><dt>${T("Roles","الأدوار")}</dt><dd>${team.user.roles.map(r=>ROLE_NAMES()[r]).join(T(", ","، "))}</dd></div><div><dt>${T("Manager","المدير")}</dt><dd>${esc(data.manager||"—")}</dd></div></dl>${data.sso?"":`<details class="disclosure" style="border:0"><summary>${T("Change password","تغيير كلمة المرور")}${icon("chevron-down")}</summary><form class="form" data-form="password" novalidate>${passwordFields()}<div>${button(T("Change password","غيّر كلمة المرور"),{type:"submit"})}</div></form></details>`}</section>`:""}</div>`;
  }
};
export const newPasswordFields=()=>`${field({id:"pw-new",label:T("New password","كلمة المرور الجديدة"),hint:T("At least 12 characters. Four random words work well.","12 حرفًا على الأقل. أربع كلمات عشوائية خيار جيد."),control:input({id:"pw-new",type:"password",hint:true,attrs:'autocomplete="new-password"'})})}${field({id:"pw-again",label:T("Repeat it","أعد كتابتها"),control:input({id:"pw-again",type:"password",attrs:'autocomplete="new-password"'})})}`;
export const passwordFields=()=>`${field({id:"pw-old",label:T("Current password","كلمة المرور الحالية"),control:input({id:"pw-old",type:"password",attrs:'autocomplete="current-password"'})})}${newPasswordFields()}`;
const val=id=>document.getElementById(id)?.value||"";
// Returns the new password, or an empty text after showing what is wrong with it.
export const checkNewPassword=()=>!fieldError("pw-new",val("pw-new").length<12?T("Use at least 12 characters.","استخدم 12 حرفًا على الأقل."):"")|!fieldError("pw-again",val("pw-again")===val("pw-new")?"":T("The two passwords differ.","كلمتا المرور مختلفتان."))?"":val("pw-new");
export async function changePassword(){
  if(!fieldError("pw-old",val("pw-old")?"":T("Enter your current password.","اكتب كلمة المرور الحالية."))|!checkNewPassword())return false;
  try{const r=await request("POST","/auth/password",{current:val("pw-old"),next:val("pw-new")});if(r.csrfToken)team.csrf=r.csrfToken;}catch(error){if(error.status===401||error.code==="WRONG_PASSWORD"){fieldError("pw-old",T("This password is not correct.","كلمة المرور غير صحيحة."));return false;}if(error.status===400){fieldError("pw-new",error.message);return false;}throw error;}
  return true;
}
on({
  "submit profile":async()=>{const names=readNames("pf-name",{optional:!signedIn()});if(!names)return;if(!signedIn()||namesMissing().length)await saveNames(names);const d=document.getElementById("pf-department"),s=document.getElementById("pf-stage");if(!d.disabled)state.profile.department=d.value;if(!s.disabled)state.profile.role=s.value;state.profile.weeklyGoal=Number(val("pf-time"))||60;state.profile.sectors=[...document.querySelectorAll("[data-sector]:checked")].map(x=>x.value);state.prefs.setup=true;persist();toast(T("Profile saved. Your suggestions are updated.","حُفظ الملف وتحدّثت اقتراحاتك."));return refresh();},
  "submit directory":async()=>{const skills=[...document.querySelectorAll("[data-topic]:checked")].map(x=>x.value);if(skills.length>6){toast(T("Choose up to six topics.","اختر حتى ستة موضوعات."));return;}await request("PUT","/profile",{visible:document.getElementById("dir-on").checked,title:val("dir-title").trim(),about:val("dir-about").trim(),skills});toast(T("Saved.","تم الحفظ."));return refresh();},
  "submit password":async()=>{if(await changePassword()){toast(T("Password changed. Other devices were signed out.","تغيّرت كلمة المرور وسُجّل خروج الأجهزة الأخرى."));return refresh({fields:false});}}
});
