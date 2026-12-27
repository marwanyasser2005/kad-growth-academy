import {esc} from "../core/dom.mjs";
import {catalog,details} from "../core/content.mjs";
import {on,refresh} from "../core/kit.mjs";
import {T,academyState,isDone,isStarted,nHours,nLessons,number,tr} from "../core/store.mjs";
import {icon} from "../ui/icons.mjs";
import {bar,button,chips,empty,field,levelName,pageHead,row,rows,searchBox,section,select} from "../ui/components.mjs";
import {lessonRow} from "../ui/learning.mjs";

const view={text:"",level:"",skill:"",status:"",time:""};
const filtered=()=>Object.values(view).some(Boolean);
let find=null;
export const page={
  details:true,title:()=>T("Academies","الأكاديميات"),
  async load(){const m=await import("../ui/finder.mjs");find=m.findLessons;},
  view(){
    const hours=Math.round(catalog.lessons.reduce((s,l)=>s+l.minutes,0)/60),list=filtered()?find(view.text).filter(l=>(!view.level||l.level===view.level)&&(!view.skill||l.skills.includes(view.skill))&&(!view.time||l.minutes<=Number(view.time))&&(!view.status||(view.status==="done"?isDone(l.id):view.status==="open"?!isDone(l.id)&&isStarted(l.id):!isStarted(l.id)&&!isDone(l.id)))):[];
    return `<div class="page">${pageHead(T("Academies","الأكاديميات"),T(`Twelve academies with ${nLessons(catalog.lessons.length)}, about ${nHours(hours)}. You need only the parts that fit your role.`,`اثنتا عشرة أكاديمية بها ${nLessons(catalog.lessons.length)}، نحو ${nHours(hours)}. تحتاج فقط ما يناسب دورك.`))}
    <div class="filters">${searchBox({id:"a-search",label:T("Search lessons","ابحث في الدروس"),value:view.text,attrs:'data-input="lesson-filter" data-key="text"'})}
    ${field({id:"a-level",label:T("Level","المستوى"),control:select({id:"a-level",value:view.level,options:[["",T("All","الكل")],...["L1","L2","L3","L4","L5"].map(l=>[l,levelName(l)])],attrs:'data-change="lesson-filter" data-key="level"'})})}
    ${field({id:"a-skill",label:T("Skill","المهارة"),control:select({id:"a-skill",value:view.skill,options:[["",T("All","الكل")],...catalog.skills.map(s=>[s.id,esc(tr(s.title))]).sort((a,b)=>a[1].localeCompare(b[1]))],attrs:'data-change="lesson-filter" data-key="skill"'})})}
    ${field({id:"a-status",label:T("Status","الحالة"),control:select({id:"a-status",value:view.status,options:[["",T("All","الكل")],["new",T("Not started","لم يبدأ")],["open",T("In progress","قيد التقدم")],["done",T("Completed","مكتمل")]],attrs:'data-change="lesson-filter" data-key="status"'})})}</div>
    ${filtered()?section(`<span role="status">${list.length?nLessons(list.length):T("No lessons","لا دروس")}</span>`,list.length?rows(list.slice(0,60).map(l=>lessonRow(l.id,{showAcademy:true}))):empty("search",T("No lesson fits these filters","لا درس يناسب هذه المرشحات"),T("Try fewer filters or another word.","جرّب مرشحات أقل أو كلمة أخرى.")),{actions:button(T("Clear filters","مسح المرشحات"),{action:"lesson-filter-clear",small:true,icon:"x"})})
    :`<ul class="register">${catalog.academies.map(a=>{const s=academyState(a);return `<li><a class="entry" href="#/academies/${a.id}"><span class="code">${icon(a.icon)}<span>${esc(a.code)}</span></span><span><h2>${esc(tr(a.title))}</h2><p>${esc(tr(a.summary))}</p></span><span class="meter-cell stack s"><span class="tiny muted num">${s.done?`${number(s.done)} / ${nLessons(s.lessons)}`:nLessons(s.lessons)}</span>${s.done?bar(s.percent,tr(a.title)):""}</span><span class="go muted">${icon("chevron-right")}</span></a></li>`;}).join("")}</ul>
    ${section(T("Signature tracks","المسارات الأساسية"),rows(catalog.tracks.map(t=>row({path:`/tracks/${t.id}`,title:esc(tr(t.title)),text:esc(tr(t.summary)),mark:icon(t.icon,"s"),end:`<span class="num">${number(t.lessons.filter(isDone).length)} / ${number(t.lessons.length)}</span>`}))),{text:T("Six collections from earlier releases. Your progress in them is kept.","ست مجموعات من الإصدارات السابقة، وتقدمك فيها محفوظ.")})}`}</div>`;
  }
};
const set=el=>{view[el.dataset.key]=el.value;return refresh({fields:false});};
on({"input lesson-filter":set,"change lesson-filter":set,"click lesson-filter-clear":()=>{for(const k of Object.keys(view))view[k]="";return refresh({fields:false,focus:"#a-search"});}});
