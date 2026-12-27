import {esc} from "../core/dom.mjs";
import {storageStatus} from "../core/state.mjs";
import {T,route,state} from "../core/store.mjs";
import {team} from "../core/team.mjs";
import {icon} from "./icons.mjs";

export function getNav(){
 return [
  {title:T("LEARN","التعلّم"),items:[
   ["/","home",T("Home","الرئيسية")],
   ["/plan","target",T("My plan","خطتي")],
   ["/academy","compass",T("Tracks","المسارات")],
   ["/sectors","grid",T("Sectors","القطاعات")],
   ["/library","play",T("Video library","مكتبة الفيديو")]
  ]},
  {title:T("USE IT","التطبيق"),items:[
   ["/practice","layers",T("Practice cases","مواقف التطبيق")],
   ["/toolkit","tool",T("Tools","الأدوات")],
   ["/notes","pen",T("My notes","ملاحظاتي")],
   ["/progress","chart",T("My progress","تقدمي")],
   ["/team","users",T("Team","الفريق")]
  ]}
 ];
}
const ALSO_ACTIVE={"/academy":["/unit"],"/library":["/learn","/leadership","/saved"],"/progress":["/assessment","/achievements","/certificate","/capstone"]};
export function activeNav(path){
 if(path==="/")return route.path==="/"||route.path==="/home";
 return [path,...(ALSO_ACTIVE[path]||[])].some(p=>route.path===p||route.path.startsWith(p+"/"));
}
export function shell(content){
 if(!state.language)return `<a href="#main" class="skip-link">Skip to content · انتقل إلى المحتوى</a><main id="main" tabindex="-1" class="gate-main">${content}</main><div id="toast" class="toast" role="status" aria-live="polite"></div><div id="modal-root"></div>`;
 const name=state.profile.name.trim(),current=href=>activeNav(href)?'class="active" aria-current="page"':"";
 return `<a href="#main" class="skip-link">${T("Skip to content","انتقل إلى المحتوى")}</a>
 <div class="mobile-overlay" data-action="close-menu"></div>
 <aside class="sidebar" id="sidebar" aria-label="${T("Main navigation","القائمة الرئيسية")}">
 <a class="brand" href="#/" aria-label="KAD Elevate"><span class="brand-logo"><img src="./assets/kad-logo.png" data-kad-logo alt="Kader & Associates Designs"></span><span class="brand-caption">ELEVATE <span>ACADEMY</span></span></a>
 <div class="nav-scroll">${getNav().map(group=>`<div class="nav-group"><div class="nav-label">${group.title}</div>${group.items.map(([href,ic,label])=>`<a class="nav-link ${activeNav(href)?"active":""}" href="#${href}" ${activeNav(href)?'aria-current="page"':""}>${icon(ic)}<span>${label}</span></a>`).join("")}</div>`).join("")}</div>
 <div class="sidebar-bottom"><a href="#/help">${icon("help")}${T("Help & support","المساعدة والدعم")}</a><a href="#/settings">${icon("settings")}${T("Settings","الإعدادات")}</a><div class="open-indicator"><span></span>${team.user?`${T("TEAM ACCOUNT","حساب الفريق")} · ${esc(team.user.name)}`:T("PERSONAL MODE · THIS DEVICE","وضع شخصي · هذا الجهاز")}</div></div></aside>
 <div class="app-main"><header class="topbar"><div class="topbar-left"><button class="icon-btn mobile-menu" data-action="toggle-menu" aria-label="${T("Open navigation","فتح القائمة")}" aria-controls="sidebar" aria-expanded="false">${icon("menu")}</button><div class="breadcrumb">KAD ELEVATE <span>/</span> <strong>${T("Academy","الأكاديمية")}</strong></div></div><div class="topbar-right"><form class="top-search" id="global-search" role="search">${icon("search")}<label class="sr-only" for="search-all">${T("Search the academy","ابحث في الأكاديمية")}</label><input id="search-all" name="q" placeholder="${T("Skill, sector or tool...","مهارة أو قطاع أو أداة...")}" maxlength="100"><kbd>/</kbd></form><button class="language-btn" data-action="language" aria-label="${T("Switch to Arabic — العربية","التبديل إلى الإنجليزية — EN")}">${icon("globe")}<span>${T("العربية","EN")}</span></button><a class="profile-avatar" href="#/profile" aria-label="${T("My profile","ملفي")}">${name?esc(name[0].toUpperCase()):icon("user")}</a></div></header>
 <main id="main" tabindex="-1"><div id="storage-alert" class="notice warning ${storageStatus.available?"hidden":""}">${icon("info")}<div>${T("Local storage is unavailable. Your changes are in memory only; export a backup in Settings before leaving.","التخزين المحلي غير متاح. تغييراتك في الذاكرة فقط؛ صدّر نسخة من الإعدادات قبل المغادرة.")}</div></div>${content}</main>
 <footer class="footer"><div><strong>KAD ELEVATE</strong><span>${T("Learn with purpose. Lead with confidence.","تعلّم بهدف. وقُد بثقة.")}</span></div><nav aria-label="${T("Footer","روابط إضافية")}"><a href="#/library">${T("Library","المكتبة")}</a><a href="#/toolkit">${T("Tools","الأدوات")}</a><a href="#/notes">${T("Notes","الملاحظات")}</a><a href="#/about">${T("About","عن المنصة")}</a><a href="#/privacy">${T("Privacy","الخصوصية")}</a></nav><small>${team.user?T("Progress is saved to your team account. Notes stay on this device.","يُحفظ التقدم في حساب الفريق، وتبقى الملاحظات على هذا الجهاز."):T("Personal mode keeps your record on this device.","يحفظ الوضع الشخصي سجلك على هذا الجهاز.")}</small></footer></div>
 <div id="toast" class="toast" role="status" aria-live="polite"></div><div id="modal-root"></div>
 <nav class="bottom-nav" aria-label="${T("Primary","التنقل الرئيسي")}">${[["/","home",T("Home","الرئيسية")],["/plan","target",T("Plan","خطتي")],["/academy","compass",T("Tracks","المسارات")],["/progress","chart",T("Progress","تقدمي")],["/team","users",T("Team","الفريق")]].map(([href,ico,label])=>`<a href="#${href}" ${current(href)}>${icon(ico)}<span>${label}</span></a>`).join("")}</nav>`;
}
