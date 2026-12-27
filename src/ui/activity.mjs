// Interactive activities inside lessons. They give feedback at once and are never graded.
import {shuffled} from "../core/assess.mjs";
import {esc} from "../core/dom.mjs";
import {on,refresh} from "../core/kit.mjs";
import {T,addActivity,number,persist,state,tr} from "../core/store.mjs";
import {icon} from "./icons.mjs";
import {button,toast} from "./components.mjs";
import {moved} from "./questions.mjs";

// Choices live only while the page is open. The result is stored in the record.
const open=new Map();
const entry=id=>open.get(id)||open.set(id,{answers:{},checked:false,order:null,picked:new Set(),shown:new Set(),lesson:null}).get(id);
const letter=i=>String.fromCharCode(97+i);
export function activityMarkup(lesson){
  const a=lesson.activity,s=entry(lesson.id);s.lesson=lesson;const attrs=`data-id="${lesson.id}"`,items=a.items.map((item,i)=>({...item,i}));let body="",foot="";
  const again=button(T("Try again","حاول مرة أخرى"),{action:"activity-reset",icon:"rotate-ccw",attrs}),checkBtn=label=>button(label,{action:"activity-check",variant:"primary",attrs});
  if(a.type==="sort"){
    body=`<div class="sort-list">${shuffled(items,lesson.id).map(x=>{const pick=s.answers[x.i],ok=pick===x.bucket;return `<div class="sort-item ${s.checked?(ok?"right":"wrong"):""}"><span>${esc(tr(x.text))}</span><div class="seg" role="radiogroup" aria-label="${esc(tr(x.text))}">${a.buckets.map(b=>`<label><input type="radio" name="act-${lesson.id}-${x.i}" value="${b.id}" data-change="activity-pick" ${attrs} data-i="${x.i}"${pick===b.id?" checked":""}${s.checked?" disabled":""}><span>${esc(tr(b.text))}</span></label>`).join("")}</div>${s.checked&&!ok?`<p class="note">${icon("circle-alert","s")} ${T("Better","الأنسب")}: <b>${esc(tr(a.buckets.find(b=>b.id===x.bucket).text))}</b></p>`:""}</div>`;}).join("")}</div>`;
    foot=s.checked?again:checkBtn(T("Check","تحقق"));
  }else if(a.type==="order"){
    s.order??=shuffled(items.map(x=>letter(x.i)),`${lesson.id}:order`).join("")===items.map(x=>letter(x.i)).join("")?items.map(x=>letter(x.i)).reverse():shuffled(items.map(x=>letter(x.i)),`${lesson.id}:order`);
    body=`<ol class="sort-list">${s.order.map((key,p)=>{const x=items[key.charCodeAt(0)-97],ok=x.i===p;return `<li class="order-item ${s.checked?(ok?"right":"wrong"):""}"><span class="pos">${number(p+1)}</span><span>${esc(tr(x.text))}</span>${s.checked?(ok?icon("circle-check"):`<span class="tiny nowrap">${T("Place","الموضع")} ${number(x.i+1)}</span>`):`<span class="nowrap">${[["-1","arrow-up",T("Move up","تحريك لأعلى"),p===0],["1","arrow-down",T("Move down","تحريك لأسفل"),p===s.order.length-1]].map(([d,n,l,off])=>`<button type="button" class="icon-btn small" data-action="activity-move" ${attrs} data-value="${key}" data-dir="${d}" aria-label="${l}: ${esc(tr(x.text))}"${off?" disabled":""}>${icon(n)}</button>`).join("")}</span>`}</li>`;}).join("")}</ol>`;
    foot=s.checked?again:checkBtn(T("Check the order","تحقق من الترتيب"));
  }else if(a.type==="match"){
    const options=shuffled(items,`${lesson.id}:right`);
    body=`<div>${items.map(x=>{const pick=s.answers[x.i],ok=pick===String(x.i);return `<div class="match-row"><label for="act-${lesson.id}-${x.i}"><b>${esc(tr(x.left))}</b></label>${s.checked?`<span class="${ok?"ok":"danger"} tag" style="white-space:normal">${icon(ok?"check":"x")}${esc(tr(items[Number(pick)]?.right||{en:"—",ar:"—"}))}</span>${ok?"":`<span class="small">${T("Match","المطابق")}: ${esc(tr(x.right))}</span>`}`:`<select class="select" id="act-${lesson.id}-${x.i}" data-change="activity-match" ${attrs} data-i="${x.i}"><option value="">${T("Choose…","اختر…")}</option>${options.map(o=>`<option value="${o.i}"${pick===String(o.i)?" selected":""}>${esc(tr(o.right))}</option>`).join("")}</select>`}</div>`;}).join("")}</div>`;
    foot=s.checked?again:checkBtn(T("Check","تحقق"));
  }else if(a.type==="spot"){
    body=`<div class="sort-list">${items.map(x=>{const on=s.picked.has(x.i),bad=Boolean(x.bad);return `<button type="button" class="spot-part ${s.checked?(bad===on?(bad?"right":""):"wrong"):""}" data-action="activity-spot" ${attrs} data-i="${x.i}" aria-pressed="${on}"${s.checked?" disabled":""}>${icon(s.checked?(bad?"circle-alert":"check"):on?"square-check-big":"minus")}<span>${esc(tr(x.text))}${s.checked&&bad?`<br><b class="small">${esc(tr(x.reason))}</b>`:""}</span></button>`;}).join("")}</div>`;
    foot=s.checked?again:checkBtn(T("Check my choice","تحقق من اختياري"));
  }else if(a.type==="cards"){
    body=`<div class="sort-list">${items.map(x=>`<div class="flip-card"><b>${esc(tr(x.left))}</b>${s.shown.has(x.i)?`<p>${esc(tr(x.right))}</p>`:button(T("Think first, then compare","فكّر أولًا ثم قارن"),{action:"activity-show",small:true,icon:"eye",attrs:`${attrs} data-i="${x.i}"`})}</div>`).join("")}</div>`;
  }else{
    const text=state.activities[lesson.id]?.text||state.drafts[`act:${lesson.id}`]||"";
    body=`<blockquote class="case"><p>${esc(tr(a.text))}</p></blockquote><div class="field"><label for="act-${lesson.id}">${T("Your version","نسختك")}</label><textarea class="textarea" id="act-${lesson.id}" rows="4" maxlength="2000" data-input="activity-text" ${attrs}>${esc(text)}</textarea></div>
    ${s.checked?`<div class="stack s"><h4>${T("Compare with these points","قارن بهذه النقاط")}</h4>${items.map((x,n)=>`<label class="check"><input type="checkbox" id="act-${lesson.id}-c${n}"><span>${esc(tr(x.text))}</span></label>`).join("")}<div class="sample good"><h3>${icon("circle-check")}${T("One good version","نسخة جيدة")}</h3><p>${esc(tr(a.model))}</p></div></div>`:""}`;
    foot=s.checked?"":checkBtn(T("Compare with a model","قارن بنموذج"));
  }
  const total=items.length,right=s.checked?score(a,s):0;
  return `<div class="activity" id="activity-${lesson.id}"><p><b>${esc(tr(a.intro))}</b></p>${body}${s.checked&&!["rewrite","cards"].includes(a.type)?`<p role="status"><b>${T(`${number(right)} of ${number(total)} right.`,`${number(right)} من ${number(total)} صحيحة.`)}</b> ${right===total?T("Well done.","أحسنت."):T("Read the notes, then try again.","اقرأ الملاحظات ثم حاول مرة أخرى.")}</p>`:""}${foot?`<div class="actions">${foot}</div>`:""}</div>`;
}
function score(a,s){
  if(a.type==="sort")return a.items.filter((x,i)=>s.answers[i]===x.bucket).length;
  if(a.type==="order")return s.order.filter((k,p)=>k===letter(p)).length;
  if(a.type==="match")return a.items.filter((x,i)=>s.answers[i]===String(i)).length;
  if(a.type==="spot")return a.items.filter((x,i)=>Boolean(x.bad)===s.picked.has(i)).length;
  return 0;
}
function finish(id){
  const s=entry(id),a=s.lesson.activity;if(!state.activities[id]?.done)addActivity("activity",3);
  state.activities[id]={done:true,at:new Date().toISOString(),right:score(a,s),total:a.items.length,...(a.type==="rewrite"?{text:document.getElementById(`act-${id}`)?.value.slice(0,2000)||""}:{})};persist();
}
const back=id=>refresh({focus:`#activity-${id} button:not([disabled])`});
on({
  "change activity-pick":el=>{entry(el.dataset.id).answers[el.dataset.i]=el.value;},"change activity-match":el=>{entry(el.dataset.id).answers[el.dataset.i]=el.value;},
  "input activity-text":el=>{state.drafts[`act:${el.dataset.id}`]=el.value;persist();},
  "click activity-move":el=>{const s=entry(el.dataset.id),dir=Number(el.dataset.dir);s.order=moved(s.order,el.dataset.value,dir);return refresh({focus:`[data-action="activity-move"][data-value="${el.dataset.value}"][data-dir="${dir}"]:not([disabled]),[data-action="activity-move"][data-value="${el.dataset.value}"]:not([disabled])`});},
  "click activity-spot":el=>{const s=entry(el.dataset.id),i=Number(el.dataset.i);if(s.picked.has(i))s.picked.delete(i);else s.picked.add(i);return refresh();},
  "click activity-show":el=>{const s=entry(el.dataset.id);s.shown.add(Number(el.dataset.i));if(s.shown.size===s.lesson.activity.items.length){s.checked=true;finish(el.dataset.id);}return refresh();},
  "click activity-check":el=>{
    const id=el.dataset.id,s=entry(id),a=s.lesson.activity;
    if(["sort","match"].includes(a.type)&&a.items.some((x,i)=>!s.answers[i]))return toast(T("Answer every line first.","أجب عن كل الأسطر أولًا."));
    if(a.type==="spot"&&!s.picked.size)return toast(T("Select at least one part.","اختر جزءًا واحدًا على الأقل."));
    if(a.type==="rewrite"&&(document.getElementById(`act-${id}`)?.value.trim().length||0)<20)return toast(T("Write your own version first.","اكتب نسختك أولًا."));
    s.checked=true;finish(id);delete state.drafts[`act:${id}`];persist();return back(id);
  },
  "click activity-reset":el=>{const lesson=entry(el.dataset.id).lesson;open.delete(el.dataset.id);entry(el.dataset.id).lesson=lesson;return back(el.dataset.id);}
});
