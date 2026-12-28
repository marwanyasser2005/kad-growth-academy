// One shelf of the knowledge hub: company articles first, then samples, templates and guides, with one row of filters.
import {esc,today} from "../core/dom.mjs";
import {department,details,stage} from "../core/content.mjs";
import {on,redraw} from "../core/kit.mjs";
import {normalize} from "../core/search.mjs";
import {GUIDE_SHELF,SHELVES,TEMPLATE_SHELF,freshness,shelf} from "../core/shelves.mjs";
import {T,dateText,number,tr} from "../core/store.mjs";
import {request,signedIn} from "../core/team.mjs";
import {approvalOf,approvalTag} from "../ui/approval.mjs";
import {icon} from "../ui/icons.mjs";
import {empty,field,linkButton,pageHead,row,rows,searchBox,section,select,tag} from "../ui/components.mjs";
import {markButton} from "../ui/learning.mjs";
import {STATUS} from "./knowledge.mjs";
import {missing} from "./missing.mjs";
import {departmentOptions,stageOptions} from "./welcome.mjs";
const view={text:"",stage:"",dept:"",fresh:""};
export const articleRow=a=>row({path:`/knowledge/article/${a.id}`,title:esc(a.title),text:`${esc(a.summary)}<br><span class="tiny muted">${esc(a.owner||a.author)} · ${dateText(a.updatedAt)}</span>`,mark:icon("file-text","s"),end:`${freshness(a.reviewAt,today())==="due"?tag(T("Review date passed","مر موعد مراجعته"),"warn"):""}${a.status==="published"?icon("chevron-right","s"):tag(...STATUS()[a.status])}`});
export const page={
  details:true,title:({id})=>tr(shelf(id)?.title)||T("Not found","غير موجود"),crumbs:({id})=>[[T("Knowledge hub","مركز المعرفة"),"/knowledge"],[tr(shelf(id)?.title)||"—"]],
  async load(){return signedIn()?request("GET","/knowledge"):null;},
  view({id},data){
    const s=shelf(id);if(!s)return missing();const q=normalize(view.text),hit=(...pairs)=>!q||normalize(pairs.map(p=>typeof p==="string"?p:`${p?.en||""} ${p?.ar||""}`).join(" ")).includes(q),fits=x=>(!view.stage||!x.stages?.length||x.stages.includes(view.stage))&&(!view.dept||!x.depts?.length||x.depts.includes(view.dept));
    const articles=(data?.items||[]).filter(a=>a.section===id&&hit(a.title,a.summary,a.tags.join(" "))&&fits({stages:a.stages,depts:a.audience})&&(!view.fresh||(view.fresh==="due")===(freshness(a.reviewAt,today())==="due"))),samples=view.fresh?[]:details.samples.filter(x=>x.section===id&&hit(x.title,x.use)&&fits(x)),templates=view.fresh?[]:details.templates.filter(t=>TEMPLATE_SHELF[t.id]===id&&hit(t.title,t.purpose)),guides=view.fresh?[]:details.articles.filter(a=>GUIDE_SHELF[a.id]===id&&hit(a.title,a.summary)),prompts=id==="prompts"&&!view.fresh?details.prompts.filter(p=>hit(p.title,p.purpose)&&fits(p)):[];
    const total=articles.length+samples.length+templates.length+guides.length+prompts.length,filter=(key,label,options)=>field({id:`sh-${key}`,label,control:select({id:`sh-${key}`,value:view[key],options,attrs:`data-change="shelf-filter" data-key="${key}"`})});
    return `<div class="page">${pageHead(tr(s.title),tr(s.text),{actions:data?linkButton(`/knowledge/write?shelf=${id}`,T("Write an article","اكتب مقالًا"),{small:true,icon:"pencil"}):""})}
    <div class="filters no-print">${searchBox({id:"sh-q",label:T("Search this shelf","ابحث في هذا الرف"),value:view.text,attrs:'data-input="shelf-text"'})}${filter("stage",T("Career stage","المرحلة المهنية"),[["",T("All","الكل")],...stageOptions().slice(1)])}${filter("dept",T("Department","القسم"),[["",T("All","الكل")],...departmentOptions().slice(1)])}${data?filter("fresh",T("Review date","موعد المراجعة"),[["",T("All","الكل")],["due",T("Passed","مر موعدها")],["ok",T("Still valid","سارية")]]):""}</div>
    <p class="soft small" role="status">${T(`Results: ${number(total)}`,`عدد النتائج: ${number(total)}`)}</p>
    ${articles.length?section(T("Company knowledge","معرفة الشركة"),rows(articles.map(articleRow))):""}
    ${samples.length?section(T("Samples","عينات"),rows(samples.map(x=>row({path:`/knowledge/sample/${x.id}`,title:esc(tr(x.title)),text:esc(tr(x.use)),mark:icon(s.icon,"s"),end:approvalOf("sample",x.id)==="approved"?approvalTag("sample",x.id):icon("chevron-right","s")}))),{text:T("Proposals with invented data, waiting for a review by KAD. Copy one and adapt it.","مقترحات ببيانات مؤلفة تنتظر مراجعة كاد. انسخ ما يناسبك وعدّله.")}):""}
    ${templates.length?section(T("Templates to fill in","نماذج للتعبئة"),rows(templates.map(t=>row({path:`/resources/${t.id}`,title:esc(tr(t.title)),text:esc(tr(t.purpose)),mark:icon("clipboard-list","s"),end:`<span class="above">${markButton("template",t.id)}</span>`})))):""}
    ${prompts.length?section(T("Prompts","الأوامر"),rows(prompts.slice(0,12).map(p=>row({path:`/ai/prompts/${p.id}`,title:esc(tr(p.title)),text:esc(tr(p.purpose)),mark:icon("brain-circuit","s"),end:icon("chevron-right","s")}))),{actions:linkButton("/ai/prompts",T(`All prompts (${number(details.prompts.length)})`,`كل الأوامر (${number(details.prompts.length)})`),{small:true,variant:"quiet"})}):""}
    ${guides.length?section(T("Short guides","أدلة قصيرة"),rows(guides.map(a=>row({path:`/knowledge/guide/${a.id}`,title:esc(tr(a.title)),text:esc(tr(a.summary)),mark:icon("file-text","s"),end:`<span class="above">${markButton("guide",a.id)}</span>`})))):""}
    ${total?"":empty("search",T("Nothing fits","لا يوجد ما يناسب"),T("Remove a filter or try another word.","أزل أحد عناصر التصفية أو جرّب كلمة أخرى."))}</div>`;
  },leave(){Object.assign(view,{text:"",stage:"",dept:"",fresh:""});}
};
// How many things stand on each shelf, for the overview.
export const shelfCounts=articles=>Object.fromEntries(SHELVES.map(s=>[s.id,articles.filter(a=>a.section===s.id).length+details.samples.filter(x=>x.section===s.id).length+details.templates.filter(t=>TEMPLATE_SHELF[t.id]===s.id).length+details.articles.filter(a=>GUIDE_SHELF[a.id]===s.id).length+(s.id==="prompts"?details.prompts.length:0)]));
export const forWhom=x=>[...x.stages.map(i=>i==="support"?T("Support functions","وظائف مساندة"):tr(stage(i)?.title)),...x.depts.map(i=>tr(department(i)?.title))].filter(Boolean);
on({"input shelf-text":el=>{view.text=el.value;return redraw({fields:false});},"change shelf-filter":el=>{view[el.dataset.key]=el.value;return redraw({fields:false});}});
