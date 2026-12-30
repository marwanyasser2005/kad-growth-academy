import {staffOnly,blocked} from "./core/guard.mjs";
// Application frame: start, routes, drawing and events. Pages load on demand.
import {esc,uid} from "./core/dom.mjs";
import {ContentError,loadCatalog,loadDetails,loadFile,loadLesson} from "./core/content.mjs";
import {handlers,navigate as go,on,setFrame} from "./core/kit.mjs";
import {T,adoptExternalChange,flushRecord,onSave,openRecord,persist,rememberedAccount,route,setJourneys,setRoute,state,toggleMark} from "./core/store.mjs";
import {connect,feature,flushQueue,onTeamChange,refreshTeam,saveLanguage,signedIn,team} from "./core/team.mjs";
import {alert,applyAppearance,button,closeDialog,dialogOpen,skeleton,toast} from "./ui/components.mjs";
import {accountMenu,banner,shell} from "./ui/shell.mjs";
import {readNames,saveNames} from "./ui/names.mjs";
import {setDevice,soundOn} from "./core/device.mjs";
import {play} from "./ui/sound.mjs";

const app=document.getElementById("app");
const PAGES={
  "/positions":()=>import("./pages/positions.mjs"),
  "/journey":()=>import("./pages/journey.mjs"),"/":()=>import("./pages/home.mjs"),"/welcome":()=>import("./pages/welcome.mjs"),"/signin":()=>import("./pages/signin.mjs"),
  "/learning":()=>import("./pages/learning.mjs"),"/academies":()=>import("./pages/academies.mjs"),"/academies/:id":()=>import("./pages/academy.mjs"),"/tracks/:id":()=>import("./pages/track.mjs"),"/specializations":()=>import("./pages/specializations.mjs"),"/specializations/:id":()=>import("./pages/specialization.mjs"),"/play/:id":()=>import("./pages/play.mjs"),
  "/lesson/:id":()=>import("./pages/lesson.mjs"),"/test/:kind/:ref":()=>import("./pages/test.mjs"),
  "/plan":()=>import("./pages/plan.mjs"),"/plan/idp":()=>import("./pages/idp.mjs"),"/skills":()=>import("./pages/skills.mjs"),"/skills/:id":()=>import("./pages/skill.mjs"),"/career":()=>import("./pages/career.mjs"),"/onboarding":()=>import("./pages/onboarding.mjs"),"/mentoring":()=>import("./pages/mentoring.mjs"),
  "/practice":()=>import("./pages/practice.mjs"),"/practice/sim/:id":()=>import("./pages/simulation.mjs"),"/practice/case/:id":()=>import("./pages/case.mjs"),"/practice/challenge":()=>import("./pages/challenge.mjs"),
  "/cases":()=>import("./pages/studies.mjs"),"/cases/:id":()=>import("./pages/study.mjs"),"/lead":()=>import("./pages/lead.mjs"),"/lead/experiment":()=>import("./pages/experiment.mjs"),"/lead/workshop/:unit":()=>import("./pages/workshop-kit.mjs"),"/lead/:level":()=>import("./pages/lead-level.mjs"),"/lead/:level/:unit":()=>import("./pages/lead-unit.mjs"),
  "/ai":()=>import("./pages/ai.mjs"),"/ai/prompts":()=>import("./pages/prompts.mjs"),"/ai/prompts/:id":()=>import("./pages/prompt.mjs"),"/ai/checker":()=>import("./pages/checker.mjs"),"/ai/documents":()=>import("./pages/documents.mjs"),
  "/knowledge":()=>import("./pages/knowledge.mjs"),"/knowledge/glossary":()=>import("./pages/glossary.mjs"),"/knowledge/sectors":()=>import("./pages/sectors.mjs"),"/knowledge/sectors/:id":()=>import("./pages/sector.mjs"),
  "/knowledge/videos":()=>import("./pages/videos.mjs"),"/knowledge/video/:id":()=>import("./pages/video.mjs"),"/knowledge/guide/:id":()=>import("./pages/guide.mjs"),"/knowledge/shelf/:id":()=>import("./pages/shelf.mjs"),"/knowledge/sample/:id":()=>import("./pages/sample.mjs"),"/knowledge/article/:id":()=>import("./pages/article.mjs"),"/knowledge/write":()=>import("./pages/write.mjs"),"/knowledge/write/:id":()=>import("./pages/write.mjs"),
  "/knowledge/people":()=>import("./pages/people.mjs"),"/knowledge/workshops":()=>import("./pages/workshops.mjs"),"/knowledge/workshops/:id":()=>import("./pages/workshop.mjs"),"/knowledge/departments":()=>import("./pages/departments.mjs"),"/knowledge/departments/:id":()=>import("./pages/department.mjs"),
  "/resources":()=>import("./pages/resources.mjs"),"/resources/:id":()=>import("./pages/template.mjs"),"/innovation":()=>import("./pages/innovation.mjs"),"/innovation/:id":()=>import("./pages/idea.mjs"),
  "/progress":()=>import("./pages/progress.mjs"),"/achievements":()=>import("./pages/achievements.mjs"),"/certificate/:id":()=>import("./pages/certificate.mjs"),"/verify/:code":()=>import("./pages/verify.mjs"),"/notes":()=>import("./pages/notes.mjs"),"/search":()=>import("./pages/search.mjs"),
  "/notifications":()=>import("./pages/notifications.mjs"),"/profile":()=>import("./pages/profile.mjs"),"/settings":()=>import("./pages/settings.mjs"),"/help":()=>import("./pages/help.mjs"),
  "/about":()=>import("./pages/about.mjs"),"/company":()=>import("./pages/company.mjs"),"/sources":()=>import("./pages/sources.mjs"),"/privacy":()=>import("./pages/privacy.mjs"),"/terms":()=>import("./pages/terms.mjs"),
  "/team":()=>import("./pages/team.mjs"),"/team/evidence":()=>import("./pages/evidence.mjs"),"/team/assign":()=>import("./pages/assign.mjs"),"/team/person/:id":()=>import("./pages/person.mjs"),
  "/analytics":()=>import("./pages/analytics.mjs"),"/studio/videos":()=>import("./pages/video-register.mjs"),"/mentor":()=>import("./pages/mentor.mjs"),"/mentor/talk/:id":()=>import("./pages/talk.mjs"),"/about/brand":()=>import("./pages/brand-review.mjs"),"/insights":()=>import("./pages/insights.mjs"),"/pilot":()=>import("./pages/pilot.mjs"),"/pilot/:id":()=>import("./pages/pilot.mjs"),"/studio":()=>import("./pages/studio.mjs"),"/studio/approvals":()=>import("./pages/approvals.mjs"),"/studio/:kind/:id":()=>import("./pages/editor.mjs"),"/admin":()=>import("./pages/admin.mjs"),"/admin/:tab":()=>import("./pages/admin.mjs")
};
const TABLE=Object.entries(PAGES).map(([pattern,load])=>({pattern,load,regex:new RegExp(`^${pattern.replace(/:(\w+)/g,"(?<$1>[^/]+)")}$`)}));
// Addresses from releases 1 to 3.
const MOVED=[[/^\/(home|)$/,"/"],[/^\/academy$/,"/academies"],[/^\/academy\/(.+)$/,"/tracks/$1"],[/^\/unit\/(.+)$/,"/lesson/$1"],[/^\/sectors$/,"/knowledge/sectors"],[/^\/sectors\/(.+)$/,"/knowledge/sectors/$1"],
  [/^\/(leadership|library)$/,"/knowledge/videos"],[/^\/learn\/(.+)$/,"/knowledge/video/$1"],[/^\/saved$/,"/learning?tab=saved"],[/^\/practice\/(?!sim\/|case\/|challenge$)([^/]+)$/,"/practice/case/$1"],[/^\/toolkit$/,"/resources"],[/^\/toolkit\/(.+)$/,"/resources/$1"],
  [/^\/assessment$/,"/skills"],[/^\/capstone$/,"/practice/challenge"],[/^\/certificate$/,"/achievements"],[/^\/(login|register|forgot-password|reset-password)$/,"/signin"],[/^\/(manager|team\/members)$/,"/team"],[/^\/team\/(learning|account)$/,"/learning"],[/^\/team\/(people|activity|reports?)$/,"/admin"]];

function parse(){
  const raw=location.hash.slice(1)||"/",[path,qs=""]=raw.split("?");let clean=path.startsWith("/")?path.replace(/\/+$/,"")||"/":"/404";
  for(const [from,to] of MOVED)if(from.test(clean)&&!(clean==="/"))return {moved:clean.replace(from,to)+(qs&&!to.includes("?")?`?${qs}`:"")};
  for(const row of TABLE){const m=row.regex.exec(clean);if(m){const params={};try{for(const [k,v] of Object.entries(m.groups||{}))params[k]=decodeURIComponent(v);}catch{break;}return {path:clean,params,query:new URLSearchParams(qs),row};}}
  return {path:clean,params:{},query:new URLSearchParams(qs),row:{pattern:"404",load:()=>import("./pages/missing.mjs")}};
}
function focusKey(){
  const el=document.activeElement;if(!el||el===document.body||!app.contains(el))return "";
  if(el.id)return `#${CSS.escape(el.id)}`;
  if(el.name&&el.type==="radio")return `[name="${CSS.escape(el.name)}"][value="${CSS.escape(el.value)}"]`;
  if(el.dataset.action)return `[data-action="${el.dataset.action}"]${["id","value","type"].map(k=>el.dataset[k]?`[data-${k}="${CSS.escape(el.dataset[k])}"]`:"").join("")}`;
  return el.getAttribute("href")?`a[href="${CSS.escape(el.getAttribute("href"))}"]`:"";
}
// Text that was typed but not saved yet survives a redraw, for example when the language changes.
function formValues(){return [...document.querySelectorAll("#main input[id],#main textarea[id],#main select[id]")].filter(el=>el.type!=="file"&&el.type!=="password").map(el=>[el.id,["checkbox","radio"].includes(el.type)?el.checked:el.value]);}
function caret(){const el=document.activeElement;try{return el?.id&&el.selectionStart!==null&&el.selectionStart!==undefined?[el.id,el.selectionStart,el.selectionEnd]:null;}catch{return null;}}
function restoreForm(values){for(const [id,value] of values){const el=document.getElementById(id);if(!el)continue;if(typeof value==="boolean")el.checked=value;else if(el.value!==value&&!(el.tagName==="SELECT"&&![...el.options].some(o=>o.value===value)))el.value=value;}}

let current=null,ticket=0,drawn="",main=()=>document.getElementById("main");
// Going back returns to the same place on the page and to the link that was used. Every history entry has a key.
const PLACES="kad-growth.places",places=new Map();let entry="";
try{for(const [k,v] of JSON.parse(sessionStorage.getItem(PLACES)||"[]"))places.set(k,v);history.scrollRestoration="manual";}catch{}
const leavePlace=()=>{if(entry&&drawn)places.set(entry,{y:Math.round(window.scrollY),focus:focusKey()});};
window.addEventListener("pagehide",()=>{leavePlace();try{sessionStorage.setItem(PLACES,JSON.stringify([...places].slice(-60)));}catch{}});
async function render({keep=false,fields=true,focus="",local=false}={}){
  const next=parse();
  if(next.moved!==undefined){location.replace(`#${next.moved}`);return;}
  if(!state.language&&next.path!=="/welcome"){setRoute({path:"/welcome",params:{},query:new URLSearchParams({to:String(next.query)?`${next.path}?${next.query}`:next.path}),row:TABLE.find(r=>r.pattern==="/welcome")});}
  else if(staffOnly()&&!signedIn()&&!["/signin","/welcome","/privacy","/terms"].includes(next.path)){
    setRoute({path:"/signin",params:{},query:new URLSearchParams(),row:TABLE.find(r=>r.pattern==="/signin")});
  }else setRoute(next);
  const mine=++ticket,same=keep&&drawn===location.hash;document.body.classList.remove("nav-open");
  const moved=!same&&!keep;if(moved){closeDialog();leavePlace();current?.leave?.();current=null;}
  let module,html,trail=[],title="KAD ELEVATE Academy",problem=null;
  const wait=!same&&setTimeout(()=>{if(mine===ticket&&main())main().innerHTML=`<div class="page">${skeleton()}</div>`;},180);
  if(!staffOnly()&&route.row.pattern==="/lesson/:id")loadLesson(route.params.id).catch(()=>{});
  try{
    module=blocked(route)?await import("./pages/positions.mjs"):await route.row.load();
    const page=module.page;
    if(page.feature&&signedIn()&&!feature(page.feature)){html=switchedOff();trail=[[T("Not available","غير متاح")]];title=T("Not available","غير متاح");}
    else if(page.team&&!team.user){html=needSignIn();trail=[[T("Sign in","تسجيل الدخول")]];title=T("Sign in","تسجيل الدخول");}
    else{
      if(page.details)setJourneys((await loadDetails()).journeys);
      const data=local&&same&&current===page?current.data:page.load?await page.load(route.params,route.query):undefined;if(mine!==ticket)return;
      html=page.view(route.params,data,route.query);title=page.title?.(route.params,data)||"";trail=page.crumbs?.(route.params,data)||[[title]];
      current=page;current.data=data;
    }
  }catch(error){
    if(mine!==ticket)return;problem=error;html=failure(error);trail=[[T("Not available","غير متاح")]];
    if(!(error instanceof ContentError)&&!error.status)console.error(error);
  }finally{clearTimeout(wait);}
  if(mine!==ticket)return;
  // Read the open page at the last moment, so that nothing typed while the data was on its way is lost.
  const scroll=window.scrollY,key=same?focusKey():"",at=same&&caret(),values=same&&fields?formValues():[];
  const first=!drawn;if(!same&&!history.state?.key)history.replaceState({key:uid("p")},"");if(!same)entry=history.state?.key||"";
  const place=moved||first?places.get(entry):null;
  applyAppearance();app.innerHTML=module?.page?.bare&&!problem?html:shell(html,trail);if(moved&&!first)document.querySelector("#main .page")?.classList.add("enter");
  document.title=`${title||"KAD ELEVATE"} | KAD ELEVATE Academy`;
  if(same)restoreForm(values);
  window.scrollTo(0,same?scroll:place?.y||0);drawn=location.hash;app.dataset.renderedHash=drawn;
  if(!problem)current?.after?.(route.params,current.data);
  if(moved&&!problem&&!module?.page?.bare)celebrate();
  const target=(focus&&document.querySelector(focus))||(key&&document.querySelector(key))||(moved&&!first&&place?.focus&&document.querySelector(place.focus));
  if(target){target.focus({preventScroll:!focus});if(at&&target.id===at[0])target.setSelectionRange?.(at[1],at[2]);}else if(!same&&!first)document.querySelector("#main h1")?.focus({preventScroll:true});
  for(const el of document.querySelectorAll(".tabs [aria-current],#side [aria-current]")){const box=el.closest(".tabs,.side-nav");if(!box)continue;const a=el.getBoundingClientRect(),b=box.getBoundingClientRect();if(a.left<b.left||a.right>b.right)box.scrollLeft+=a.left+a.width/2-(b.left+b.width/2);if(a.top<b.top||a.bottom>b.bottom)box.scrollTop+=a.top+a.height/2-(b.top+b.height/2);}
}
// A certificate that became ready, here or on another device, is shown once.
function celebrate(){if(state.language&&route.row.pattern!=="/certificate/:id")loadDetails().then(()=>import("./ui/celebrate.mjs")).then(m=>{if(!dialogOpen())m.celebrateAwards();}).catch(()=>{});}
const needSignIn=()=>`<div class="page read">${alert("",T("This page needs Team mode","هذه الصفحة تحتاج وضع الفريق"),team.available?T("Sign in with your company account to open it.","سجّل الدخول بحساب الشركة لفتحها."):T("Your company has not connected the team service here. Everything in Personal mode keeps working.","لم تربط الشركة خدمة الفريق هنا. كل ما في الوضع الشخصي يعمل كالمعتاد."),{actions:team.available?`<a class="btn primary" href="#/signin">${T("Sign in","تسجيل الدخول")}</a>`:`<a class="btn" href="#/help">${T("What is Team mode?","ما هو وضع الفريق؟")}</a>`})}</div>`;
const switchedOff=()=>`<div class="page read"><h1 class="sr" tabindex="-1">${T("Not available","غير متاح")}</h1>${alert("",T("Your company has switched this part off","أوقفت شركتك هذا الجزء"),T("Ask your administrator if you need it for your work.","اسأل مسؤول النظام إذا كنت تحتاجه لعملك."),{actions:`<a class="btn" href="#/">${T("Home","الرئيسية")}</a>`})}</div>`;
function failure(error){
  // After a new release the files of the open version are gone. Reloading brings the new ones.
  const updated=navigator.onLine!==false&&(/module script|dynamically imported/i.test(error.message)||(error instanceof ContentError&&error.message==="404"));
  if(updated)return `<div class="page read">${alert("",T("The academy was updated","تم تحديث الأكاديمية"),T("Reload the page to continue. Your saved work is safe.","أعد تحميل الصفحة للمتابعة. عملك المحفوظ آمن."),{actions:button(T("Reload","أعد التحميل"),{action:"reload",variant:"primary",icon:"rotate-ccw"})})}</div>`;
  const offline=error instanceof ContentError||error.code==="OFFLINE",denied=error.status===403;
  return `<div class="page read">${alert("danger",offline?T("This page could not be loaded","تعذر تحميل هذه الصفحة"):denied?T("You do not have access to this page","لا تملك صلاحية لهذه الصفحة"):T("Something went wrong","حدث خطأ"),offline?T("Check your connection. Pages that you opened before also work offline.","تحقق من اتصالك. الصفحات التي فتحتها من قبل تعمل دون اتصال أيضًا."):denied?T("Ask your administrator if you need it for your work.","اسأل مسؤول النظام إذا كنت تحتاجها لعملك."):T("Your saved work is safe. Try again, or go back to Home.","عملك المحفوظ آمن. حاول مرة أخرى أو ارجع إلى الرئيسية."),{actions:`${button(T("Try again","حاول مرة أخرى"),{action:"retry",variant:"primary"})}<a class="btn" href="#/">${T("Home","الرئيسية")}</a>`})}${offline||denied?"":`<p class="tiny muted ltr">${esc(error.message||"")}</p>`}</div>`;
}
let stale=false;
function redraw(options){if(dialogOpen()){stale=true;return;}return render({keep:true,...options});}
document.addEventListener("kad:dialog-closed",()=>{if(stale){stale=false;render({keep:true});}});
setFrame({render:redraw,navigate(path){if(location.hash===`#${path}`)render();else location.hash=path;}});

// ---- Events ----
const closeMenus=()=>{const menu=document.getElementById("account-menu");if(menu&&!menu.hidden){menu.hidden=true;document.querySelector('[data-action="account-menu"]')?.setAttribute("aria-expanded","false");}};
document.addEventListener("click",event=>{
  if(!event.target.closest(".pop"))closeMenus();
  const el=event.target.closest("[data-action]");if(!el||el.disabled)return;
  const fn=handlers.click[el.dataset.action];if(!fn)return;
  if(el.tagName!=="INPUT"&&el.tagName!=="LABEL")event.preventDefault();
  Promise.resolve(fn(el,event)).catch(report);
});
document.addEventListener("input",event=>{const name=event.target.dataset?.input;if(name)handlers.input[name]?.(event.target,event);});
document.addEventListener("change",event=>{const name=event.target.dataset?.change;if(name)Promise.resolve(handlers.change[name]?.(event.target,event)).catch(report);});
document.addEventListener("submit",event=>{const form=event.target.closest("[data-form]");if(!form)return;event.preventDefault();Promise.resolve(handlers.submit[form.dataset.form]?.(form,event)).catch(report);});
export function report(error){
  if(error.code==="OFFLINE"||error instanceof ContentError)toast(T("No connection. Your work on this device is saved.","لا يوجد اتصال. عملك على هذا الجهاز محفوظ."));
  else if(error.status)toast(error.message);else{console.error(error);toast(T("Something went wrong. Please try again.","حدث خطأ. حاول مرة أخرى."));}
}
on({
  "click skip":()=>main()?.focus(),"click retry":()=>render(),"click reload":()=>location.reload(),
  "click open-menu":()=>{document.body.classList.add("nav-open");document.querySelector('[data-action="open-menu"]')?.setAttribute("aria-expanded","true");document.querySelector("#side a.nav")?.focus();},
  "click close-menu":(el,event)=>{event.stopPropagation();document.body.classList.remove("nav-open");document.querySelector(".menu-btn")?.focus();},
  "click toggle-sidebar":()=>{state.prefs.sidebar=state.prefs.sidebar==="mini"?"open":"mini";persist();render({keep:true,focus:'[data-action="toggle-sidebar"]'});},
  "click account-menu":el=>{const menu=document.getElementById("account-menu"),open=menu.hidden;menu.innerHTML=accountMenu();menu.hidden=!open;el.setAttribute("aria-expanded",String(open));if(open)menu.querySelector("a,button").focus();},
  "click language":async()=>{
    state.language=state.language==="ar"?"en":"ar";persist();saveLanguage();await render({keep:true});
    // Names of colleagues come from the server in the language of the reader.
    if(signedIn()&&!team.offline)await refreshTeam().then(()=>render({keep:true})).catch(()=>{});
  },
  "submit names":async form=>{const names=readNames(form.dataset.prefix);if(!names)return;await saveNames(names);toast(T("Your name is saved.","حُفظ اسمك."));return render({keep:true,focus:"h1"});},
  "click theme":()=>{state.theme=document.documentElement.dataset.theme==="dark"?"light":"dark";persist();return render({keep:true});},
  "click sound":()=>{setDevice({sound:!soundOn()});play("right");toast(soundOn()?T("Sound is on.","الصوت يعمل."):T("Sound is off.","الصوت متوقف."));return render({keep:true});},
  "click close-dialog":()=>closeDialog(),
  "click palette":async()=>(await import("./ui/palette.mjs")).openPalette(),
  "click mark":el=>{const added=toggleMark(el.dataset.type,el.dataset.id);toast(added?T("Saved. Find it in My learning.","تم الحفظ. تجده في «تعلمي»."):T("Removed from saved items.","أُزيل من المحفوظات."));return render({keep:true});},
  "click sign-out":async()=>(await import("./pages/signin.mjs")).leave(),
  "click team-retry":async()=>{const result=await connect();toast(result==="signed-in"?T("Connected again.","عاد الاتصال."):T("Still no connection.","ما زال الاتصال غير متاح."));return render({keep:true});},
  "click print":()=>window.print(),"click back":()=>history.length>1?history.back():go("/")
});
document.addEventListener("keydown",event=>{
  if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="k"){event.preventDefault();handlers.click.palette();return;}
  if(event.key==="Escape"){if(document.body.classList.contains("nav-open"))document.body.classList.remove("nav-open");closeMenus();}
  if(event.key==="Tab"&&document.body.classList.contains("nav-open")){
    const items=[...document.querySelectorAll("#side a,#side button")].filter(x=>x.offsetParent),first=items[0],last=items.at(-1);
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
  }
});
window.addEventListener("hashchange",()=>{closeDialog();render();});
window.addEventListener("storage",event=>{if(event.key==="kad-growth.active-account"){if(event.newValue!==(rememberedAccount()||null))location.reload();return;}if(adoptExternalChange(event))redraw();});
window.addEventListener("pagehide",flushRecord);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")flushRecord();else if(team.user)refreshTeam().then(drawBanner).catch(()=>{});});
const drawBanner=()=>{const slot=document.getElementById("banner");if(slot&&slot.innerHTML!==banner())slot.innerHTML=banner();};
onTeamChange(drawBanner);
window.addEventListener("online",()=>{if(team.available)connect().then(()=>redraw());});
let warned=false;
onSave(ok=>{if(!ok&&!warned){warned=true;toast(T("This browser cannot save. Export a backup in Settings before you leave.","لا يستطيع هذا المتصفح الحفظ. صدّر نسخة من الإعدادات قبل المغادرة."));}});

async function start(){
  if(document.querySelector('meta[name="kad-mode"]')?.content==="personal"){const callback=new URL(location.href),fragment=new URLSearchParams(callback.hash.slice(1));if(callback.searchParams.has("code")||callback.searchParams.has("error_code")||callback.searchParams.has("error")||fragment.has("error_code")||fragment.has("error")){for(const key of ["error","error_code"])if(fragment.has(key))callback.searchParams.set(key,fragment.get(key));callback.hash="/journey";history.replaceState(null,"",callback);}}
  // The page and its data travel together with the catalog, not one after the other.
  const quiet=job=>job?.catch(()=>{}),opened=await openRecord(rememberedAccount()),first=!state.language;applyAppearance();
  if(state.language){quiet(loadFile("details.json"));quiet(parse().row?.load());}else await render();
  try{await loadCatalog();}catch{app.innerHTML=`<main class="main" id="main">${failure(new ContentError("offline"))}</main>`;return;}
  if(!first)await render();
  // On a first visit the connection waits until the page is there. The language question does not need it.
  const idle=globalThis.requestIdleCallback||(fn=>setTimeout(fn,300));if(!state.language)await new Promise(ready=>idle(ready,{timeout:1500}));
  if(opened.restored)toast(T("Your record was restored from the copy in this browser.","تمت استعادة سجلك من النسخة المحفوظة في هذا المتصفح."));
  const result=await connect();
  if(result==="ended")toast(T("Your session has ended. Sign in again to open your team record.","انتهت جلستك. سجّل الدخول مرة أخرى لفتح سجل الفريق."));
  if(result!=="personal"&&state.language)redraw({fields:false});
  setInterval(()=>{if(team.user&&state.teamQueue.length)flushQueue().catch(()=>{});},30000);
  idle(()=>loadDetails().then(d=>setJourneys(d.journeys)).catch(()=>{}));
  // Long Arabic text has its own typeface. It arrives while the first page is read, ready for the first lesson.
  idle(()=>document.fonts?.load?.('400 1em "IBM Plex Sans Arabic"',"ا").catch(()=>{}));
  if(!staffOnly()&&"serviceWorker" in navigator&&location.protocol.startsWith("http")&&!["0"].includes(new URLSearchParams(location.search).get("sw")))navigator.serviceWorker.register("sw.js").catch(()=>{});
}
start();
