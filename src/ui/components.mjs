import {esc} from "../core/dom.mjs";
import {lessonComplete,unitComplete} from "../core/engine.mjs";
import {T,difficultyLabel,getModule,getTrack,langLabel,number,plural,progressFor,state,tr,unitProgressFor} from "../core/store.mjs";
import {icon} from "./icons.mjs";

export const systemDarkQuery=globalThis.matchMedia?.("(prefers-color-scheme: dark)");
export function applyTheme(theme){
  const root=document.documentElement;
  const dark=theme==="dark"||(theme!=="light"&&Boolean(systemDarkQuery?.matches));
  root.classList.toggle("theme-dark",dark);
  root.classList.toggle("theme-light",!dark);
}
export function toast(message,type="success"){
  const el=document.getElementById("toast");el.textContent=message;el.className=`toast visible ${type}`;
  clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.className="toast",3600);
}
export function routeLink(path,label,cls="btn",ico="arrow") {
  return `<a class="${cls}" href="#${esc(path)}">${esc(label)}${ico?icon(ico,"directional"):""}</a>`;
}
export function extLink(url,label,cls="text-link"){
  return `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}${icon("external")}</a>`;
}
export function pill(label,cls=""){return `<span class="pill ${cls}">${esc(label)}</span>`;}
export function notice(text,type="info"){return `<div class="notice ${type}">${icon(type==="warning"?"shield":"info")}<div>${text}</div></div>`;}
export function pageHead(kicker,title,desc,action=""){
  return `<div class="page-heading"><div><div class="eyebrow">${esc(kicker)}</div><h1>${esc(title)}</h1>${desc?`<p>${esc(desc)}</p>`:""}</div>${action?`<div class="heading-actions">${action}</div>`:""}</div>`;
}
export function sectionHead(title,action=""){return `<div class="section-heading"><h2>${esc(title)}</h2>${action}</div>`;}
export function emptyState(ico,title,desc,action=""){
  return `<div class="empty-state">${icon(ico)}<h3>${esc(title)}</h3><p>${esc(desc)}</p>${action}</div>`;
}
export function statusPill(l){
  const p=progressFor(l.id);
  return lessonComplete(p)?pill(T("Completed","مكتمل"),"complete"):p.attempts?.length||(p.reflection||"").trim()?pill(T("In progress","قيد التعلّم"),"accent"):pill(T("Ready to start","جاهز للبدء"),"muted");
}
export function progressBar(percent,label=""){
  return `<div class="progress-track" role="progressbar" aria-label="${esc(label||T("Progress","التقدم"))}" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100"><span style="width:${Math.min(100,Math.max(0,percent))}%"></span></div>`;
}
export function artSvg(){
  return `<svg class="hero-art" viewBox="0 0 540 360" fill="none" aria-hidden="true">
  <defs><linearGradient id="stepShade" x1="0" x2="1"><stop stop-color="#e9e9e7"/><stop offset="1" stop-color="#a3a3a2"/></linearGradient><linearGradient id="redShade" x1="0" x2="1"><stop stop-color="#d41f40"/><stop offset="1" stop-color="#971126"/></linearGradient></defs>
  <g stroke="#393939" stroke-width=".6"><path d="M10 270 245 135 535 299M10 306 245 171 535 335M10 342 245 207 480 343M65 238 358 406M128 200 422 368M192 163 485 331"/><path d="M245 32v103M245 32l246 141v126M245 32 45 148v143" stroke-dasharray="3 5"/></g>
  <g><path d="m93 247 57-32 71 40-57 33z" fill="#e8e8e6"/><path d="M93 247v35l71 41v-35z" fill="#acacab"/><path d="m164 288 57-33v35l-57 33z" fill="#737371"/>
  <path d="m154 183 57-33 71 41-57 33z" fill="#eeeeeb"/><path d="M154 183v67l71 41v-67z" fill="url(#stepShade)"/><path d="m225 224 57-33v67l-57 33z" fill="#8e8e8b"/>
  <path d="m215 118 57-33 71 41-57 33z" fill="#f7f7f4"/><path d="M215 118v101l71 41V159z" fill="url(#stepShade)"/><path d="m286 159 57-33v101l-57 33z" fill="#9c9c99"/>
  <path d="m276 54 57-33 71 41-57 33z" fill="#ef3151"/><path d="M276 54v134l71 41V95z" fill="url(#redShade)"/><path d="m347 95 57-33v134l-57 33z" fill="#7b1026"/></g>
  <path d="m76 215 55-33v-61l61-35V53l62-36" stroke="#b8b8b4" stroke-width="1.2" stroke-dasharray="5 6"/>
  <circle cx="254" cy="17" r="4" fill="#d71d41"/><path d="m430 117 29 17v74l-29-16z" stroke="#777"/><circle cx="464" cy="258" r="3" fill="#bf1837"/></svg>`;
}
export function lessonTile(l,compact=false){
  const m=getModule(l.moduleId), saved=state.saved.includes(l.id);
  if(compact)return `<a class="lesson-row" href="#/learn/${l.id}"><span class="row-icon">${icon(lessonComplete(progressFor(l.id))?"checkCircle":"play")}</span><div><h3>${esc(tr(l.title))}</h3><span class="muted small">${esc(l.source)} · ${langLabel(l.language)} · ${number(l.questionCount)} ${T("questions","أسئلة")}</span></div>${icon("chevron","directional")}</a>`;
  return `<article class="lesson-card"><a class="lesson-visual visual-${m.number%4}" href="#/learn/${l.id}" tabindex="-1" aria-hidden="true"><div class="visual-grid"></div><span class="visual-number">${String(m.number).padStart(2,"0")}</span><span class="visual-icon">${icon(m.icon)}</span><span class="visual-play">${icon("play")}</span><span class="visual-lang">${l.language==="ar"?"AR":"EN"}</span></a><div class="lesson-card-body"><div class="card-kicker">${esc(tr(m.title))}<button class="icon-btn bookmark-btn ${saved?"is-saved":""}" data-action="save-lesson" data-id="${l.id}" aria-label="${T("Save lesson","حفظ الدرس")}" aria-pressed="${saved}">${icon("bookmark")}</button></div><h3><a href="#/learn/${l.id}">${esc(tr(l.title))}</a></h3><div class="lesson-meta"><span>${langLabel(l.language)}</span><span>${number(l.questionCount)} ${T("questions","أسئلة")}</span><span>${difficultyLabel(l.difficulty)}</span></div><div class="lesson-card-footer">${statusPill(l)}<a href="#/learn/${l.id}" aria-label="${esc(T("Open lesson: ","فتح الدرس: ")+tr(l.title))}">${icon("arrow","directional")}</a></div></div></article>`;
}
export function unitCard(unit){
 const track=getTrack(unit.trackId),progress=unitProgressFor(unit.id),complete=unitComplete(progress);
 return `<a class="elevate-unit-card ${complete?"is-complete":""}" href="#/unit/${unit.id}"><div class="unit-card-top"><span>${track.code} · ${String(unit.number).padStart(2,"0")}</span>${pill(unit.level,complete?"complete":"muted")}</div><h3>${esc(tr(unit.title))}</h3><p>${esc(tr(unit.principle))}</p><div class="unit-card-foot"><span>${icon(complete?"checkCircle":"clock")}${complete?T("Completed","مكتملة"):`${number(unit.estimatedMinutes)} ${T("min","دقيقة")}`}</span>${icon("arrow","directional")}</div></a>`;
}
export function trackCard(track){
 const completed=track.units.filter(unit=>unitComplete(unitProgressFor(unit.id))).length;
 return `<a class="elevate-track-card track-${track.id}" href="#/academy/${track.id}"><div class="track-card-index">0${track.order}</div><div class="track-card-icon">${icon(track.icon)}</div><div class="track-card-code">KAD ${track.code}</div><h3>${esc(tr(track.title))}</h3><p>${esc(tr(track.description))}</p><div class="track-card-progress">${progressBar(Math.round(completed/track.units.length*100),tr(track.title))}<span>${number(completed)} / ${number(track.units.length)} ${plural(track.units.length,["unit","units"],["وحدة","وحدتان","وحدات","وحدة"])}</span></div><div class="track-card-link">${T("Explore track","استكشف المسار")}${icon("arrow","directional")}</div></a>`;
}
export let restoreFocusElement=null;
export let modalResolve=null;
export function openModal(title,content){
 restoreFocusElement=document.activeElement;
 const root=document.getElementById("modal-root");
 root.innerHTML=`<div class="modal-backdrop" data-action="close-modal-backdrop"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-header"><h2 id="modal-title">${esc(title)}</h2><button class="icon-btn" data-action="close-modal" aria-label="${T("Close dialog","إغلاق النافذة")}">${icon("close")}</button></div>${content}</section></div>`;
 document.body.classList.add("modal-open");
 setTimeout(()=>root.querySelector("input:not([disabled]),textarea,button")?.focus(),0);
}
// Answers a waiting confirmation when its dialog disappears for any other reason.
export function settleModal(answer){const resolve=modalResolve;modalResolve=null;resolve?.(answer);}
export function closeModal(){
 document.getElementById("modal-root").innerHTML="";
 document.body.classList.remove("modal-open");
 settleModal(false);
 restoreFocusElement?.focus?.();
 document.dispatchEvent(new Event("kad:modal-closed"));
}
export function confirmDialog(title,message,buttonLabel,cancelLabel=""){
 return new Promise(resolve=>{
  settleModal(false);openModal(title,`<p>${esc(message)}</p><div class="form-actions"><button class="btn btn-outline" data-action="close-modal">${esc(cancelLabel||T("Cancel","إلغاء"))}</button><button class="btn btn-red" id="confirm-dialog">${esc(buttonLabel)}</button></div>`);
  modalResolve=resolve;
  document.getElementById("confirm-dialog").addEventListener("click",()=>{modalResolve=null;closeModal();resolve(true);},{once:true});
 });
}
