import {esc} from "../core/dom.mjs";
import {catalog,loadCatalog} from "../core/content.mjs";
import {navigate,on,refresh} from "../core/kit.mjs";
import {T,number,persist,route,state,tr} from "../core/store.mjs";
import {logo} from "../ui/brand.mjs";
import {icon} from "../ui/icons.mjs";
import {BUILDINGS,town} from "../ui/iso.mjs";
import {button,field,select} from "../ui/components.mjs";
import {nameFields,readNames,saveNames} from "../ui/names.mjs";

const target=()=>{const to=route.query.get("to");return to&&to!=="/welcome"&&to!=="/"?to:"/";};
// The finished town: what twelve courses look like when all of them are built.
const picture=()=>`<div class="welcome-town" aria-hidden="true">${town(Object.keys(BUILDINGS).map(id=>({id,progress:1,title:""})),{columns:4})}</div>`;
const side=()=>`<div class="welcome-side">${logo(150)}<div class="welcome-words"><strong>${T("Every lesson is a floor. Every course is a building.","كل درس دور. وكل كورس مبنى.")}</strong><p>${T("Short lessons that you can hear, real practice, and a certificate for everything you finish.","دروس قصيرة تسمعها وتجربها، وتطبيق حقيقي، وشهادة لكل ما تنهيه.")}</p></div>${picture()}</div>`;
export const stageOptions=(current=state.profile.role)=>[["",T("Choose…","اختر…")],...catalog.stages.filter(s=>!s.hidden||s.id===current).map(s=>[s.id,esc(tr(s.title))])];
export const departmentOptions=(current=state.profile.department)=>[["",T("Choose…","اختر…")],...catalog.departments.filter(d=>!d.hidden||d.id===current).sort((a,b)=>tr(a.title).localeCompare(tr(b.title),state.language||"ar")).map(d=>[d.id,esc(tr(d.title))])];
export const timeOptions=()=>[30,60,90,120,180].map(n=>[n,T(`${number(n)} minutes a week`,`${number(n)} دقيقة أسبوعيًا`)]);
export const page={
  bare:true,title:()=>T("Welcome","مرحبًا"),
  // The language question needs no content. The questions after it do.
  load(){return state.language?loadCatalog():null;},
  view(){
    if(!state.language)return `<main class="welcome" id="main" tabindex="-1"><div class="welcome-side">${logo(150)}<div class="welcome-words"><strong>تعلّم. طبّق. ارتقِ.<br><span lang="en" dir="ltr">Learn. Apply. Elevate.</span></strong></div>${picture()}</div><div class="welcome-main"><h1 tabindex="-1">اختر لغتك<br><span lang="en" dir="ltr">Choose your language</span></h1><div class="pick"><button type="button" data-action="pick-language" data-value="ar" lang="ar" dir="rtl"><b>العربية</b><span class="muted small">يمكنك تغييرها في أي وقت</span></button><button type="button" data-action="pick-language" data-value="en" lang="en" dir="ltr"><b>English</b><span class="muted small">You can change it at any time</span></button></div></div></main>`;
    return `<main class="welcome" id="main" tabindex="-1">${side()}<div class="welcome-main"><div class="stack s"><h1 tabindex="-1">${T("Set up your path","جهّز مسارك")}</h1><p class="soft">${T("Your name appears in greetings and on certificates in both languages. The other answers choose your first lessons. You can change everything later in your profile.","يظهر اسمك في الترحيب وعلى الشهادات باللغتين، وبقية الإجابات تختار دروسك الأولى. ويمكنك تغيير كل ذلك لاحقًا من ملفك الشخصي.")}</p></div>
    ${document.querySelector('meta[name="kad-mode"]')?.content==="personal"?`<a class="btn primary" href="#/journey">${T("Student, graduate or employee roadmap","خطة الطالب أو الخريج أو الموظف")}</a>`:""}
    <form class="form" data-form="setup" novalidate>${nameFields("w-name")}
    <div class="form-grid">${field({id:"w-department",label:T("Department","القسم"),control:select({id:"w-department",value:state.profile.department,options:departmentOptions()})})}${field({id:"w-stage",label:T("Career stage","المرحلة المهنية"),control:select({id:"w-stage",value:state.profile.role,options:stageOptions()})})}</div>
    ${field({id:"w-time",label:T("Time for learning","وقت التعلم"),control:select({id:"w-time",value:state.profile.weeklyGoal,options:timeOptions()})})}
    <p class="hint">${icon("lock","s")} ${T("These answers stay in this browser. Departments and stages are common ones, not an official KAD list.","تبقى هذه الإجابات في هذا المتصفح. والأقسام والمراحل شائعة وليست قائمة رسمية من كاد.")}</p>
    <div class="actions">${button(T("Show my first lesson","اعرض أول درس لي"),{type:"submit",variant:"primary big",icon:"play"})}${button(T("Skip for now","تخطٍ الآن"),{action:"setup-skip",variant:"quiet"})}</div></form></div></main>`;
  }
};
const done=()=>{state.prefs.setup=true;persist();navigate(target());};
on({
  "click pick-language":el=>{state.language=el.dataset.value;persist();
    // Somebody who came to sign in, or to choose a new password, does that first.
    if(state.prefs.setup||target().startsWith("/signin")||target().startsWith("/journey"))return navigate(target());if(route.path!=="/welcome"||!location.hash.startsWith("#/welcome"))return navigate(`/welcome${target()==="/"?"":`?to=${encodeURIComponent(target())}`}`);return refresh({focus:"h1"});},
  "submit setup":async()=>{const names=readNames("w-name");if(!names)return;await saveNames(names);state.profile.department=document.getElementById("w-department").value;state.profile.role=document.getElementById("w-stage").value;state.profile.weeklyGoal=Number(document.getElementById("w-time").value)||60;done();},
  "click setup-skip":done
});
