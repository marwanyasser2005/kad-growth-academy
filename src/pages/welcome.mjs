import {esc} from "../core/dom.mjs";
import {catalog,loadCatalog} from "../core/content.mjs";
import {navigate,on,refresh} from "../core/kit.mjs";
import {T,number,persist,route,state,tr} from "../core/store.mjs";
import {icon} from "../ui/icons.mjs";
import {button,field,input,select} from "../ui/components.mjs";

const target=()=>{const to=route.query.get("to");return to&&to!=="/welcome"&&to!=="/"?to:"/";};
const sheet=`<svg class="lines" viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="#6b6763" stroke-width="1"><path d="M60 0v800M180 0v800M300 0v800M420 0v800M540 0v800M0 120h600M0 280h600M0 440h600M0 600h600M0 740h600" stroke-dasharray="2 8"/><path d="M180 740V280h240v460M180 440h240M180 600h240M300 740V280"/><path d="M420 600a80 80 0 0 0-80-80M180 440a60 60 0 0 1 60 60" /></g></svg>`;
const side=()=>`<div class="welcome-side">${sheet}<img src="assets/kad-wordmark.png" width="240" height="93" alt="KAD"><div><strong>${T("Learn. Apply. Elevate.","تعلّم. طبّق. ارتقِ.")}</strong><p>${T("Short lessons, real practice and a clear plan for everyone who designs, engineers, builds and supports.","دروس قصيرة وتطبيق حقيقي وخطة واضحة لكل من يصمم ويهندس وينفذ ويساند.")}</p></div></div>`;
export const stageOptions=(current=state.profile.role)=>[["",T("Choose…","اختر…")],...catalog.stages.filter(s=>!s.hidden||s.id===current).map(s=>[s.id,esc(tr(s.title))])];
export const departmentOptions=(current=state.profile.department)=>[["",T("Choose…","اختر…")],...catalog.departments.filter(d=>!d.hidden||d.id===current).sort((a,b)=>tr(a.title).localeCompare(tr(b.title),state.language||"ar")).map(d=>[d.id,esc(tr(d.title))])];
export const timeOptions=()=>[30,60,90,120,180].map(n=>[n,T(`${number(n)} minutes a week`,`${number(n)} دقيقة أسبوعيًا`)]);
export const page={
  bare:true,title:()=>T("Welcome","مرحبًا"),
  // The language question needs no content. The questions after it do.
  load(){return state.language?loadCatalog():null;},
  view(){
    if(!state.language)return `<main class="welcome" id="main" tabindex="-1">${`<div class="welcome-side">${sheet}<img src="assets/kad-wordmark.png" width="240" height="93" alt="KAD"><div><strong>تعلّم. طبّق. ارتقِ.<br><span lang="en" dir="ltr" class="ltr">Learn. Apply. Elevate.</span></strong></div></div>`}<div class="welcome-main"><h1 tabindex="-1">اختر لغتك<br><span lang="en" dir="ltr">Choose your language</span></h1><div class="pick"><button type="button" data-action="pick-language" data-value="ar" lang="ar" dir="rtl"><b>العربية</b><span class="muted small">يمكنك تغييرها في أي وقت</span></button><button type="button" data-action="pick-language" data-value="en" lang="en" dir="ltr"><b>English</b><span class="muted small">You can change it at any time</span></button></div></div></main>`;
    return `<main class="welcome" id="main" tabindex="-1">${side()}<div class="welcome-main"><div class="stack s"><h1 tabindex="-1">${T("Set up your path","جهّز مسارك")}</h1><p class="soft">${T("Four answers let the academy suggest the right first lessons. You can change them later in your profile.","أربع إجابات تساعد الأكاديمية على اقتراح الدروس الأولى المناسبة. ويمكنك تغييرها لاحقًا من ملفك الشخصي.")}</p></div>
    <form class="form" data-form="setup" novalidate>${field({id:"w-name",label:T("Your name","اسمك"),optional:true,control:input({id:"w-name",value:state.profile.name,attrs:'autocomplete="name" maxlength="80"'})})}
    <div class="form-grid">${field({id:"w-department",label:T("Department","القسم"),control:select({id:"w-department",value:state.profile.department,options:departmentOptions()})})}${field({id:"w-stage",label:T("Career stage","المرحلة المهنية"),control:select({id:"w-stage",value:state.profile.role,options:stageOptions()})})}</div>
    ${field({id:"w-time",label:T("Time for learning","وقت التعلم"),control:select({id:"w-time",value:state.profile.weeklyGoal,options:timeOptions()})})}
    <p class="hint">${icon("lock","s")} ${T("These answers stay in this browser. Departments and stages are common ones, not an official KAD list.","تبقى هذه الإجابات في هذا المتصفح. والأقسام والمراحل شائعة وليست قائمة رسمية من كاد.")}</p>
    <div class="actions">${button(T("Show my first lesson","اعرض أول درس لي"),{type:"submit",variant:"primary"})}${button(T("Skip for now","تخطٍ الآن"),{action:"setup-skip",variant:"quiet"})}</div></form></div></main>`;
  }
};
const done=()=>{state.prefs.setup=true;persist();navigate(target());};
on({
  "click pick-language":el=>{state.language=el.dataset.value;persist();
    // Somebody who came to sign in, or to choose a new password, does that first.
    if(state.prefs.setup||target().startsWith("/signin"))return navigate(target());if(route.path!=="/welcome"||!location.hash.startsWith("#/welcome"))return navigate(`/welcome${target()==="/"?"":`?to=${encodeURIComponent(target())}`}`);return refresh({focus:"h1"});},
  "submit setup":()=>{state.profile.name=document.getElementById("w-name").value.trim().slice(0,80);state.profile.department=document.getElementById("w-department").value;state.profile.role=document.getElementById("w-stage").value;state.profile.weeklyGoal=Number(document.getElementById("w-time").value)||60;done();},
  "click setup-skip":done
});
