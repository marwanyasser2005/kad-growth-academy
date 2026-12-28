import {esc} from "../core/dom.mjs";
import {catalog,department} from "../core/content.mjs";
import {on,refresh} from "../core/kit.mjs";
import {T,isDone,myDepartment,nLessons,number,persist,shareDone,state,tr,gen} from "../core/store.mjs";
import {signedIn} from "../core/team.mjs";
import {icon} from "../ui/icons.mjs";
import {bar,button,pageHead,rows,section,tag,ticks,toast} from "../ui/components.mjs";
import {lessonRow,skillName} from "../ui/learning.mjs";
import {statusTag} from "./departments.mjs";
import {missing} from "./missing.mjs";
// Lessons that everybody in the company needs, whatever the department.
export const CORE=["connect-listen","soft-email","deliver-priorities","sec-phishing","ai-what","ai-data-classes"];
export const page={
  details:true,title:p=>tr(department(p.id)?.title)||T("Not found","غير موجود"),crumbs:p=>[[T("Knowledge hub","مركز المعرفة"),"/knowledge"],[T("Departments","الأقسام"),"/knowledge/departments"],[tr(department(p.id)?.title)||"—"]],
  view({id}){
    const d=department(id);if(!d)return missing();const mine=myDepartment()?.id===id,all=[...new Set([...CORE,...d.technical,...d.digital,...d.ai])],leading=catalog.stages.filter(s=>Number(s.rank)>=4).flatMap(s=>s.lessons).filter((x,i,a)=>a.indexOf(x)===i).slice(0,5),sims=catalog.simulations.filter(s=>s.skills.some(x=>d.skills.includes(x))).slice(0,3);
    const part=(title,text,list)=>list.length?section(title,rows(list.map((x,i)=>lessonRow(x,{number:i+1}))),{text}):"";
    return `<div class="page">${pageHead(esc(tr(d.title)),esc(tr(d.focus)),{above:`<div class="actions">${statusTag(d)}${mine?tag(T("Yours","قسمك"),"brand"):""}</div>`,actions:mine||signedIn()?"":button(T("This is my department","هذا قسمي"),{action:"dept-mine",small:true,attrs:`data-id="${id}"`})})}
    <div class="split"><div class="stack l">${part(T("1. Common core","1. الأساس المشترك"),T("Everyone in the company starts here.","يبدأ الجميع في الشركة من هنا."),CORE)}${part(T("2. Your discipline","2. تخصصك"),"",d.technical)}${part(T("3. Digital work","3. العمل الرقمي"),"",d.digital)}${part(T("4. AI in this department","4. الذكاء الاصطناعي في هذا القسم"),"",d.ai)}${part(T("5. Leading others","5. قيادة الآخرين"),T("From team leader on.","من مستوى قائد الفريق فأعلى."),leading)}
    ${sims.length?section(T("6. Apply it","6. طبّق"),`<ul class="rows">${sims.map(s=>`<li class="row lead"><span class="row-mark">${icon("flask-conical","s")}</span><div class="row-main"><a class="row-title cover" href="#/practice/sim/${s.id}">${esc(tr(s.title))}</a><span class="row-text">${esc(tr(s.summary))}</span></div><div class="end">${icon("chevron-right","s")}</div></li>`).join("")}</ul>`):""}</div>
    <aside class="stack l"><section class="card stack"><h2 style="font-size:var(--t-card)">${T("Your progress","تقدمك")}</h2>${bar(shareDone(all),tr(d.title))}<p class="small soft">${T(`${number(all.filter(isDone).length)} of ${number(all.length)} lessons completed`,`أكملت ${number(all.filter(isDone).length)} من ${gen(nLessons(all.length))}`)}</p></section>
    <section class="card stack"><h2 style="font-size:var(--t-card)">${T("Good habits here","عادات جيدة هنا")}</h2>${ticks(d.habits||[],"check","small")}</section>
    <section class="card stack"><h2 style="font-size:var(--t-card)">${T("Works closely with","يعمل عن قرب مع")}</h2><p class="small soft">${esc(tr(d.interfaces))}</p></section>
    <section class="card stack"><h2 style="font-size:var(--t-card)">${T("Key skills","المهارات الرئيسية")}</h2><div class="chips">${d.skills.map(s=>`<a class="tag" href="#/skills/${s}">${skillName(s)}</a>`).join("")}</div></section></aside></div></div>`;
  }
};
on({"click dept-mine":el=>{state.profile.department=el.dataset.id;persist();toast(T("Saved. Your suggestions follow this department now.","تم الحفظ. اقتراحاتك تتبع هذا القسم الآن."));return refresh();}});
