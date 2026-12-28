import {esc} from "../core/dom.mjs";
import {catalog,details} from "../core/content.mjs";
import {on,refresh} from "../core/kit.mjs";
import {T,myDepartment,nMinutes,number,state,tr} from "../core/store.mjs";
import {hueStyle} from "../ui/hues.mjs";
import {SPRITE,icon} from "../ui/icons.mjs";
import {plates} from "../ui/iso.mjs";
import {chips,levelName,linkButton,pageHead,row,rows,section,tag,textLink} from "../ui/components.mjs";
import {caseCard} from "./studies.mjs";
import {skillName} from "../ui/learning.mjs";

export const GROUPS=()=>({communication:T("Communication","التواصل"),people:T("People","الناس"),delivery:T("Delivery","التسليم"),engineering:T("Engineering","الهندسة"),digital:T("Digital","الرقمي"),ai:T("AI","الذكاء الاصطناعي")});
export const bestRun=id=>Math.max(-1,...(state.simulations[id]?.runs||[]).map(r=>r.points));
export const runTag=(id,max)=>{const best=bestRun(id);return best<0?(state.simulations[id]?.draft?.length?tag(T("In progress","قيد التقدم"),"info"):""):tag(`${number(best)} / ${number(max)}`,best/max>=.8?"ok":"warn");};
const ICONS={communication:"messages-square",people:"users",delivery:"package-check",engineering:"drafting-compass",digital:"workflow",ai:"brain-circuit"};
// Every kind of situation borrows the colour of the course that it belongs to.
export const GROUP_HUE={communication:"soft",people:"lead",delivery:"pm",engineering:"practice",digital:"digital",ai:"ai"};
let group="";
export const page={
  details:true,title:()=>T("Practice lab","معمل التطبيق"),
  view(){
    const names=GROUPS(),skills=new Set(myDepartment()?.skills||[]),list=catalog.simulations.filter(s=>!group||s.group===group),done=catalog.simulations.filter(s=>bestRun(s.id)>=0).length,cases=details.cases,first=catalog.simulations.find(s=>state.simulations[s.id]?.draft?.length&&bestRun(s.id)<0)||catalog.simulations.find(s=>bestRun(s.id)<0&&s.skills.some(x=>skills.has(x)))||catalog.simulations.find(s=>bestRun(s.id)<0),sent=cases.filter(c=>state.practices[c.id]?.status==="submitted").length;
    return `<div class="page">${pageHead(T("Practice lab","معمل التطبيق"),T("Make the decision here first. Mistakes cost nothing, and every choice shows its result.","اتخذ القرار هنا أولًا. الخطأ لا يكلف شيئًا وكل اختيار يوضح نتيجته."))}
    ${first?`<section class="lesson-hero hue" style="${hueStyle(GROUP_HUE[first.group])}" aria-label="${T("Suggested","مقترح")}"><div><span class="hero-kicker">${state.simulations[first.id]?.draft?.length?T("Continue","أكمل"):T("Suggested for you","مقترح لك")} · ${names[first.group]}</span><h2 class="as-title">${esc(tr(first.title))}</h2><p>${esc(tr(first.summary))}</p><div class="actions" style="margin-block-start:var(--s4)">${linkButton(`/practice/sim/${first.id}`,T("Open the situation","افتح الموقف"),{variant:"light big",icon:"play"})}</div></div><div class="lesson-hero-art">${plates(GROUP_HUE[first.group],ICONS[first.group],SPRITE)}</div></section>`:""}
    ${section("KAD Mentor",rows([row({path:"/mentor",title:T("Rehearse a conversation","تدرّب على محادثة"),text:T("A client changes the subject, a colleague is late, a price is questioned: answer in your own words.","عميل يغيّر الموضوع، أو زميل يتأخر، أو اعتراض على السعر: أجب بكلماتك."),mark:icon("messages-square","s"),end:icon("chevron-right","s")}),row({path:"/mentor?tab=email",title:T("Check an email before you send it","راجع بريدًا قبل إرساله"),text:T("Fixed rules, in this browser only.","قواعد ثابتة وفي هذا المتصفح فقط."),mark:icon("mail","s"),end:icon("chevron-right","s")})]))}
    ${section(T("KAD Case Studies","حالات كاد الهندسية"),`<div class="stgrid">${catalog.studies.filter(s=>!s.flagship).sort((a,b)=>Number(b.skills.some(x=>skills.has(x)))-Number(a.skills.some(x=>skills.has(x)))).slice(0,2).concat(catalog.studies.filter(s=>s.flagship)).map(s=>caseCard(s)).join("")}</div>`,{text:T("Twelve situations from consulting work, with the effect of every decision.","اثنا عشر موقفًا من العمل الاستشاري مع أثر كل قرار."),actions:textLink("/cases",T("All cases","كل الحالات"))})}
    ${section(T("Simulations","المحاكاة"),`${chips([["",T("All","الكل")],...Object.entries(names)],group,"practice-group")}<div style="margin-block-start:var(--s5)">${rows(list.map(s=>row({path:`/practice/sim/${s.id}`,title:esc(tr(s.title)),text:`${esc(tr(s.summary))}<br><span class="tiny muted">${group?"":`${names[s.group]} · `}${levelName(s.level)} · ${s.skills.slice(0,2).map(skillName).join(T(", ","، "))}</span>`,done:bestRun(s.id)/s.max>=.8,mark:icon(ICONS[s.group],"s"),hue:hueStyle(GROUP_HUE[s.group]),end:runTag(s.id,s.max)||(s.skills.some(x=>skills.has(x))?tag(T("Your field","مجالك"),"line"):icon("chevron-right","s"))})))}</div>`,{text:T(`${number(done)} of ${number(catalog.simulations.length)} played. About 5 to 8 minutes each.`,`جربت ${number(done)} من ${number(catalog.simulations.length)}. نحو 5 إلى 8 دقائق لكل منها.`)})}
    ${section(T("Written cases","حالات مكتوبة"),rows(cases.map((c,i)=>row({path:`/practice/case/${c.id}`,title:esc(tr(c.title)),text:esc(tr(c.summary)),mark:number(i+1),done:state.practices[c.id]?.status==="submitted",end:state.practices[c.id]?(state.practices[c.id].status==="submitted"?tag(T("Finished","منتهية"),"ok"):tag(T("Draft","مسودة"),"info")):`<span>${nMinutes(c.minutes)}</span>`}))),{text:T(`Write your own answer, check it against clear criteria, then compare. ${number(sent)} of ${number(cases.length)} finished.`,`اكتب إجابتك وراجعها بمعايير واضحة ثم قارن. أنهيت ${number(sent)} من ${number(cases.length)}.`)})}
    ${section(T("Leadership challenge","تحدي القيادة"),rows([row({path:"/practice/challenge",title:T("One small change at work","تغيير صغير واحد في العمل"),text:T("Improve one real working interaction and record honestly what happened.","حسّن تفاعلًا عمليًا حقيقيًا وسجّل ما حدث بصدق."),mark:icon("flag","s"),done:state.capstone.status==="submitted",end:state.capstone.status==="submitted"?tag(T("Finished","منتهٍ"),"ok"):icon("chevron-right","s")})]))}
    <p class="hint">${T("All situations are invented for learning. They do not describe KAD projects, clients or people.","كل المواقف مؤلفة للتعلم ولا تصف مشروعات كاد أو عملاءها أو موظفيها.")}</p></div>`;
  },leave(){group="";}
};
on({"click practice-group":el=>{group=el.dataset.value;return refresh();}});
