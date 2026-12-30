import {positionsLink,allows} from "../core/guard.mjs";
import {esc} from "../core/dom.mjs";
import {catalog,lessonCard} from "../core/content.mjs";
import {on,refresh} from "../core/kit.mjs";
import {T,academyState,isDone,isStarted,nLessons,number,tr} from "../core/store.mjs";
import {icon} from "../ui/icons.mjs";
import {button,empty,field,levelName,pageHead,rows,searchBox,section,select,textLink} from "../ui/components.mjs";
import {courseCard,specCard,trackCard} from "../ui/cards.mjs";
import {lessonRow} from "../ui/learning.mjs";

const view={text:"",level:"",skill:"",status:"",time:""};
const filtered=()=>Object.values(view).some(Boolean);
let find=null;
export const page={
  details:true,title:()=>T("Courses","الكورسات"),
  async load(){const m=await import("../ui/finder.mjs");find=m.findLessons;},
  view(){
    const hours=Math.round(catalog.lessons.reduce((s,l)=>s+l.minutes,0)/60),list=filtered()?find(view.text).filter(l=>allows(l.academy)).filter(l=>(!view.level||l.level===view.level)&&(!view.skill||l.skills.includes(view.skill))&&(!view.time||l.minutes<=Number(view.time))&&(!view.status||(view.status==="done"?isDone(l.id):view.status==="open"?!isDone(l.id)&&isStarted(l.id):!isStarted(l.id)&&!isDone(l.id)))):[];
    const more=[view.level,view.skill,view.status].filter(Boolean).length,order=[...catalog.academies].filter(a=>allows(a.id)).map(a=>[a,academyState(a)]).sort((a,b)=>Number(b[1].done>0&&b[1].percent<100)-Number(a[1].done>0&&a[1].percent<100)||0).map(([a])=>a);
    return `<div class="page">${pageHead(T("Courses","الكورسات"),T(`${order.length} courses available. Start with your role.`,`المتاح لك ${order.length} من الدورات. ابدأ بمسار وظيفتك.`))}${positionsLink()}
    <div class="stack"><div class="find-row">${searchBox({id:"a-search",label:T("Search lessons","ابحث في الدروس"),value:view.text,attrs:'data-input="lesson-filter" data-key="text"'})}<details class="more-filters"${more?" open":""}><summary class="btn">${icon("sliders-horizontal")}<span>${T("Filters","مرشحات")}${more?` (${number(more)})`:""}</span></summary><div class="filters">
    ${field({id:"a-level",label:T("Level","المستوى"),control:select({id:"a-level",value:view.level,options:[["",T("All","الكل")],...["L1","L2","L3","L4","L5"].map(l=>[l,levelName(l)])],attrs:'data-change="lesson-filter" data-key="level"'})})}
    ${field({id:"a-skill",label:T("Skill","المهارة"),control:select({id:"a-skill",value:view.skill,options:[["",T("All","الكل")],...catalog.skills.map(s=>[s.id,esc(tr(s.title))]).sort((a,b)=>a[1].localeCompare(b[1]))],attrs:'data-change="lesson-filter" data-key="skill"'})})}
    ${field({id:"a-status",label:T("Status","الحالة"),control:select({id:"a-status",value:view.status,options:[["",T("All","الكل")],["new",T("Not started","لم يبدأ")],["open",T("In progress","قيد التقدم")],["done",T("Completed","مكتمل")]],attrs:'data-change="lesson-filter" data-key="status"'})})}</div></details></div></div>
    ${filtered()?section(`<span role="status">${list.length?nLessons(list.length):T("No lessons","لا دروس")}</span>`,list.length?rows(list.slice(0,60).map(l=>lessonRow(l.id,{showAcademy:true}))):empty("search",T("No lesson fits these filters","لا درس يناسب هذه المرشحات"),T("Try fewer filters or another word.","جرّب مرشحات أقل أو كلمة أخرى.")),{actions:button(T("Clear filters","مسح المرشحات"),{action:"lesson-filter-clear",small:true,icon:"x"})})
    :`<h2 class="sr">${T("All courses","كل الكورسات")}</h2><div class="cgrid">${order.map(a=>courseCard(a)).join("")}</div>
    ${section(T("Short tracks","مسارات قصيرة"),`<div class="cgrid">${catalog.tracks.filter(t=>t.lessons.every(id=>allows(lessonCard(id)?.academy))).map(trackCard).join("")}</div>`,{text:T("Five to ten lessons on one topic. Each one ends with a certificate of its own.","من خمسة إلى عشرة دروس في موضوع واحد، ولكل مسار شهادته.")})}
    ${section(T("Professional specializations","تخصصات مهنية"),`<div class="sgrid">${catalog.specializations.filter(s=>s.courses.every(allows)).slice(0,2).map(s=>specCard(s)).join("")}</div>`,{actions:textLink("/specializations",T("All specializations","كل التخصصات")),text:T("A few courses, one specialization certificate.","كورسات قليلة وشهادة إتمام التخصص.")})}`}</div>`;
  }
};
const set=el=>{view[el.dataset.key]=el.value;return refresh({fields:false});};
on({"input lesson-filter":set,"change lesson-filter":set,"click lesson-filter-clear":()=>{for(const k of Object.keys(view))view[k]="";return refresh({fields:false,focus:"#a-search"});}});
