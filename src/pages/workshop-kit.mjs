// What a facilitator needs for one session: agenda, notes, cards, a rubric per pair and the debrief. Made for paper.
import {esc} from "../core/dom.mjs";
import {catalog,loadFile} from "../core/content.mjs";
import {T,nMinutes,number,tr} from "../core/store.mjs";
import {hueStyle} from "../ui/hues.mjs";
import {icon} from "../ui/icons.mjs";
import {button,linkButton,pageHead,section,ticks} from "../ui/components.mjs";
import {approvalTag} from "../ui/approval.mjs";
import {missing} from "./missing.mjs";
import {stageTitle} from "./studies.mjs";
const agenda=list=>`<ol class="agenda">${list.map(a=>`<li><b>${nMinutes(a.minutes)}</b><span>${esc(tr(a.text))}</span></li>`).join("")}</ol>`;
const sheet=(title,items)=>`<table class="rubric-sheet"><caption>${title}</caption><thead><tr><th scope="col">${T("Point","النقطة")}</th><th scope="col">${T("Seen","ظهرت")}</th><th scope="col">${T("What exactly?","ماذا بالضبط؟")}</th></tr></thead><tbody>${items.map(x=>`<tr><th scope="row">${esc(tr(x.title||x))}${x.text?`<br><small>${esc(tr(x.text))}</small>`:""}</th><td>☐</td><td></td></tr>`).join("")}</tbody></table>`;
const privacy=()=>`<p class="hint">${icon("lock","s")} ${T("No names of clients, projects or employees on cards, boards or photos.","لا أسماء عملاء أو مشروعات أو موظفين على البطاقات أو اللوحات أو الصور.")}</p>`;
function unitKit(u,levels){
  return `${section(T("Agenda","جدول الأعمال"),agenda(u.agenda),{text:T(`${nMinutes(u.agenda.reduce((s,a)=>s+a.minutes,0))}, 6 to 16 people, pairs`,`${nMinutes(u.agenda.reduce((s,a)=>s+a.minutes,0))}، من 6 إلى 16 شخصًا، ثنائيات`)})}
  ${section(T("Goals","الأهداف"),ticks(u.goals,"target"))}
  ${section(T("For the facilitator","للميسّر"),ticks(u.notes,"info"))}
  ${section(T("You need","تحتاج إلى"),ticks([{en:"One printed page per pair with the task of their level",ar:"صفحة مطبوعة لكل ثنائي بمهمة مستواهما"},{en:"The rubric sheet below, once per pair",ar:"ورقة المعايير أدناه، نسخة لكل ثنائي"},{en:"A clock that everybody can see",ar:"ساعة يراها الجميع"}]))}
  ${u.cards.length?section(T("Cards to cut","بطاقات للقص"),`<div class="cut-cards">${u.cards.map((c,i)=>`<div>${number(i+1)}. ${esc(tr(c))}</div>`).join("")}</div>`,{text:T("Sort into: decide alone, decide and tell, ask first.","صنّفوها إلى: أقرر وحدي، أقرر وأخبر، أسأل أولًا.")}):""}
  ${section(T("Tasks of the ten levels","مهام المستويات العشرة"),`<div class="stack">${levels.map(l=>`<article class="card task-card"><h3>${number(l.number)}. ${esc(tr(l.title))}</h3><p>${esc(tr(l.units[u.id].context))}</p><p><b>${esc(tr(l.units[u.id].task))}</b></p></article>`).join("")}</div>`)}
  ${section(T("Rubric sheet","ورقة المعايير"),sheet(T("Three of four points, the decision owner always","ثلاث نقاط من أربع، وصاحب القرار دائمًا"),u.rubric))}
  ${section(T("Debrief","المناقشة الختامية"),ticks(u.debrief,"circle-help"))}
  ${section(T("After the session","بعد الجلسة"),`<p>${T("Everybody writes one promise with a date. Look back after 30, 60 and 90 days with the three questions of the unit.","يكتب كل شخص وعدًا واحدًا بموعد. ثم المراجعة بعد 30 و60 و90 يومًا بأسئلة الوحدة الثلاثة.")}</p>${ticks(u.follow,"history")}`)}`;
}
function flagshipKit(c){
  const steps=Object.values(c.steps).filter(s=>s.choices);
  return `${section(T("How it runs","كيف تسير"),agenda([{minutes:5,text:{en:"Read the situation aloud. Nobody sees the other cards",ar:"اقرأ الموقف بصوت عالٍ. لا يرى أحد بطاقات الآخرين"}},{minutes:35,text:{en:"Each role gets five minutes: read the note that arrives, decide, write the next handover",ar:"خمس دقائق لكل دور: اقرأ التسليم الواصل، وقرر، واكتب التسليم التالي"}},{minutes:10,text:{en:"Observers read out the four points of every handover",ar:"يقرأ المراقبون النقاط الأربع لكل تسليم"}},{minutes:10,text:{en:"Debrief: compare with the decision log and agree one habit",ar:"مناقشة ختامية: قارنوا بسجل القرارات واتفقوا على عادة واحدة"}}]),{text:T("60 minutes, 6 to 12 people. With fewer people one person plays two roles.","60 دقيقة، من 6 إلى 12 شخصًا. وعند قلة العدد يؤدي الشخص دورين.")})}
  ${section(T("Read aloud","للقراءة بصوت عالٍ"),`<section class="case">${c.background.map(b=>`<p class="prose">${esc(tr(b))}</p>`).join("")}${ticks([...c.facts,...c.limits],"info","small")}</section>`)}
  ${section(T("Role cards","بطاقات الأدوار"),`<div class="stack">${steps.map((s,i)=>`<article class="card task-card"><h3>${number(i+1)}. ${esc(stageTitle(s.who))}</h3><p>${esc(tr(s.text))}</p><p class="small soft">${T("Write your handover: request, impact, decision owner, next date.","اكتب تسليمك: الطلب والأثر وصاحب القرار والموعد التالي.")}</p><div class="write-lines" aria-hidden="true"><i></i><i></i><i></i></div></article>`).join("")}</div>`,{text:T("The card of the Principal is handed out only when the project manager asks for a decision beyond the limit.","لا تُسلّم بطاقة الإدارة العليا إلا إذا طلب مدير المشروع قرارًا يتجاوز الحد.")})}
  ${section(T("Observer sheet","ورقة المراقب"),sheet(T("One sheet per handover. Three of four points, the decision owner always","ورقة لكل تسليم. ثلاث نقاط من أربع، وصاحب القرار دائمًا"),c.checks))}
  ${section(T("Two outcomes that both can be right","نتيجتان يمكن أن تكون كلتاهما صحيحة"),`<div class="grid two">${["good","full"].map(k=>`<div class="card"><p>${esc(tr(c.steps[k].text))}</p></div>`).join("")}</div>`)}
  ${section(T("Debrief","المناقشة الختامية"),ticks([{en:"Which handover saved the most time, and which point made the difference?",ar:"أي تسليم وفّر أكبر وقت وأي نقطة صنعت الفرق؟"},{en:"Where did somebody decide what was not theirs?",ar:"أين قرر شخص ما لا يخصه؟"},{en:"Was an escalation needed? What would have made it unnecessary?",ar:"هل كان التصعيد ضروريًا؟ وما الذي كان سيغني عنه؟"},{en:"Did the support teams receive revision, hold and date?",ar:"هل وصل الإصدار والتعليق والموعد إلى الفرق المساندة؟"}],"circle-help"))}
  <p class="no-print">${linkButton("/cases/last-48-hours",T("Play the case alone first","جرّب الحالة وحدك أولًا"),{icon:"play"})}</p>`;
}
export const page={
  details:true,title:(p,d)=>d?`${T("Workshop","ورشة")}: ${tr(d.title)}`:T("Not found","غير موجود"),crumbs:(p,d)=>[["KAD LEAD","/lead"],[d?tr(d.title):"—"]],
  async load({unit}){
    if(unit==="flagship"){const c=catalog.studies.find(s=>s.flagship);return c?{kind:"case",...await loadFile(`cases/${c.id}.json`)}:null;}
    const file=await loadFile("lead.json"),u=file.units.find(x=>x.id===unit);return u?{kind:"unit",...u,levels:file.levels}:null;
  },
  view(p,d){
    if(!d)return missing();
    return `<div class="page read hue kit" style="${hueStyle("lead")}">${pageHead(esc(tr(d.title)),T("Facilitator kit. Print it, or keep it open on a tablet.","حقيبة الميسّر. اطبعها أو افتحها على جهاز لوحي."),{above:`<div class="chips"><span class="tag a">${icon("presentation")}${T("Workshop","ورشة")}</span>${approvalTag(d.kind==="case"?"case":"lead",d.kind==="case"?d.id:"team-leader")}</div>`,actions:button(T("Print","اطبع"),{action:"print",icon:"printer",variant:"primary"})})}${d.kind==="case"?flagshipKit(d):unitKit(d,d.levels)}${privacy()}</div>`;
  }
};
