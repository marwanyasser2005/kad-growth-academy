// The answer before the results: a term with its meaning, a help text, or the essence of the best lesson.
import {esc} from "../core/dom.mjs";
import {loadLesson} from "../core/content.mjs";
import {essence,normalize,stem} from "../core/search.mjs";
import {T,tr} from "../core/store.mjs";
import {hueStyle} from "./hues.mjs";
import {icon} from "./icons.mjs";
const words=text=>normalize(text).split(" ").filter(Boolean).map(stem);
// Every word of the question stands in the title. "RFI" fits the term "RFI, request for information".
const fits=(doc,asked)=>{const title=new Set(words(`${doc.title.en} ${doc.title.ar}`));return asked.length>0&&asked.every(w=>title.has(w));};
export async function quickAnswer(text,found){
  const asked=words(essence(text));if(!asked.length||text.trim().length<2)return null;
  const top=found.slice(0,8),term=top.find(d=>d.type==="term"&&fits(d,asked));if(term)return {kind:T("Meaning","المعنى"),icon:"type",title:tr(term.title),lines:[tr(term.note)],path:term.path,more:T("Open the glossary","افتح المصطلحات"),hue:"practice"};
  const help=top.slice(0,3).find(d=>d.type==="faq"&&(fits(d,asked)||top[0]===d));if(help)return {kind:T("Help","مساعدة"),icon:"life-buoy",title:tr(help.title),lines:[tr(help.note)],path:help.path,more:T("Open Help","افتح المساعدة"),hue:"digital"};
  const card=top.slice(0,5).find(d=>d.type==="lesson");if(!card)return null;
  let lesson=null;try{lesson=await loadLesson(card.id);}catch{}if(!lesson)return null;
  return {kind:T("In short","باختصار"),icon:"zap",title:tr(lesson.title),lines:lesson.take.map(tr),path:`/lesson/${lesson.id}`,play:`/play/${lesson.id}`,more:T("Open the lesson","افتح الدرس"),hue:lesson.academy};
}
export const answerCard=a=>`<section class="answer hue" style="${hueStyle(a.hue)}" aria-label="${T("Quick answer","إجابة سريعة")}"><span class="lcard-kicker">${icon(a.icon,"s")}${a.kind}</span><h3>${esc(a.title)}</h3>${a.lines.length>1?`<ul>${a.lines.map(l=>`<li>${esc(l)}</li>`).join("")}</ul>`:`<p>${esc(a.lines[0]||"")}</p>`}<div class="actions">${a.play?`<a class="btn primary small" href="#${a.play}" data-path="${a.play}">${icon("play")}<span>${T("Play the lesson","شغّل الدرس")}</span></a>`:""}<a class="btn small" href="#${a.path}" data-path="${a.path}"><span>${a.more}</span>${icon("arrow-right")}</a></div></section>`;
