// One question a day about a word that people use on projects. It takes ten seconds and is never graded.
import {shuffled} from "../core/assess.mjs";
import {esc,today} from "../core/dom.mjs";
import {lessonCard,loadFile} from "../core/content.mjs";
import {on,refresh} from "../core/kit.mjs";
import {T,addActivity,persist,state,tr} from "../core/store.mjs";
import {textLink} from "./components.mjs";
import {icon} from "./icons.mjs";
import {play} from "./sound.mjs";
let words=null,picked="";
const key=()=>`daily:${today()}`,day=()=>Math.floor(Date.parse(`${today()}T00:00:00Z`)/864e5);
// The words come in a fixed mixed order, so that none returns before all others had their day.
export function dailyWord(list,number){
  const order=shuffled(list.map(w=>w.id),"daily:order"),word=list.find(w=>w.id===order[number%order.length]);
  const same=list.filter(w=>w.id!==word.id&&w.group===word.group),rest=list.filter(w=>w.id!==word.id&&w.group!==word.group),others=shuffled(same.length>=2?same:[...same,...rest],`daily:${number}`).slice(0,2);
  return {word,options:shuffled([word,...others],`daily:${number}:place`)};
}
export async function fillDaily(){
  if(words)return;try{words=(await loadFile("knowledge.json")).glossary;}catch{return;}
  const card=document.getElementById("daily");if(card)card.outerHTML=dailyCard();
}
export function dailyCard(){
  if(!words?.length)return `<section class="card daily" id="daily"><h2>${T("Word of the day","كلمة اليوم")}</h2><div class="skeleton" aria-hidden="true"><i></i><i></i></div></section>`;
  const {word,options}=dailyWord(words,day()),result=state.activities[key()],done=Boolean(result?.done),lesson=(word.lessons||[]).map(lessonCard).find(Boolean);
  return `<section class="card daily hue${done?" is-done":""}" id="daily" style="--a:#be1e2d;--a2:#f0384a;--a3:#ff9aa5;--ad:#6d0f1d"><div class="daily-head"><h2>${T("Word of the day","كلمة اليوم")}</h2>${done?`<span class="tag ${result.right?"ok":"warn"}">${icon(result.right?"check":"repeat")}${result.right?T("Right","إجابة صحيحة"):T("Good to know","معلومة جديدة")}</span>`:`<span class="tag a">${icon("zap")}${T("Ten seconds","10 ثوانٍ")}</span>`}</div>
  <p class="daily-word">${esc(tr(word.title))}</p>${done?`<p class="daily-mean">${esc(tr(word.meaning))}</p><p class="small soft">${lesson?textLink(`/lesson/${lesson.id}`,`${T("Learn more","اعرف أكثر")}: ${esc(tr(lesson.title))}`):T("A new word waits tomorrow.","كلمة جديدة في انتظارك غدًا.")}</p>`
  :`<p class="small soft">${T("What does it mean?","ما معناها؟")}</p><div class="daily-options">${options.map(o=>`<button type="button" class="${picked===o.id?"wrong":""}" data-action="daily" data-value="${o.id}">${esc(tr(o.meaning))}</button>`).join("")}</div>`}</section>`;
}
on({"click daily":el=>{
  const {word}=dailyWord(words,day()),right=el.dataset.value===word.id;if(state.activities[key()]?.done)return;
  play(right?"right":"wrong");picked=right?"":el.dataset.value;addActivity("activity",1);
  state.activities[key()]={done:true,at:new Date().toISOString(),right:right?1:0,total:1};persist();return refresh({focus:"#daily a,#daily"});
}});
