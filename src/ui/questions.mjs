// Draws and reads the four question types: one answer, several answers, order, match.
import {shuffled} from "../core/assess.mjs";
import {esc} from "../core/dom.mjs";
import {on,refresh} from "../core/kit.mjs";
import {T,number,persist,tr} from "../core/store.mjs";
import {icon} from "./icons.mjs";

const HINTS={multi:()=>T("Choose every correct answer.","اختر كل الإجابات الصحيحة."),order:()=>T("Use the arrows to put the steps in order.","استخدم الأسهم لترتيب الخطوات."),match:()=>T("Choose the matching answer for each line.","اختر الإجابة المناسبة لكل سطر.")};
const note=(item,text)=>text?`<div class="answer-note ${item.correct?"ok":"no"}">${icon(item.correct?"circle-check":"info")}<p>${esc(tr(text))}</p></div>`:"";
// answer: what the learner chose. result: {correct, why, answer?} after grading.
export function questionMarkup(q,i,{answer,result=null,seed="",scope="q"}={}){
  const name=`${scope}:${q.id}`,locked=Boolean(result);let body="";
  if(q.type==="single"||q.type==="multi"){
    const multi=q.type==="multi",chosen=new Set(multi?answer||[]:[answer]),right=new Set(result?.answer===undefined?[]:multi?result.answer:[result.answer]);
    body=`<div class="options">${shuffled(q.options,`${seed}:${q.id}`).map(o=>{
      const on=chosen.has(o.id),state=!locked?"":right.has(o.id)?"right":on&&!result.correct?(right.size||!multi?"wrong":""):on&&result.correct?"right":"";
      return `<label class="option ${state}"><input type="${multi?"checkbox":"radio"}" name="${esc(name)}" value="${o.id}" data-change="answer" data-q="${esc(q.id)}" data-scope="${scope}"${on?" checked":""}${locked?" disabled":""}><span>${esc(tr(o.text))}</span>${state==="right"?icon("circle-check"):state==="wrong"?icon("circle-x"):"<span></span>"}</label>`;}).join("")}</div>`;
  }else if(q.type==="order"){
    const ids=Array.isArray(answer)?answer:shuffled(q.options,`${seed}:${q.id}`).map(o=>o.id),byId=new Map(q.options.map(o=>[o.id,o]));
    body=`<ol class="sort-list" data-order="${esc(q.id)}">${ids.map((id,p)=>`<li class="order-item ${locked&&result.answer?(result.answer[p]===id?"right":"wrong"):""}"><span class="pos">${number(p+1)}</span><span>${esc(tr(byId.get(id).text))}</span>${locked?"<span></span>":`<span class="nowrap"><button type="button" class="icon-btn small" data-action="answer-move" data-q="${esc(q.id)}" data-scope="${scope}" data-value="${id}" data-dir="-1" aria-label="${T("Move up","تحريك لأعلى")}: ${esc(tr(byId.get(id).text))}"${p===0?" disabled":""}>${icon("arrow-up")}</button><button type="button" class="icon-btn small" data-action="answer-move" data-q="${esc(q.id)}" data-scope="${scope}" data-value="${id}" data-dir="1" aria-label="${T("Move down","تحريك لأسفل")}: ${esc(tr(byId.get(id).text))}"${p===ids.length-1?" disabled":""}>${icon("arrow-down")}</button></span>`}</li>`).join("")}</ol>${locked&&result.answer&&!result.correct?`<p class="small"><b>${T("Right order","الترتيب الصحيح")}:</b> ${result.answer.map((id,p)=>`${number(p+1)}. ${esc(tr(byId.get(id).text))}`).join(" · ")}</p>`:""}`;
  }else{
    const options=shuffled(q.right,`${seed}:${q.id}`),text=id=>esc(tr(q.right.find(r=>r.id===id)?.text||""));
    body=`<div>${q.left.map((l,n)=>`<div class="match-row"><label for="${esc(name)}-${n}"><b>${esc(tr(l.text))}</b></label>${locked?`<span class="${result.answer?(result.answer[l.id]===answer?.[l.id]?"ok":"danger"):""} tag" style="white-space:normal">${text(answer?.[l.id])}</span>${result.answer&&result.answer[l.id]!==answer?.[l.id]?`<span class="small">${T("Right answer","الإجابة الصحيحة")}: ${text(result.answer[l.id])}</span>`:""}`:`<select class="select" id="${esc(name)}-${n}" data-change="answer-match" data-q="${esc(q.id)}" data-scope="${scope}" data-left="${l.id}"><option value="">${T("Choose…","اختر…")}</option>${options.map(r=>`<option value="${r.id}"${answer?.[l.id]===r.id?" selected":""}>${esc(tr(r.text))}</option>`).join("")}</select>`}</div>`).join("")}</div>`;
  }
  return `<fieldset class="question" id="${esc(scope)}-${esc(q.id)}"><legend><span class="q-text"><span class="q-n">${number(i+1)}.</span><span>${esc(tr(q.prompt))}</span></span></legend>${HINTS[q.type]&&!locked?`<p class="hint">${HINTS[q.type]()}</p>`:""}${body}${result?note(result,result.why):""}</fieldset>`;
}
// The order question starts with a shuffled list, which counts as an answer only after the learner touched it or confirmed.
export const startOrder=(q,seed)=>shuffled(q.options,`${seed}:${q.id}`).map(o=>o.id);
export function readChoice(q,name){
  const checked=[...document.querySelectorAll(`input[name="${CSS.escape(name)}"]:checked`)].map(x=>x.value);
  return q.type==="multi"?checked:checked[0]||"";
}
export function moved(list,id,dir){const from=list.indexOf(id),to=from+dir;if(from<0||to<0||to>=list.length)return list;const out=[...list];[out[from],out[to]]=[out[to],out[from]];return out;}

// Each page that shows questions registers its answer sheet under a scope name.
const sheets=new Map();
export const setAnswers=(scope,sheet)=>sheets.set(scope,sheet);
const at=el=>{const sheet=sheets.get(el.dataset.scope),question=sheet?.questions.find(q=>q.id===el.dataset.q);return question?{sheet,question}:null;};
const store=(sheet,question,value)=>{sheet.answers[question.id]=value;persist();sheet.changed?.(question);};
on({
  "change answer":el=>{const x=at(el);if(x)store(x.sheet,x.question,readChoice(x.question,el.name));},
  "change answer-match":el=>{const x=at(el);if(x)store(x.sheet,x.question,{...x.sheet.answers[x.question.id],[el.dataset.left]:el.value});},
  "click answer-move":el=>{
    const x=at(el);if(!x)return;const dir=Number(el.dataset.dir),same=`[data-action="answer-move"][data-q="${x.question.id}"][data-value="${el.dataset.value}"]`;
    store(x.sheet,x.question,moved(x.sheet.answers[x.question.id]||startOrder(x.question,x.sheet.seed),el.dataset.value,dir));
    return refresh({focus:`${same}[data-dir="${dir}"]:not([disabled]),${same}:not([disabled])`});
  }
});
