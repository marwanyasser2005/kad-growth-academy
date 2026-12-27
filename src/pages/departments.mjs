import {esc} from "../core/dom.mjs";
import {catalog} from "../core/content.mjs";
import {T,myDepartment,shareDone,number,tr} from "../core/store.mjs";
import {team} from "../core/team.mjs";
import {icon} from "../ui/icons.mjs";
import {alert,pageHead,row,rows,section,tag} from "../ui/components.mjs";
import {knowledgeTabs} from "./knowledge.mjs";
export const FAMILY=()=>({design:T("Design and planning","التصميم والتخطيط"),engineering:T("Engineering","الهندسة"),delivery:T("Project delivery","تسليم المشروعات"),site:T("Site","الموقع"),business:T("Business and clients","الأعمال والعملاء"),support:T("Company support","المساندة الداخلية")});
export const statusTag=d=>d.status==="published"?tag(T("On KAD’s website","على موقع كاد"),"ok"):d.status==="company"?tag(T("Confirmed by your company","أكدته شركتك"),"info"):tag(T("Proposed","مقترح"),"line");
export const page={
  details:true,title:()=>T("Departments","الأقسام"),crumbs:()=>[[T("Knowledge hub","مركز المعرفة"),"/knowledge"],[T("Departments","الأقسام")]],
  view(){
    const mine=myDepartment(),groups=[...new Set(catalog.departments.map(d=>FAMILY()[d.family]||d.family))];
    return `<div class="page">${pageHead(T("Department paths","مسارات الأقسام"),T("What each discipline needs, and with whom it works.","ما يحتاجه كل تخصص ومع من يعمل."))}<div>${knowledgeTabs("/knowledge/departments")}<div class="stack l">${alert("",T("A proposal, not the official structure","مقترح وليس الهيكل الرسمي"),T("Services marked “On KAD’s website” are published by the company. The others are common in design consultancies. HR can confirm or change the list in Administration.","الخدمات المميزة «على موقع كاد» منشورة من الشركة. وغيرها شائع في مكاتب الاستشارات. وتستطيع الموارد البشرية تأكيد القائمة أو تعديلها من الإدارة."))}
    ${groups.map(g=>section(g,rows(catalog.departments.filter(d=>(FAMILY()[d.family]||d.family)===g).map(d=>row({path:`/knowledge/departments/${d.id}`,title:esc(tr(d.title)),text:esc(tr(d.focus)),mark:icon(d.icon,"s"),end:`${d.id===mine?.id?tag(T("Yours","قسمك"),"brand"):""}${statusTag(d)}`}))))).join("")}</div></div></div>`;
  }
};
