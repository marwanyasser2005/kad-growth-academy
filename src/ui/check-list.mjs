// The result of fixed rules: what was found, what is missing, and always the sentence that says how little a rule knows.
import {esc} from "../core/dom.mjs";
import {T,number,tr} from "../core/store.mjs";
import {alert} from "./components.mjs";
import {icon} from "./icons.mjs";
// Where a judgement comes from. Four sources that must never look alike.
export const SOURCE=()=>({rules:["ruler",T("Fixed rules","قواعد ثابتة")],own:["user",T("Your own check","مراجعتك بنفسك")],reviewer:["users",T("A reviewer","مراجع")],ai:["sparkles",T("AI answer","إجابة ذكاء اصطناعي")]});
export const sourceTag=kind=>{const [name,label]=SOURCE()[kind];return `<span class="source-tag from-${kind}">${icon(name,"s")} ${label}</span>`;};
export const pointList=points=>`<ul class="rule-points">${points.map(p=>`<li class="${p.ok?"ok":"open"}">${icon(p.ok?"circle-check":"circle-dot","s")}<span><b>${esc(tr(p.title))}</b>${p.ok?`<span class="sr"> ${T("found","موجود")}</span>`:`<br><small>${esc(tr(p.tip))}</small>`}</span></li>`).join("")}</ul>`;
export const riskNote=risks=>risks.length?alert("danger",T("Take this out before you send it","احذف هذا قبل الإرسال"),risks.map(r=>`${esc(tr(r.title))} (<bdi>${esc(r.sample)}</bdi>)`).join(T(", ","، "))):"";
export const ruleNote=(found,total)=>`<p class="small">${sourceTag("rules")} <b>${T(`${number(found)} of ${number(total)} found`,`وُجد ${number(found)} من ${number(total)}`)}</b>. ${T("Rules look for words and do not understand your text. If you disagree, trust your judgement.","القواعد تبحث عن كلمات ولا تفهم نصك. وإذا اختلفت معها فثق بحكمك.")}</p>`;
