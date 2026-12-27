import {esc} from "../core/dom.mjs";
import {catalog,details} from "../core/content.mjs";
import {T,number,state,tr} from "../core/store.mjs";
import {icon} from "../ui/icons.mjs";
import {alert,pageHead,row,rows,tag} from "../ui/components.mjs";
import {knowledgeTabs} from "./knowledge.mjs";
export const page={
  details:true,title:()=>T("Sector guides","أدلة القطاعات"),crumbs:()=>[[T("Knowledge hub","مركز المعرفة"),"/knowledge"],[T("Sectors","القطاعات")]],
  view(){return `<div class="page">${pageHead(T("Know the building before you draw it","اعرف المبنى قبل أن ترسمه"),T("What drives each project type, what often goes wrong, and what to ask the client first.","ما الذي يحكم كل نوع من المشروعات، وما الذي يتعثر غالبًا، وماذا تسأل العميل أولًا."))}<div>${knowledgeTabs("/knowledge/sectors")}<div class="stack l">${rows(catalog.sectors.map(s=>{const c=state.sectorChecks[s.id];return row({path:`/knowledge/sectors/${s.id}`,title:esc(tr(s.title)),text:esc(tr(s.intro)),mark:icon(s.icon,"s"),end:c?.submitted?tag(`${number(c.percent)}%`,c.percent===100?"ok":"info"):icon("chevron-right","s")});}))}${alert("",T("General professional knowledge","معرفة مهنية عامة"),T("The project brief, the operator and the applicable code always come first.","موجز المشروع والمشغل والكود المطبق لهم الأولوية دائمًا."))}</div></div></div>`;}
};
