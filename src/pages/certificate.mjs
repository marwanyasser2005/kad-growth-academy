import {esc} from "../core/dom.mjs";
import {academy,academyLessons,details} from "../core/content.mjs";
import {on,refresh} from "../core/kit.mjs";
import {T,academyRecordReady,dateText,nHours,nLessons,number,requiredModules,state,testOf,tr} from "../core/store.mjs";
import {request,signedIn,team} from "../core/team.mjs";
import {alert,button,copyText,empty,linkButton,pageHead} from "../ui/components.mjs";
import {foundationReady} from "./achievements.mjs";
import {missing} from "./missing.mjs";
export const page={
  details:true,title:()=>T("Completion record","سجل الإتمام"),crumbs:p=>[[T("Achievements","الإنجازات"),"/achievements"],[T("Completion record","سجل الإتمام")]],
  async load({id}){return signedIn()&&academy(id)&&academyRecordReady(academy(id))?request("POST","/certificates",{academy:id}).catch(error=>({error:error.message})):null;},
  view({id},issued){
    const a=academy(id),legacy=id==="leadership";if(!a&&!legacy)return missing();
    if(legacy?!foundationReady():!academyRecordReady(a))return `<div class="page read">${pageHead(T("Completion record","سجل الإتمام"))}${empty("lock",T("Not ready yet","ليس جاهزًا بعد"),legacy?T("Complete the 20 video lessons, the nine written cases and the leadership challenge.","أكمل 20 درس فيديو والحالات التسع المكتوبة وتحدي القيادة."):T(`Complete all lessons of the ${number(requiredModules(a).length)} required modules and pass the final test.`,`أكمل كل دروس الوحدات المطلوبة وعددها ${number(requiredModules(a).length)} واجتز الاختبار النهائي.`),linkButton(legacy?"/knowledge/videos":`/academies/${id}`,T("See what is left","اعرض المتبقي"),{variant:"primary"}))}</div>`;
    const name=team.user?.name||state.profile.name.trim(),title=legacy?T("Leadership Foundation","أساسيات القيادة"):tr(a.title),lessons=legacy?details.videos.lessons.length:requiredModules(a).flatMap(m=>m.lessons).length,minutes=legacy?0:academyLessons(a).filter(l=>requiredModules(a).some(m=>m.lessons.includes(l.id))).reduce((s,l)=>s+l.minutes,0),at=issued?.issuedAt||(legacy?state.capstone.submittedAt:testOf("final",id).passedAt)||new Date().toISOString();
    return `<div class="page">${pageHead(T("Completion record","سجل الإتمام"),"",{actions:button(T("Print or save as PDF","اطبع أو احفظ PDF"),{action:"print",variant:"primary",icon:"printer"})})}
    ${name?"":alert("warn",T("Your name is missing","اسمك ناقص"),T("Add it in your profile before you print.","أضفه في ملفك الشخصي قبل الطباعة."),{actions:linkButton("/profile",T("Add my name","أضف اسمي"),{small:true})})}
    <article class="certificate" id="certificate"><div style="display:flex;justify-content:space-between;gap:1rem;align-items:start;padding-inline-start:4rem"><div><small>KAD ELEVATE Academy</small><h2>${T("Record of completed learning","سجل تعلم مكتمل")}</h2></div><img src="assets/kad-logo.png" alt="KAD" width="1009" height="484" style="height:4rem;background:#000;padding:.375rem .625rem"></div>
    <div><small>${T("This record belongs to","هذا السجل باسم")}</small><p class="to">${esc(name||"—")}</p><p>${T("who completed the academy","الذي أكمل أكاديمية")}</p><p class="to" style="font-size:1.5rem">${esc(title)}</p><p>${nLessons(lessons)}${minutes?` · ${T("about","نحو")} ${nHours(Math.max(1,Math.round(minutes/60)))}`:""} · ${legacy?T("nine cases and a leadership challenge","تسع حالات وتحدي القيادة"):T(`final test passed with ${number(testOf("final",id).best)}%`,`اجتاز الاختبار النهائي بنسبة ${number(testOf("final",id).best)}%`)}</p></div>
    <div style="display:flex;justify-content:space-between;gap:1rem;flex-wrap:wrap;align-items:end"><div><small>${T("Date","التاريخ")}</small><p><b>${dateText(at,{day:"numeric",month:"long",year:"numeric"})}</b></p></div>${issued?.code?`<div><small>${T("Verification code","رمز التحقق")}</small><p><b dir="ltr">${esc(issued.code)}</b></p></div>`:""}<small style="max-width:26rem">${issued?.code?T("Issued by the company’s KAD ELEVATE server. It documents learning in this academy. It is not a professional license or an external accreditation.","صادر عن خادم KAD ELEVATE في الشركة. يوثق التعلم في هذه الأكاديمية وليس ترخيصًا مهنيًا أو اعتمادًا خارجيًا."):T("Personal record from this browser, not verified by anyone. It is not a professional license or an external accreditation.","سجل شخصي من هذا المتصفح لم يتحقق منه أحد. وليس ترخيصًا مهنيًا أو اعتمادًا خارجيًا.")}</small></div></article>
    ${issued?.code?`<p class="no-print">${button(T("Copy verification link","انسخ رابط التحقق"),{action:"cert-link",icon:"link",attrs:`data-value="${esc(issued.code)}"`})}</p>`:issued?.error?alert("",T("Not issued by the server","لم يصدر من الخادم"),esc(issued.error)):""}</div>`;
  }
};
on({"click cert-link":el=>copyText(`${location.origin}${location.pathname}#/verify/${el.dataset.value}`)});
