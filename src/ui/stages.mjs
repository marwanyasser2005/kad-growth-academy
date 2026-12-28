// Six stages drawn as a building that grows from below.
import {T,number,outOf,tr} from "../core/store.mjs";
import {buildingStages,verifiedCount} from "../core/building.mjs";
import {signedIn} from "../core/team.mjs";
import {icon} from "./icons.mjs";
import {bar,section} from "./components.mjs";
export function stagesView(facts={},{compact=false}={}){
  const list=buildingStages(facts),now=list.find(s=>!s.complete)||list.at(-1);
  if(compact)return `<a class="card stage-card" href="#/progress"><h2>${T("Your building","مبناك")}</h2><div class="stage-mini" role="img" aria-label="${list.map(s=>`${tr(s.title)} ${outOf(s.done,s.total)}`).join(T(", ","، "))}">${[...list].reverse().map(s=>`<i style="--v:${s.percent}%" class="${s.complete?"is-done":""}"></i>`).join("")}</div><p class="small"><b>${tr(now.title)}</b>: ${outOf(now.done,now.total)}</p><p class="small soft">${tr(now.text)}</p></a>`;
  return section(T("From learning to habit","من التعلم إلى العادة"),`<ol class="stages">${[...list].reverse().map(s=>`<li class="${s.complete?"is-done":s.id===now.id?"is-now":""}"><span class="stages-mark">${icon(s.complete?"check":s.icon)}</span><div><h3>${tr(s.title)}</h3><p>${tr(s.text)}</p></div><div class="progress-line">${bar(s.percent,tr(s.title))}<span>${outOf(s.done,s.total)}</span></div></li>`).join("")}</ol>`,{text:signedIn()?T(`A building stands from the bottom up. ${number(verifiedCount())} of your skills are verified by somebody else.`,`يُبنى المبنى من الأسفل للأعلى. عدد مهاراتك التي تحقق منها شخص آخر: ${number(verifiedCount())}.`):T("Your own practice, counted on this device. It is not an approval by a manager.","ممارستك الذاتية محسوبة على هذا الجهاز. وليست اعتمادًا من مدير.")});
}
