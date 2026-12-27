import {esc} from "../core/dom.mjs";
import {navigate,on,refresh} from "../core/kit.mjs";
import {T,state} from "../core/store.mjs";
import {request,signIn,signOut,signedIn,team} from "../core/team.mjs";
import {icon} from "../ui/icons.mjs";
import {alert,button,check,field,fieldError,input,linkButton,openDialog,pageHead,toast} from "../ui/components.mjs";
import {changePassword,passwordFields} from "./profile.mjs";
let sso=null;
export const page={
  title:()=>T("Sign in","تسجيل الدخول"),
  async load(){if(team.available&&!team.user)sso=(await request("GET","/health").catch(()=>null))?.sso||null;return null;},
  view(p,d,query){
    if(!team.available)return `<div class="page read">${pageHead(T("Sign in","تسجيل الدخول"))}${alert("",T("There is no sign-in here","لا يوجد تسجيل دخول هنا"),T("This copy of the academy works without accounts. Your progress is saved in this browser. Accounts exist only on a company server with Team mode.","تعمل هذه النسخة دون حسابات ويُحفظ تقدمك في هذا المتصفح. الحسابات موجودة فقط على خادم الشركة بوضع الفريق."),{actions:`${linkButton("/",T("Go to Home","انتقل إلى الرئيسية"),{variant:"primary",small:true})}${linkButton("/help",T("What is Team mode?","ما هو وضع الفريق؟"),{small:true})}`})}</div>`;
    if(team.user?.mustChangePassword)return `<div class="page read">${pageHead(T("Choose your own password","اختر كلمة مرورك"),T("The temporary password works only once.","كلمة المرور المؤقتة تعمل مرة واحدة فقط."))}<form class="card form" data-form="first-password" novalidate>${passwordFields()}<div>${button(T("Save and continue","احفظ وتابع"),{type:"submit",variant:"primary"})}</div></form></div>`;
    if(signedIn()&&!team.expired)return `<div class="page read">${pageHead(T("You are signed in","أنت مسجل الدخول"),esc(team.user.email))}<div class="actions">${linkButton("/",T("Home","الرئيسية"),{variant:"primary"})}${button(T("Sign out","تسجيل الخروج"),{action:"sign-out",icon:"log-out"})}</div></div>`;
    const failed={failed:T("Single sign-on did not finish. Try again.","لم يكتمل تسجيل الدخول الموحد. حاول مرة أخرى."),unknown:T("There is no account for this address yet. Ask HR or your administrator.","لا يوجد حساب لهذا البريد بعد. اسأل الموارد البشرية أو مسؤول النظام.")}[query.get("sso")];
    return `<div class="page read">${pageHead(T("Sign in","تسجيل الدخول"),T("Use the account that HR or your administrator gave you.","استخدم الحساب الذي أعطته لك الموارد البشرية أو مسؤول النظام."))}${failed?alert("danger",failed):""}${team.offline?alert("warn",T("The server cannot be reached now","تعذر الوصول إلى الخادم الآن"),T("You can keep learning. Your work is sent later.","يمكنك متابعة التعلم وسيُرسل عملك لاحقًا.")):""}
    <div class="card stack">${sso?`<a class="btn primary block" href="api/auth/sso/start">${icon("log-in")}<span>${T(`Continue with ${esc(sso.label)}`,`المتابعة باستخدام ${esc(sso.label)}`)}</span></a><hr>`:""}<form class="form" data-form="signin" novalidate>${field({id:"si-email",label:T("Work email","بريد العمل"),control:input({id:"si-email",type:"email",value:team.user?.email||"",attrs:'autocomplete="username" inputmode="email" dir="ltr"'})})}${field({id:"si-password",label:T("Password","كلمة المرور"),control:input({id:"si-password",type:"password",attrs:'autocomplete="current-password" dir="ltr"'})})}<div>${button(T("Sign in","تسجيل الدخول"),{type:"submit",variant:sso?"":"primary"})}</div></form></div>
    <p class="hint">${T("Forgot your password? Your administrator can give you a new temporary one.","نسيت كلمة المرور؟ يستطيع مسؤول النظام إعطاءك كلمة مؤقتة جديدة.")}</p><p>${linkButton("/",T("Continue without signing in","تابع دون تسجيل الدخول"),{variant:"quiet",small:true})}</p></div>`;
  }
};
export function leave(){
  openDialog({title:T("Sign out","تسجيل الخروج"),body:`${state.teamQueue.length?alert("warn",T("Some work has not been sent yet","هناك عمل لم يُرسل بعد"),T("Keep the copy on this device, so that it can be sent when you sign in again.","احتفظ بالنسخة على هذا الجهاز حتى تُرسل عند تسجيل دخولك مرة أخرى.")):""}<p>${T("Your progress is on the company server. Notes, drafts and self-ratings exist only in this browser.","تقدمك محفوظ على خادم الشركة. أما الملاحظات والمسودات والتقييم الذاتي فتوجد في هذا المتصفح فقط.")}</p><form id="out-form" data-form="signout">${check({id:"out-remove",label:T("This is a shared computer: delete the copy in this browser","هذا جهاز مشترك: احذف النسخة من هذا المتصفح")})}</form>`,foot:`<button class="btn primary" type="submit" form="out-form">${T("Sign out","تسجيل الخروج")}</button>`});
}
const val=id=>document.getElementById(id)?.value||"";
on({
  "submit signin":async form=>{
    if(!fieldError("si-email",/^\S+@\S+\.\S+$/.test(val("si-email").trim())?"":T("Enter your email address.","اكتب بريدك الإلكتروني."))|!fieldError("si-password",val("si-password")?"":T("Enter your password.","اكتب كلمة المرور.")))return document.querySelector('[aria-invalid="true"]')?.focus();
    const btn=form.querySelector('[type="submit"]');btn.classList.add("busy");
    try{await signIn(val("si-email").trim(),val("si-password"));}
    catch(error){if(error.status===401||error.status===429){fieldError("si-password",error.message);document.getElementById("si-password").focus();return;}throw error;}finally{btn.classList.remove("busy");}
    if(team.user.mustChangePassword)return refresh({fields:false,focus:"#pw-old"});if(!state.language)state.language=document.documentElement.lang;toast(T("Welcome back.","مرحبًا بعودتك."));navigate("/");
  },
  "submit first-password":async()=>{if(!await changePassword())return;const {refreshTeam}=await import("../core/team.mjs");await refreshTeam();toast(T("Password saved.","حُفظت كلمة المرور."));navigate("/");},
  "submit signout":async()=>{const remove=document.getElementById("out-remove").checked;await signOut(!remove);document.getElementById("dialog")?.close();toast(T("You are signed out.","تم تسجيل خروجك."));navigate("/");return refresh({fields:false});}
});
