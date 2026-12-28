// The frame around every page: side navigation, header, mobile navigation and footer.
import {cls,esc} from "../core/dom.mjs";
import {T,nPoints,number,state,teamFacts,totalPoints,tr} from "../core/store.mjs";
import {levelOf} from "../core/levels.mjs";
import {soundOn} from "../core/device.mjs";
import {can,team} from "../core/team.mjs";
import {unread} from "../core/notices.mjs";
import {icon} from "./icons.mjs";
import {iconButton} from "./components.mjs";
import {logo} from "./brand.mjs";
import {myName} from "./names.mjs";
import {hueStyle} from "./hues.mjs";
import {NAV,allowed,currentNav,reach} from "./nav.mjs";

const link=(item,current)=>`<a class="nav" href="#${item[0]}" style="${hueStyle(item[6])}"${item===current?' aria-current="page"':""}${state.prefs.sidebar==="mini"?` title="${esc(item[2])}"`:""}><span class="tile">${icon(item[1])}</span><span>${item[2]}</span></a>`;
export function sidebar(){
  const groups=NAV().map(([title,items],i)=>[title,items.filter(allowed),i]).filter(([,items])=>items.length),mini=state.prefs.sidebar==="mini";
  const here=currentNav()?.[0],current=groups.flatMap(([,items])=>items).find(i=>i[0]===here),points=totalPoints(),level=levelOf(points);
  return `<a class="side-brand" href="#/" aria-label="KAD ELEVATE Academy">${logo(76)}<span>ELEVATE<br>${T("Academy","أكاديمية")}</span><button type="button" class="icon-btn small side-close" data-action="close-menu" aria-label="${T("Close menu","إغلاق القائمة")}">${icon("x")}</button></a>
  <nav class="side-nav" aria-label="${T("Main navigation","التنقل الرئيسي")}">${groups.map(([title,items,i])=>i===1?`<details class="side-more"${items.includes(current)?" open":""}><summary><span>${title}</span>${icon("chevron-down")}</summary><div class="side-group">${items.map(x=>link(x,current)).join("")}</div></details>`:`<div class="side-group">${title?`<h2>${title}</h2>`:""}${items.map(x=>link(x,current)).join("")}</div>`).join("")}</nav>
  <div class="side-foot"><a class="level-card" href="#/achievements"><b>${icon("star")}${T("Level","المستوى")} ${number(level.number)}: ${tr(level.title)}</b><span class="bar" aria-hidden="true"><i style="--v:${level.percent}%"></i></span><small>${level.next?T(`${number(level.next-points)} points to the next level`,`باقي ${nPoints(level.next-points)} للمستوى التالي`):T("The highest level","أعلى مستوى")}</small></a>
  <button type="button" data-action="toggle-sidebar" aria-expanded="${!mini}">${icon(mini?"panel-left-open":"panel-left-close")}<span>${T("Collapse","طي القائمة")}</span></button></div>`;
}
export function crumbs(items){
  if(!items?.length)return `<ol class="crumbs"></ol>`;
  return `<nav class="crumbs" aria-label="${T("You are here","موقعك الحالي")}"><ol class="crumbs">${items.map(([label,path],i)=>`<li>${i?icon("chevron-right"):""}${path&&i<items.length-1?`<a href="#${path}">${esc(label)}</a>`:`<span aria-current="page">${esc(label)}</span>`}</li>`).join("")}</ol></nav>`;
}
export const initials=name=>{const parts=String(name||"").trim().split(/\s+/).filter(Boolean);return parts.length?parts.slice(0,2).map(p=>[...p][0]).join(state.language==="ar"?"‌":"").toUpperCase():"";};
export function header(trail){
  const n=unread(),name=myName();
  return `${iconButton("menu",T("Open menu","فتح القائمة"),{action:"open-menu",attrs:'aria-controls="side" aria-expanded="false"'}).replace("icon-btn","icon-btn menu-btn")}${crumbs(trail)}
  <button type="button" class="find" data-action="palette">${icon("search")}<span>${T("What do you want to know?","ماذا تريد أن تعرف؟")}</span><kbd dir="ltr" aria-hidden="true">Ctrl K</kbd></button>
  <a class="points hide-s" href="#/achievements" aria-label="${T(`${number(totalPoints())} learning points`,`${nPoints(totalPoints())} تعلم`)}">${icon("star")}${number(totalPoints())}</a>
  <span class="hide-s">${iconButton(soundOn()?"volume-2":"volume-x",soundOn()?T("Sound is on. Switch it off","الصوت يعمل. أوقفه"):T("Sound is off. Switch it on","الصوت متوقف. شغّله"),{action:"sound",pressed:soundOn()})}</span>
  <button type="button" class="lang-btn hide-s" data-action="language" lang="${state.language==="ar"?"en":"ar"}" aria-label="${state.language==="ar"?"EN: Switch to English":"ع: التبديل إلى العربية"}">${state.language==="ar"?"EN":"ع"}</button>
  <span class="hide-s">${iconButton(document.documentElement.dataset.theme==="dark"?"sun":"moon",document.documentElement.dataset.theme==="dark"?T("Light theme","المظهر الفاتح"):T("Dark theme","المظهر الداكن"),{action:"theme"})}</span>
  <a class="icon-btn" href="#/notifications">${icon("bell")}<span class="sr">${T("Notifications","الإشعارات")}</span>${n?`<span class="badge-n">${number(Math.min(n,99))}</span>`:""}</a>
  <div class="pop"><button type="button" class="icon-btn" data-action="account-menu" aria-haspopup="true" aria-expanded="false"><span class="avatar">${esc(initials(name))||icon("user","s")}</span><span class="sr">${T("Account menu","قائمة الحساب")}</span></button><div id="account-menu" hidden></div></div>`;
}
export const accountMenu=()=>`<div class="menu">${[["/profile","user",T("Profile","الملف الشخصي")],["/notes","notebook-pen",T("Notes","ملاحظاتي")],["/settings","sliders-horizontal",T("Settings","الإعدادات")],["/help","life-buoy",T("Help","المساعدة")],["/privacy","shield",T("Privacy","الخصوصية")]].map(([p,i,l])=>`<a href="#${p}">${icon(i)}${l}</a>`).join("")}<hr>
  <button type="button" data-action="language">${icon("languages")}${state.language==="ar"?"English":"العربية"}</button><button type="button" data-action="sound">${icon(soundOn()?"volume-2":"volume-x")}${soundOn()?T("Switch sound off","أوقف الصوت"):T("Switch sound on","شغّل الصوت")}</button><button type="button" data-action="theme">${icon(document.documentElement.dataset.theme==="dark"?"sun":"moon")}${document.documentElement.dataset.theme==="dark"?T("Light theme","المظهر الفاتح"):T("Dark theme","المظهر الداكن")}</button>
  ${team.available?`<hr>${team.user?`<button type="button" data-action="sign-out">${icon("log-out")}${T("Sign out","تسجيل الخروج")}</button>`:`<a href="#/signin">${icon("log-in")}${T("Sign in","تسجيل الدخول")}</a>`}`:""}</div>`;
export function dock(){
  const items=[["/","house",T("Home","الرئيسية"),[]],["/academies","building-2",T("Courses","الكورسات"),["/tracks","/lesson","/test"]],null,["/knowledge/videos","clapperboard",T("Videos","الفيديوهات"),["/knowledge/video"]]];
  return `${items.map(i=>i?`<a href="#${i[0]}"${reach(i)?' aria-current="page"':""}>${icon(i[1])}<span>${i[2]}</span></a>`:`<a class="go" href="#/play/next"><i aria-hidden="true">${icon("play")}</i><span>${T("Continue","أكمل")}</span></a>`).join("")}<button type="button" data-action="open-menu">${icon("menu")}<span>${T("Menu","القائمة")}</span></button>`;
}
export const footer=()=>`<span>© 2026 KADesigns · ${T("Internal learning platform","منصة تعلم داخلية")}</span><nav aria-label="${T("More pages","صفحات أخرى")}"><a href="#/about">${T("About","عن المنصة")}</a><a href="#/company">${T("The company","الشركة")}</a><a href="#/sources">${T("Sources","المصادر")}</a><a href="#/privacy">${T("Privacy","الخصوصية")}</a><a href="#/terms">${T("Terms of use","شروط الاستخدام")}</a></nav>`;
export function banner(){
  if(team.offline)return `<div class="banner" role="status">${icon("cloud-off")}<span>${T("The team service cannot be reached. You can keep learning; your work is sent when the connection returns.","تعذر الوصول إلى خدمة الفريق. يمكنك متابعة التعلم وسيُرسل عملك عند عودة الاتصال.")}</span><button type="button" class="link" data-action="team-retry">${T("Try again","إعادة المحاولة")}</button></div>`;
  if(team.expired)return `<div class="banner" role="status">${icon("clock-alert")}<span>${T("Your session has ended. Sign in to send your latest work.","انتهت جلستك. سجّل الدخول لإرسال آخر أعمالك.")}</span><a class="link" href="#/signin">${T("Sign in","تسجيل الدخول")}</a></div>`;
  if(teamFacts.environment)return `<div class="banner" role="status">${icon("flask-conical")}<span>${testText()}</span></div>`;
  return "";
}
// A test installation says so on every page.
export const testText=()=>T("Test installation. Do not enter real people or projects here.","نسخة تجربة. لا تُدخل هنا أشخاصًا أو مشروعات حقيقية.");
export function shell(content,trail){
  return `<a class="skip" href="#main" data-action="skip">${T("Skip to content","انتقل إلى المحتوى")}</a>
  <div class="${cls("app",state.prefs.sidebar==="mini"&&"mini")}"><div class="side" id="side">${sidebar()}</div><div class="scrim" data-action="close-menu"></div>
  <div class="frame"><header class="head">${header(trail)}</header><div id="banner">${banner()}</div><main class="main hue" id="main" tabindex="-1" style="${hueStyle(currentNav()?.[6]||"aieng")}">${content}</main><footer class="foot">${footer()}</footer></div>
  <nav class="dock" aria-label="${T("Quick navigation","تنقل سريع")}">${dock()}</nav></div>`;
}
