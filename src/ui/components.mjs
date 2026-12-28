// Building blocks. They return HTML strings; every value from a person or from content goes through esc().
import {cls,esc} from "../core/dom.mjs";
import {T,number,percent,route,state,tr} from "../core/store.mjs";
import {SCALE} from "../core/skills.mjs";
import {SPRITE,icon} from "./icons.mjs";
import {plates} from "./iso.mjs";
import {currentNav} from "./nav.mjs";

export const LEVEL_NAMES={L1:["Foundation","تأسيسي"],L2:["Basic practice","تطبيق أساسي"],L3:["Working practice","ممارسة مستقلة"],L4:["Advanced","متقدم"],L5:["Strategic","استراتيجي"]};
export const levelName=level=>T(...(LEVEL_NAMES[level]||["",""]));
export const button=(label,{action="",variant="",icon:name="",after="",attrs="",type="button",small=false}={})=>`<button type="${type}" class="${cls("btn",variant,small&&"small")}"${action?` data-action="${action}"`:""} ${attrs}>${name?icon(name):""}<span>${label}</span>${after?icon(after):""}</button>`;
export const linkButton=(path,label,{variant="",icon:name="",after="",small=false,attrs=""}={})=>`<a class="${cls("btn",variant,small&&"small")}" href="#${path}" ${attrs}>${name?icon(name):""}<span>${label}</span>${after?icon(after):""}</a>`;
export const textLink=(path,label,name="arrow-right")=>`<a class="link" href="#${path}"><span>${label}</span>${name?icon(name):""}</a>`;
export const external=(url,label)=>`<a class="link" href="${esc(url)}" target="_blank" rel="noopener noreferrer"><span>${label}</span>${icon("external-link")}<span class="sr">${T("(opens in a new tab)","(يفتح في تبويب جديد)")}</span></a>`;
export const iconButton=(name,label,{action="",attrs="",pressed=null,small=false,mark=false}={})=>`<button type="button" class="${cls("icon-btn tip",small&&"small")}"${action?` data-action="${action}"`:""} aria-label="${esc(label)}"${pressed===null?"":` aria-pressed="${pressed}"`} ${attrs}>${icon(name,mark?"mark":"")}<span class="tip-text" aria-hidden="true">${esc(label)}</span></button>`;
export const tag=(label,tone="",name="")=>`<span class="${cls("tag",tone)}">${name?icon(name):""}${label}</span>`;
export const meta=(...items)=>`<div class="meta">${items.filter(Boolean).map(([name,label])=>`<span>${name?icon(name):""}${label}</span>`).join("")}</div>`;
export const bar=(value,label,{ink=false}={})=>`<div class="bar${ink?" ink":""}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(value)}" aria-label="${esc(label)}"><i style="--v:${Math.max(0,Math.min(100,value))}%"></i></div>`;
export const progressLine=(value,label,text=percent(value))=>`<div class="progress-line">${bar(value,label)}<span>${text}</span></div>`;
export function levelBar(level,target=0,label=""){
  const name=level?tr(SCALE[level-1].title):T("Not rated","غير مقيّم"),goal=target?`. ${T("Target","المستهدف")}: ${number(target)}`:"";
  return `<span class="level" role="img" aria-label="${esc(`${label?`${label}: `:""}${name}${goal}`)}">${[1,2,3,4,5].map(i=>`<i class="${cls(i<=level&&"on",i===target&&"goal")}"></i>`).join("")}</span>`;
}
export const alert=(tone,title,text="",{actions="",name=""}={})=>`<div class="${cls("alert",tone)}"${tone==="danger"?' role="alert"':""}>${icon(name||{ok:"circle-check",warn:"triangle-alert",danger:"circle-alert"}[tone]||"info")}<div>${title?`<p class="alert-title">${title}</p>`:""}${text?`<p>${text}</p>`:""}${actions?`<div class="actions">${actions}</div>`:""}</div></div>`;
export const empty=(name,title,text,actions="")=>`<div class="empty">${icon(name)}<p class="empty-title">${title}</p><p>${text}</p>${actions?`<div class="actions">${actions}</div>`:""}</div>`;
export const skeleton=(boxes=2)=>`<div class="skeleton" role="status"><i></i><i></i>${'<i class="box"></i>'.repeat(boxes)}<span class="sr">${T("Loading","جارٍ التحميل")}</span></div>`;
// A link to the answer in Help that belongs to a page.
export const helpLink=(id,label=T("How does this work?","كيف يعمل هذا؟"))=>`<a class="help-link" href="#/help?q=${id}">${icon("circle-help","s")}<span>${label}</span></a>`;
// The main page of a section shows its symbol as a small drawing in the colour of the section.
const headArt=()=>{const item=currentNav();return item&&item[0]!=="/"&&route.path===item[0]?`<div class="page-art" aria-hidden="true">${plates(item[6],item[1],SPRITE)}</div>`:"";};
export const pageHead=(title,text="",{actions="",above="",help=""}={})=>`<header class="${cls("page-head",actions&&"row-head",headArt()&&"has-art")}"><div${actions?"":' class="stack s"'}>${above}<h1 tabindex="-1">${title}</h1>${text?`<p>${text}</p>`:""}${help?helpLink(help):""}</div>${actions?`<div class="actions">${actions}</div>`:""}${headArt()}</header>`;
export const section=(title,body,{text="",actions="",id="",level=2}={})=>`<section class="section"${id?` id="${id}"`:""}><header><h${level}>${title}</h${level}>${actions}${text?`<p>${text}</p>`:""}</header>${body}</section>`;
export const tabs=(items,current,label)=>`<nav class="tabs" aria-label="${esc(label)}">${items.map(([path,text,n])=>`<a href="#${path}"${path===current?' aria-current="page"':""}>${text}${n===undefined?"":` <span class="n">${number(n)}</span>`}</a>`).join("")}</nav>`;
export const chips=(items,current,name)=>`<div class="chips" role="group">${items.map(([value,text])=>`<button type="button" class="chip" data-action="${name}" data-value="${esc(value)}" aria-pressed="${value===current}">${text}</button>`).join("")}</div>`;
export function row({path="",title,text="",end="",mark="",done=false,lead="",above="",attrs="",hue=""}){
  const body=`${mark||lead?`${lead||`<span class="row-mark${done?" done":""}">${done?icon("check","s"):mark}</span>`}`:""}<div class="row-main">${path?`<a class="row-title cover" href="#${path}" ${attrs}>${title}</a>`:`<span class="row-title">${title}</span>`}${text?`<div class="row-text">${text}</div>`:""}${above?`<div class="above">${above}</div>`:""}</div>${end?`<div class="end">${end}</div>`:"<span></span>"}`;
  return `<div class="row${mark||lead?" lead":""}${hue?" hue":""}"${hue?` style="${hue}"`:""}>${body}</div>`;
}
export const rows=list=>`<div class="rows">${list.join("")}</div>`;
export const field=({id,label,hint="",error="",control,optional=false})=>`<div class="field"><label for="${id}">${label}${optional?` <span class="muted">(${T("optional","اختياري")})</span>`:""}</label>${hint?`<p class="hint" id="${id}-hint">${hint}</p>`:""}${control}<p class="field-error" id="${id}-error" role="alert">${error}</p></div>`;
export const input=({id,value="",type="text",attrs="",hint=false})=>`<input class="input" id="${id}" name="${id}" type="${type}" value="${esc(value)}" aria-describedby="${hint?`${id}-hint `:""}${id}-error" ${attrs}>`;
export const textarea=({id,value="",rows:n=4,max=4000,attrs="",hint=false})=>`<textarea class="textarea" id="${id}" name="${id}" rows="${n}" maxlength="${max}" aria-describedby="${hint?`${id}-hint `:""}${id}-error" ${attrs}>${esc(value)}</textarea>`;
export const select=({id,value="",options,attrs=""})=>`<select class="select" id="${id}" name="${id}" ${attrs}>${options.map(([v,label])=>`<option value="${esc(v)}"${String(v)===String(value)?" selected":""}>${label}</option>`).join("")}</select>`;
export const searchBox=({id,value="",label,attrs=""})=>`<label class="search"><span class="sr">${label}</span>${icon("search")}<input class="input" id="${id}" type="search" value="${esc(value)}" placeholder="${esc(label)}" autocomplete="off" ${attrs}></label>`;
export const check=({id,label,checked=false,attrs="",value="on"})=>`<label class="check"><input type="checkbox" id="${id}" name="${id}" value="${esc(value)}"${checked?" checked":""} ${attrs}><span>${label}</span></label>`;
export const toggle=({id,label,hint="",checked=false,attrs=""})=>`<label class="switch"><span><b>${label}</b>${hint?`<br><span class="hint">${hint}</span>`:""}</span><input type="checkbox" role="switch" id="${id}"${checked?" checked":""} ${attrs}></label>`;
export const segments=({name,value,options,attrs="",label})=>`<div class="seg" role="radiogroup" aria-label="${esc(label)}">${options.map(([v,text])=>`<label><input type="radio" name="${name}" value="${esc(v)}"${String(v)===String(value)?" checked":""} ${attrs}><span>${text}</span></label>`).join("")}</div>`;
export const ticks=(items,name="check",extra="")=>`<ul class="ticks ${extra}">${items.map(x=>`<li>${icon(name)}<span>${esc(tr(x))}</span></li>`).join("")}</ul>`;
// A table with real headers. columns: [label, cell(row), {num, sort}]
export function table({columns,items,caption,emptyText=T("Nothing to show.","لا يوجد ما يُعرض."),sort=null}){
  if(!items.length)return `<p class="muted">${emptyText}</p>`;
  return `<div class="table-wrap" tabindex="0" role="region" aria-label="${esc(caption)}"><table class="table"><caption class="sr">${caption}</caption><thead><tr>${columns.map(([label,,o={}])=>`<th scope="col" class="${o.num?"num":""}"${sort&&o.sort?` aria-sort="${sort.key===o.sort?(sort.dir>0?"ascending":"descending"):"none"}"`:""}>${sort&&o.sort?`<button type="button" data-action="${sort.action}" data-value="${o.sort}">${label}${icon(sort.key===o.sort?(sort.dir>0?"arrow-up":"arrow-down"):"chevron-down","s")}</button>`:label||`<span class="sr">${T("Actions","إجراءات")}</span>`}</th>`).join("")}</tr></thead><tbody>${items.map(item=>`<tr>${columns.map(([,cell,o={}],i)=>i===0&&!o.num?`<th scope="row" style="background:none;color:inherit;font-size:inherit;white-space:normal">${cell(item)}</th>`:`<td class="${o.num?"num":""}">${cell(item)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}
export function pager({page,pages,action}){
  if(pages<=1)return "";
  return `<div class="pager"><span>${T(`Page ${number(page)} of ${number(pages)}`,`صفحة ${number(page)} من ${number(pages)}`)}</span><span class="actions">${button(T("Previous","السابق"),{action,small:true,icon:"chevron-left",attrs:`data-value="${page-1}"${page<=1?" disabled":""}`})}${button(T("Next","التالي"),{action,small:true,after:"chevron-right",attrs:`data-value="${page+1}"${page>=pages?" disabled":""}`})}</span></div>`;
}

// ---- Messages and dialogs ----
let toastTimer=null;
export function toast(message,{action="",label="",onAction=null}={}){
  let host=document.querySelector(".toasts");if(!host){host=document.createElement("div");host.className="toasts";host.setAttribute("role","status");host.setAttribute("aria-live","polite");document.body.appendChild(host);}
  host.innerHTML=`<div class="toast"><span>${esc(message)}</span>${label?`<button type="button">${esc(label)}</button>`:""}</div>`;
  if(onAction)host.querySelector("button")?.addEventListener("click",()=>{host.innerHTML="";onAction();});
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>{host.innerHTML="";},label?8000:4200);
}
// Opens a native modal dialog: the browser keeps focus inside and closes it with Escape.
export function openDialog({title,body,foot="",wide=false,panel=false,onClose=null,label=""}){
  closeDialog();const el=document.createElement("dialog");el.id="dialog";el.className=panel?"panel":cls("dialog",wide&&"wide");el.setAttribute("aria-labelledby","dialog-title");
  el.innerHTML=`<div class="dialog-head"><h2 id="dialog-title">${title}</h2><button type="button" class="icon-btn" data-action="close-dialog" aria-label="${T("Close","إغلاق")}">${icon("x")}</button></div><div class="dialog-body"${label?` aria-label="${esc(label)}"`:""}>${body}</div>${foot?`<div class="dialog-foot">${foot}</div>`:""}`;
  document.body.appendChild(el);
  el.addEventListener("click",event=>{if(event.target===el)el.close();});
  el.addEventListener("close",()=>{el.remove();onClose?.();document.dispatchEvent(new CustomEvent("kad:dialog-closed"));});
  el.showModal();(el.querySelector("[autofocus]")||el.querySelector(".dialog-body input,.dialog-body textarea,.dialog-body select")||el.querySelector(".dialog-foot .btn"))?.focus();
  return el;
}
export const closeDialog=()=>document.getElementById("dialog")?.close();
export const dialogOpen=()=>Boolean(document.querySelector("dialog[open]"));
export function confirmDialog({title,text,confirm,danger=false,cancel=T("Cancel","إلغاء")}){
  return new Promise(resolve=>{
    let answer=false;
    const el=openDialog({title,body:`<p>${text}</p>`,foot:`<button type="button" class="btn" value="no">${cancel}</button><button type="button" class="btn ${danger?"danger":"primary"}" value="yes">${confirm}</button>`,onClose:()=>resolve(answer)});
    el.querySelector('[value="no"]').addEventListener("click",()=>el.close());el.querySelector('[value="yes"]').addEventListener("click",()=>{answer=true;el.close();});
  });
}
export function fieldError(id,message){
  const control=document.getElementById(id),slot=document.getElementById(`${id}-error`);
  if(slot)slot.textContent=message||"";if(control){if(message)control.setAttribute("aria-invalid","true");else control.removeAttribute("aria-invalid");}
  return !message;
}
export async function copyText(text,message=T("Copied","تم النسخ")){
  try{await navigator.clipboard.writeText(text);toast(message);return true;}
  catch{
    const area=document.createElement("textarea");area.value=text;area.style.position="fixed";area.style.opacity="0";document.body.appendChild(area);area.select();
    const ok=document.execCommand("copy");area.remove();toast(ok?message:T("Copying is blocked. Select the text and copy it.","النسخ غير مسموح. حدد النص وانسخه."));return ok;
  }
}

// ---- Appearance ----
const dark=globalThis.matchMedia?.("(prefers-color-scheme: dark)");
export function applyAppearance(){
  const root=document.documentElement,language=state.language||"ar";
  root.lang=language;root.dir=language==="ar"?"rtl":"ltr";
  root.dataset.theme=state.theme==="dark"||(state.theme!=="light"&&dark?.matches)?"dark":"light";root.dataset.size=state.prefs.textSize;
  root.classList.toggle("reduced-motion",state.reducedMotion);root.classList.toggle("high-contrast",state.highContrast);
}
dark?.addEventListener?.("change",applyAppearance);
