// Search and command window: Ctrl+K, Cmd+K or the search button.
import {debounce,esc} from "../core/dom.mjs";
import {navigate} from "../core/kit.mjs";
import {T,state,tr} from "../core/store.mjs";
import {handlers} from "../core/kit.mjs";
import {icon} from "./icons.mjs";
import {answerCard,quickAnswer} from "./answer.mjs";
import {findAll,noteText,typeInfo} from "./finder.mjs";
import {NAV,allowed} from "./nav.mjs";
import {itemOf,recentItems} from "./learning.mjs";

const COMMANDS=()=>[["language","languages",state.language==="ar"?"Switch to English":"التبديل إلى العربية"],["theme","sun",T("Change light or dark theme","تغيير المظهر الفاتح أو الداكن")]];
export function openPalette(){
  if(document.querySelector(".palette[open]"))return;
  const el=document.createElement("dialog");el.className="dialog palette";el.setAttribute("aria-label",T("Search","بحث"));
  el.innerHTML=`<label class="search">${icon("search")}<span class="sr">${T("Search lessons, prompts, templates and pages","ابحث في الدروس والأوامر والنماذج والصفحات")}</span><input class="input" id="palette-input" type="search" autocomplete="off" role="combobox" aria-expanded="true" aria-controls="palette-list" aria-autocomplete="list" placeholder="${T("Ask or search: what is an RFI?","اسأل أو ابحث: ما هو RFI؟")}"></label><div class="palette-answer" id="palette-answer" aria-live="polite"></div><div class="palette-list" id="palette-list" role="listbox" aria-label="${T("Results","النتائج")}"></div><div class="palette-foot"><span><kbd>↑</kbd> <kbd>↓</kbd> ${T("move","تنقل")}</span><span><kbd>Enter</kbd> ${T("open","فتح")}</span><span><kbd>Esc</kbd> ${T("close","إغلاق")}</span></div>`;
  document.body.appendChild(el);const input=el.querySelector("input"),list=el.querySelector(".palette-list"),answer=el.querySelector(".palette-answer");let items=[],at=0,run=0;
  const close=()=>{el.close();};
  el.addEventListener("close",()=>el.remove());el.addEventListener("click",event=>{if(event.target===el)close();});
  const draw=groups=>{
    items=groups.flatMap(([,rows])=>rows);at=0;let n=-1;
    list.innerHTML=items.length?groups.filter(([,rows])=>rows.length).map(([title,rows])=>`<h3>${title}</h3>${rows.map(r=>{n++;return `<a class="palette-item" id="pi-${n}" role="option" href="#${esc(r.path||"")}" data-n="${n}" aria-selected="${n===0}">${icon(r.icon)}<span><b>${esc(r.title)}</b>${r.note?`<small>${esc(r.note)}</small>`:""}</span>${icon("arrow-right","s")}</a>`;}).join("")}`).join(""):`<p style="padding:var(--s5)" class="soft">${T("Nothing found. Try another word, in Arabic or English.","لا توجد نتائج. جرّب كلمة أخرى بالعربية أو الإنجليزية.")}</p>`;
    input.setAttribute("aria-activedescendant",items.length?"pi-0":"");
  };
  const start=()=>draw([[T("Recently opened","فتحته مؤخرًا"),recentItems(4).map(r=>{const x=itemOf(r);return {path:x.path,icon:x.icon,title:x.title,note:x.label};})],[T("Go to","انتقل إلى"),NAV().flatMap(([,x])=>x).filter(allowed).slice(0,14).map(([path,name,label])=>({path,icon:name,title:label}))],[T("Commands","أوامر سريعة"),COMMANDS().map(([c,i,t])=>({command:c,icon:i,title:t}))]]);
  const select=i=>{at=(i+items.length)%items.length;for(const x of list.querySelectorAll(".palette-item")){const on=Number(x.dataset.n)===at;x.setAttribute("aria-selected",String(on));if(on)x.scrollIntoView({block:"nearest"});}input.setAttribute("aria-activedescendant",`pi-${at}`);};
  const go=i=>{const item=items[i];if(!item)return;close();if(item.command)handlers.click[item.command]?.(input);else navigate(item.path);};
  const look=debounce(async()=>{
    const text=input.value.trim(),mine=++run;if(!text){answer.innerHTML="";start();return;}
    let found;try{found=await findAll(text,{limit:24});}catch{found=[];}
    if(mine!==run)return;
    // Results stay in order of relevance: a group appears where its best result stands.
    const groups=new Map();for(const d of found){const info=typeInfo(d.type);if(!groups.has(info.label))groups.set(info.label,[]);if(groups.get(info.label).length<6)groups.get(info.label).push({path:d.path,icon:info.icon,title:tr(d.title),note:noteText(d)});}
    const all=[...groups];if(found.length>=20)all.push([T("More","المزيد"),[{path:`/search?q=${encodeURIComponent(text)}`,icon:"search",title:T(`All results for “${text}”`,`كل النتائج عن «${text}»`)}]]);
    draw(all);
    const best=await quickAnswer(text,found);if(mine===run)answer.innerHTML=best?answerCard(best):"";
  },90);
  input.addEventListener("input",look);
  el.addEventListener("keydown",event=>{if(event.key==="ArrowDown"){event.preventDefault();select(at+1);}else if(event.key==="ArrowUp"){event.preventDefault();select(at-1);}else if(event.key==="Enter"){event.preventDefault();go(at);}});
  list.addEventListener("click",event=>{const a=event.target.closest(".palette-item");if(a){event.preventDefault();go(Number(a.dataset.n));}});
  answer.addEventListener("click",event=>{const a=event.target.closest("[data-path]");if(a){event.preventDefault();close();navigate(a.dataset.path);}});
  start();el.showModal();input.focus();
}
