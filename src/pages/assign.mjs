import {addDays,esc,localDay,today} from "../core/dom.mjs";
import {academy,catalog,department,lessonCard} from "../core/content.mjs";
import {navigate,on,redraw} from "../core/kit.mjs";
import {T,nLessons,nMinutes,nPeople,nTime,number,tr} from "../core/store.mjs";
import {request} from "../core/team.mjs";
import {findLessons} from "../ui/finder.mjs";
import {button,check,empty,field,input,pageHead,searchBox,section,select,toast} from "../ui/components.mjs";
import {teamTabs} from "./team.mjs";
const pick={people:new Set(),lessons:new Set(),text:"",academy:"",due:"",shown:15};let team=[];
export const page={
  team:true,details:true,title:()=>T("Assign lessons","تكليف بدروس"),crumbs:()=>[[T("My team","فريقي"),"/team"],[T("Assign lessons","تكليف بدروس")]],
  async load(p,query){team=(await request("GET","/team")).items;if(query.get("person"))pick.people.add(query.get("person"));for(const l of (query.get("lessons")||"").split(","))if(lessonCard(l))pick.lessons.add(l);if(!pick.due)pick.due=localDay(addDays(new Date(),14));return team;},
  view(){
    const deps=[...new Set(team.map(p=>p.department).filter(Boolean))],found=findLessons(pick.text).filter(l=>!pick.academy||l.academy===pick.academy),list=found.slice(0,pick.shown),chosen=[...pick.lessons].map(lessonCard).filter(Boolean);
    return `<div class="page">${pageHead(T("Assign lessons","تكليف بدروس"),T("Few lessons with a reason work better than a long list.","دروس قليلة مع سبب واضح أفضل من قائمة طويلة."))}<div>${teamTabs("/team/assign")}${team.length?`<div class="split"><div class="stack l">
    ${section(T("1. Who?","1. من؟"),`<div class="actions" style="margin-block-end:var(--s3)">${button(T("Everyone","الجميع"),{action:"as-group",small:true,attrs:'data-value=""'})}${deps.length>1?deps.map(d=>button(esc(tr(department(d)?.title||d)),{action:"as-group",small:true,attrs:`data-value="${d}"`})).join(""):""}${pick.people.size?button(T("Clear","مسح"),{action:"as-clear",small:true,variant:"quiet"}):""}</div><div class="card form-grid" style="gap:var(--s2) var(--s5)">${team.map(p=>check({id:`ap-${p.id}`,label:`${esc(p.name)} <span class="tiny muted">${esc(p.title||"")}</span>`,checked:pick.people.has(p.id),value:p.id,attrs:'data-change="as-person"'})).join("")}</div><p class="field-error" id="as-people-error" role="alert"></p>`)}
    ${section(T("2. Which lessons?","2. أي دروس؟"),`<div class="filters">${searchBox({id:"as-q",label:T("Search lessons","ابحث في الدروس"),value:pick.text,attrs:'data-input="as-search"'})}${field({id:"as-academy",label:T("Academy","الأكاديمية"),control:select({id:"as-academy",value:pick.academy,options:[["",T("All","الكل")],...catalog.academies.map(a=>[a.id,esc(tr(a.title))])],attrs:'data-change="as-academy"'})})}</div><div class="rows">${list.map(l=>`<label class="row lead" style="cursor:pointer"><span class="check"><input type="checkbox" data-change="as-lesson" value="${l.id}"${pick.lessons.has(l.id)?" checked":""}></span><span class="row-main"><span class="row-title">${esc(tr(l.title))}</span><span class="row-text tiny">${esc(tr(academy(l.academy)?.title))} · ${nMinutes(l.minutes)}</span></span><span></span></label>`).join("")}</div>${found.length>list.length?`<div style="margin-block-start:var(--s3)">${button(T(`Show more (${number(found.length-list.length)})`,`اعرض المزيد (${number(found.length-list.length)})`),{action:"as-more",small:true})}</div>`:""}<p class="field-error" id="as-lessons-error" role="alert"></p>`)}</div>
    <aside><form class="card form" data-form="assign" style="position:sticky;inset-block-start:calc(var(--head) + 1rem)" novalidate><h2 style="font-size:var(--t-card)">${T("3. Until when?","3. حتى متى؟")}</h2>${field({id:"as-due",label:T("Due date","الموعد"),optional:true,control:input({id:"as-due",type:"date",value:pick.due,attrs:`min="${today()}" data-change="as-due"`})})}<div class="small"><p><b>${nPeople(pick.people.size)}</b></p><p><b>${chosen.length?nLessons(chosen.length):T("No lesson yet","لا درس بعد")}</b>${chosen.length?` · ${nTime(chosen.reduce((s,l)=>s+l.minutes,0))}`:""}</p><ul class="stack s" style="margin-block-start:var(--s2)">${chosen.map(l=>`<li class="tiny">${esc(tr(l.title))}</li>`).join("")}</ul></div>${button(T("Assign","كلّف"),{type:"submit",variant:"primary"})}<p class="hint">${T("Lessons that somebody has already completed or received are skipped.","يتم تخطي الدروس التي أكملها الشخص أو كُلف بها بالفعل.")}</p></form></aside></div>`:empty("users",T("Nobody is linked to you yet","لا يوجد من يتبعك بعد"),T("HR sets the manager of each person in Administration.","تحدد الموارد البشرية مدير كل شخص من الإدارة."))}</div></div>`;
  }
};
const toggle=(set,value,on)=>{if(on)set.add(value);else set.delete(value);};
on({
  "click as-group":el=>{for(const p of team)if(!el.dataset.value||p.department===el.dataset.value)pick.people.add(p.id);return redraw({fields:false});},"click as-clear":()=>{pick.people.clear();return redraw({fields:false});},
  "change as-person":el=>{toggle(pick.people,el.value,el.checked);return redraw();},"change as-lesson":el=>{toggle(pick.lessons,el.value,el.checked);return redraw();},
  "click as-more":()=>{pick.shown+=15;return redraw();},
  "input as-search":el=>{pick.text=el.value;pick.shown=15;return redraw({fields:false});},"change as-academy":el=>{pick.academy=el.value;pick.shown=15;return redraw({fields:false});},"change as-due":el=>{pick.due=el.value;},
  "submit assign":async()=>{
    const show=(id,text)=>{document.getElementById(id).textContent=text;return !text;};if(!show("as-people-error",pick.people.size?"":T("Choose at least one person.","اختر شخصًا واحدًا على الأقل."))|!show("as-lessons-error",pick.lessons.size?"":T("Choose at least one lesson.","اختر درسًا واحدًا على الأقل.")))return;
    const r=await request("POST","/team/assign",{people:[...pick.people],lessons:[...pick.lessons],due:pick.due});pick.people.clear();pick.lessons.clear();toast(r.skipped?T(`${number(r.created)} assigned, ${number(r.skipped)} skipped.`,`تم تكليف ${number(r.created)} وتخطي ${number(r.skipped)}.`):T(`${number(r.created)} assigned.`,`تم تكليف ${number(r.created)}.`));navigate("/team");
  }
});
