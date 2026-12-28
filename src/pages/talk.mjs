// Rehearsing a conversation: the other person speaks, you answer in your own words, rules look at it, then a strong example.
// The answers stay in memory. Only the date and the number of found points are kept on the device.
import {loadFile} from "../core/content.mjs";
import {esc} from "../core/dom.mjs";
import {readDraft,writeDraft} from "../core/drafts.mjs";
import {on,redraw} from "../core/kit.mjs";
import {checkReply} from "../core/mentor.mjs";
import {T,addActivity,dateText,number,tr} from "../core/store.mjs";
import {pointList,riskNote,ruleNote,sourceTag} from "../ui/check-list.mjs";
import {alert,button,field,fieldError,linkButton,pageHead,rows,section,textarea} from "../ui/components.mjs";
import {lessonRow} from "../ui/learning.mjs";
import {missing} from "./missing.mjs";
let open=null,said=[],shown=false;
const key=id=>`talk:${id}`,runs=id=>readDraft(key(id),{runs:[]}).runs||[];
export const page={
  details:true,title:(p,t)=>tr(t?.title)||T("Not found","غير موجود"),crumbs:(p,t)=>[["KAD Mentor","/mentor"],[tr(t?.title)||"—"]],
  async load({id}){return (await loadFile("mentor.json")).find(t=>t.id===id)||null;},
  view({id},t){
    if(!t)return missing();open=t;const at=said.length,done=at>=t.turns.length&&!shown,now=shown?at-1:at,past=runs(id);
    return `<div class="page read">${pageHead(esc(tr(t.title)),esc(tr(t.scene)))}
    ${at?"":`<div class="card stack s"><p><b>${T("Your goal","هدفك")}:</b> ${esc(tr(t.goal))}</p><p class="small soft">${T("Answer as you would speak, two or three sentences. Nothing you write leaves this browser.","أجب كما تتكلم بجملتين أو ثلاث. لا يخرج ما تكتبه من هذا المتصفح.")}</p>${past.length?`<p class="tiny muted">${T("Last time","آخر مرة")}: ${dateText(past.at(-1).at)} · ${number(past.at(-1).found)} / ${number(past.at(-1).total)}</p>`:""}</div>`}
    <div class="talk" aria-live="polite">${t.turns.slice(0,done?at:now+1).map((x,i)=>`<div class="msg ai"><p>${esc(tr(x.line))}</p></div>${said[i]?`<div class="msg me"><p class="pre">${esc(said[i])}</p></div>`:""}`).join("")}</div>
    ${done?finish(t):shown?look(t,now):`<form class="stack" data-form="talk-say" novalidate>${field({id:"talk-text",label:T("Your answer","ردك"),control:textarea({id:"talk-text",rows:3,max:800})})}<div class="actions">${button(T("Say it","قلها"),{type:"submit",variant:"primary",icon:"send"})}${button(T("Show a strong answer first","اعرض ردًا قويًا أولًا"),{action:"talk-skip",variant:"quiet"})}</div></form>`}</div>`;
  },leave(){said=[];shown=false;}
};
const look=(t,i)=>{const turn=t.turns[i],r=checkReply(said[i],turn.want);return `<section class="card stack" id="talk-look" tabindex="-1">${said[i]?`${riskNote(r.risks)}${ruleNote(r.found,r.total)}${pointList(r.points)}${r.long?`<p class="small">${T("Quite long for a spoken answer. Which sentence can go?","طويل نسبيًا كرد شفهي. أي جملة يمكن حذفها؟")}</p>`:""}`:""}<div class="sample good"><p><b>${T("One strong answer","رد قوي")}:</b> ${esc(tr(turn.model))}</p></div><p class="small soft">${T("Not the only right one. Compare the order: first the person, then the matter.","ليس الرد الصحيح الوحيد. قارن الترتيب: الشخص أولًا ثم الموضوع.")}</p><div class="actions">${button(i===t.turns.length-1?T("To the end","إلى النهاية"):T("Go on","تابع"),{action:"talk-next",variant:"primary",icon:"arrow-right"})}${button(T("Try this answer again","أعد هذا الرد"),{action:"talk-again",variant:"quiet"})}</div></section>`;};
function finish(t){
  const all=t.turns.map((x,i)=>checkReply(said[i],x.want)),found=all.reduce((n,r)=>n+r.found,0),total=all.reduce((n,r)=>n+r.total,0),open_=[...new Map(all.flatMap(r=>r.points.filter(p=>!p.ok)).map(p=>[p.id,p])).values()].slice(0,3);
  return `<section class="stack l" id="talk-end" tabindex="-1"><div class="card stack"><h2>${T("How did it go?","كيف كانت؟")}</h2>${ruleNote(found,total)}${open_.length?`<p>${T("Try next time","جرّب في المرة القادمة")}:</p>${pointList(open_)}`:alert("ok",T("Every point was there. Now say it aloud once.","كل النقاط موجودة. قلها الآن بصوت مرة."))}
  <p class="small">${sourceTag("own")} ${T("Read your three answers again. Would you like to hear them yourself?","اقرأ ردودك الثلاثة مرة أخرى. هل تود أن تسمعها أنت؟")}</p><div class="actions">${button(T("Once more","مرة أخرى"),{action:"talk-restart",variant:"primary",icon:"rotate-ccw"})}${linkButton("/mentor",T("Other conversations","محادثات أخرى"))}</div></div>${section(T("The lesson behind it","الدرس المرتبط"),rows([lessonRow(t.lesson,{showAcademy:true})]))}</section>`;
}
on({
  "submit talk-say":()=>{const text=document.getElementById("talk-text").value.trim();if(!fieldError("talk-text",text.split(/\s+/).filter(Boolean).length<3?T("Write at least three words.","اكتب ثلاث كلمات على الأقل."):""))return;said.push(text);shown=true;return redraw({fields:false,focus:"#talk-look"});},
  "click talk-skip":()=>{said.push("");shown=true;return redraw({fields:false,focus:"#talk-look"});},
  "click talk-again":()=>{said.pop();shown=false;return redraw({fields:false,focus:"#talk-text"});},
  "click talk-next":()=>{shown=false;if(said.length<open.turns.length)return redraw({fields:false,focus:"#talk-text"});const all=open.turns.map((x,i)=>checkReply(said[i],x.want));if(said.some(Boolean)){writeDraft(key(open.id),{runs:[...runs(open.id),{at:new Date().toISOString(),found:all.reduce((n,r)=>n+r.found,0),total:all.reduce((n,r)=>n+r.total,0)}].slice(-20)});if(runs(open.id).length===1)addActivity("activity",5);}return redraw({fields:false,focus:"#talk-end"});},
  "click talk-restart":()=>{said=[];shown=false;return redraw({fields:false,focus:"#talk-text"});}
});
