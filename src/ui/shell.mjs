// The frame around every page: side navigation, header, mobile navigation and footer.
import {cls,esc} from "../core/dom.mjs";
import {T,number,route,state} from "../core/store.mjs";
import {available,can,team} from "../core/team.mjs";
import {unread} from "../core/notices.mjs";
import {icon} from "./icons.mjs";
import {iconButton} from "./components.mjs";

// [path, icon, label, other path starts that belong to it, permission, feature]
export const NAV=()=>[
  ["",[["/","house",T("Home","الرئيسية")],["/learning","book-open",T("My learning","تعلمي"),["/lesson","/test"]]]],
  [T("Learn","التعلم"),[["/academies","library",T("Academies","الأكاديميات"),["/tracks"]],["/plan","route",T("Development plan","خطة التطوير"),["/career","/onboarding","/mentoring"]],["/skills","target",T("Skills","المهارات")]]],
  [T("Practice","التطبيق"),[["/practice","flask-conical",T("Practice lab","معمل التطبيق")],["/ai","brain-circuit",T("AI workspace","مساحة الذكاء الاصطناعي")]]],
  [T("Find","المعرفة"),[["/knowledge","folder",T("Knowledge hub","مركز المعرفة")],["/resources","clipboard-list",T("Templates","النماذج")],["/innovation","lightbulb",T("Innovation hub","مركز الابتكار"),[],"","ideas"]]],
  [T("My record","سجلي"),[["/progress","chart-column",T("My progress","تقدمي")],["/achievements","award",T("Achievements","الإنجازات"),["/certificate"]]]],
  [T("Manage","الإدارة"),[["/team","users",T("My team","فريقي"),[],"team"],["/analytics","chart-line",T("Analytics","التحليلات"),[],"analytics"],["/studio","pencil",T("Content studio","استوديو المحتوى"),[],"content"],["/admin","settings",T("Administration","إدارة النظام"),[],["admin","company"]]]]
];
export const allowed=item=>(!item[4]||[].concat(item[4]).some(can))&&available(item[5]);
const active=([path,,,also=[]])=>path==="/"?route.path==="/":[path,...also].some(p=>route.path===p||route.path.startsWith(`${p}/`));
const link=item=>`<a class="nav" href="#${item[0]}"${active(item)?' aria-current="page"':""}${state.prefs.sidebar==="mini"?` title="${esc(item[2])}"`:""}>${icon(item[1])}<span>${item[2]}</span></a>`;
export function sidebar(){
  const groups=NAV().map(([title,items])=>[title,items.filter(allowed)]).filter(([,items])=>items.length);
  const mini=state.prefs.sidebar==="mini";
  return `<a class="side-brand" href="#/" aria-label="KAD ELEVATE Academy"><img src="assets/kad-wordmark.png" alt="" width="77" height="30"><span>ELEVATE<br>${T("Academy","أكاديمية")}</span><button type="button" class="icon-btn small side-close" data-action="close-menu" aria-label="${T("Close menu","إغلاق القائمة")}">${icon("x")}</button></a>
  <nav class="side-nav" aria-label="${T("Main navigation","التنقل الرئيسي")}">${groups.map(([title,items])=>`<div class="side-group">${title?`<h2>${title}</h2>`:""}${items.map(link).join("")}</div>`).join("")}</nav>
  <div class="side-foot"><button type="button" data-action="toggle-sidebar" aria-expanded="${!mini}">${icon(mini?"panel-left-open":"panel-left-close")}<span>${T("Collapse","طي القائمة")}</span></button></div>`;
}
export function crumbs(items){
  if(!items?.length)return `<ol class="crumbs"></ol>`;
  return `<nav class="crumbs" aria-label="${T("You are here","موقعك الحالي")}"><ol class="crumbs">${items.map(([label,path],i)=>`<li>${i?icon("chevron-right"):""}${path&&i<items.length-1?`<a href="#${path}">${esc(label)}</a>`:`<span aria-current="page">${esc(label)}</span>`}</li>`).join("")}</ol></nav>`;
}
export const initials=name=>{const parts=String(name||"").trim().split(/\s+/).filter(Boolean);return parts.length?parts.slice(0,2).map(p=>[...p][0]).join(state.language==="ar"?"‌":"").toUpperCase():"";};
export function header(trail){
  const n=unread(),name=team.user?.name||state.profile.name;
  return `${iconButton("menu",T("Open menu","فتح القائمة"),{action:"open-menu",attrs:'aria-controls="side" aria-expanded="false"'}).replace("icon-btn","icon-btn menu-btn")}${crumbs(trail)}
  <button type="button" class="find" data-action="palette">${icon("search")}<span>${T("Search or jump to…","ابحث أو انتقل إلى…")}</span><kbd dir="ltr" aria-hidden="true">Ctrl K</kbd></button>
  <button type="button" class="lang-btn hide-s" data-action="language" lang="${state.language==="ar"?"en":"ar"}" aria-label="${state.language==="ar"?"EN: Switch to English":"ع: التبديل إلى العربية"}">${state.language==="ar"?"EN":"ع"}</button>
  <span class="hide-s">${iconButton(document.documentElement.dataset.theme==="dark"?"sun":"moon",document.documentElement.dataset.theme==="dark"?T("Light theme","المظهر الفاتح"):T("Dark theme","المظهر الداكن"),{action:"theme"})}</span>
  <a class="icon-btn" href="#/notifications">${icon("bell")}<span class="sr">${T("Notifications","الإشعارات")}</span>${n?`<span class="badge-n">${number(Math.min(n,99))}</span>`:""}</a>
  <div class="pop"><button type="button" class="icon-btn" data-action="account-menu" aria-haspopup="true" aria-expanded="false"><span class="avatar">${esc(initials(name))||icon("user","s")}</span><span class="sr">${T("Account menu","قائمة الحساب")}</span></button><div id="account-menu" hidden></div></div>`;
}
export const accountMenu=()=>`<div class="menu">${[["/profile","user",T("Profile","الملف الشخصي")],["/notes","notebook-pen",T("Notes","ملاحظاتي")],["/settings","sliders-horizontal",T("Settings","الإعدادات")],["/help","life-buoy",T("Help","المساعدة")],["/privacy","shield",T("Privacy","الخصوصية")]].map(([p,i,l])=>`<a href="#${p}">${icon(i)}${l}</a>`).join("")}<hr>
  <button type="button" data-action="language">${icon("languages")}${state.language==="ar"?"English":"العربية"}</button><button type="button" data-action="theme">${icon(document.documentElement.dataset.theme==="dark"?"sun":"moon")}${document.documentElement.dataset.theme==="dark"?T("Light theme","المظهر الفاتح"):T("Dark theme","المظهر الداكن")}</button>
  ${team.available?`<hr>${team.user?`<button type="button" data-action="sign-out">${icon("log-out")}${T("Sign out","تسجيل الخروج")}</button>`:`<a href="#/signin">${icon("log-in")}${T("Sign in","تسجيل الدخول")}</a>`}`:""}</div>`;
export function dock(){
  const items=[["/","house",T("Home","الرئيسية")],["/learning","book-open",T("Learning","تعلمي"),["/lesson","/test"]],["/academies","library",T("Academies","الأكاديميات"),["/tracks"]],["/practice","flask-conical",T("Practice","التطبيق")]];
  return `${items.map(i=>`<a href="#${i[0]}"${active(i)?' aria-current="page"':""}>${icon(i[1])}<span>${i[2]}</span></a>`).join("")}<button type="button" data-action="open-menu">${icon("menu")}<span>${T("Menu","القائمة")}</span></button>`;
}
export const footer=()=>`<span>© 2026 KADesigns · ${T("Internal learning platform","منصة تعلم داخلية")}</span><nav aria-label="${T("More pages","صفحات أخرى")}"><a href="#/about">${T("About","عن المنصة")}</a><a href="#/company">${T("The company","الشركة")}</a><a href="#/sources">${T("Sources","المصادر")}</a><a href="#/privacy">${T("Privacy","الخصوصية")}</a><a href="#/terms">${T("Terms of use","شروط الاستخدام")}</a></nav>`;
export function banner(){
  if(team.offline)return `<div class="banner" role="status">${icon("cloud-off")}<span>${T("The team service cannot be reached. You can keep learning; your work is sent when the connection returns.","تعذر الوصول إلى خدمة الفريق. يمكنك متابعة التعلم وسيُرسل عملك عند عودة الاتصال.")}</span><button type="button" class="link" data-action="team-retry">${T("Try again","إعادة المحاولة")}</button></div>`;
  if(team.expired)return `<div class="banner" role="status">${icon("clock-alert")}<span>${T("Your session has ended. Sign in to send your latest work.","انتهت جلستك. سجّل الدخول لإرسال آخر أعمالك.")}</span><a class="link" href="#/signin">${T("Sign in","تسجيل الدخول")}</a></div>`;
  return "";
}
export function shell(content,trail){
  return `<a class="skip" href="#main" data-action="skip">${T("Skip to content","انتقل إلى المحتوى")}</a>
  <div class="${cls("app",state.prefs.sidebar==="mini"&&"mini")}"><div class="side" id="side">${sidebar()}</div><div class="scrim" data-action="close-menu"></div>
  <div class="frame"><header class="head">${header(trail)}</header><div id="banner">${banner()}</div><main class="main" id="main" tabindex="-1">${content}</main><footer class="foot">${footer()}</footer></div>
  <nav class="dock" aria-label="${T("Quick navigation","تنقل سريع")}">${dock()}</nav></div>`;
}
