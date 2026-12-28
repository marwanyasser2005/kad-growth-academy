import {on,redraw} from "../core/kit.mjs";
import {SHELVES} from "../core/shelves.mjs";
import {T,number,tr} from "../core/store.mjs";
import {available,request,signedIn} from "../core/team.mjs";
import {icon} from "../ui/icons.mjs";
import {alert,empty,field,linkButton,pageHead,row,rows,searchBox,section,select,tabs} from "../ui/components.mjs";
import {articleRow,shelfCounts} from "./shelf.mjs";

export const knowledgeTabs=current=>tabs([["/knowledge",T("Overview","نظرة عامة")],["/knowledge/glossary",T("Glossary","المصطلحات")],["/knowledge/sectors",T("Sectors","القطاعات")],["/knowledge/departments",T("Departments","الأقسام")],["/knowledge/videos",T("Video lessons","دروس الفيديو")],...(available("workshops")?[["/knowledge/workshops",T("Workshops","ورش العمل")]]:[]),...(available("directory")?[["/knowledge/people",T("People","الزملاء")]]:[])],current,T("Knowledge hub","مركز المعرفة"));
export const CATEGORIES=()=>({lesson:T("Lesson learned","درس مستفاد"),practice:T("Best practice","أفضل ممارسة"),procedure:T("Procedure","إجراء"),template:T("Template","نموذج"),reference:T("Technical reference","مرجع فني"),standard:T("Standard or code (reference)","معيار أو كود (إحالة)"),mistake:T("Common mistake","خطأ شائع"),case:T("Case study","دراسة حالة"),project:T("Project knowledge","معرفة مشروع"),software:T("Software guide","دليل برنامج"),ai:T("AI resource","مورد ذكاء اصطناعي"),faq:T("Question and answer","سؤال وجواب"),workshop:T("Workshop material","مادة ورشة"),recording:T("Recorded training","تدريب مسجل")});
export const STATUS=()=>({draft:[T("Draft","مسودة"),"line"],review:[T("Under review","قيد المراجعة"),"info"],approved:[T("Approved","معتمد"),"ok"],published:[T("Published","منشور"),"ok"],archived:[T("Archived","مؤرشف"),"line"]});
const view={text:"",category:"",status:""};
export const page={
  details:true,title:()=>T("Knowledge hub","مركز المعرفة"),
  async load(){return signedIn()?request("GET","/knowledge"):null;},
  view(p,data){
    const all=data?.items||[],items=all.filter(a=>(!view.category||a.category===view.category)&&(!view.status||a.status===view.status)),counts=shelfCounts(all);
    return `<div class="page">${pageHead(T("Knowledge hub","مركز المعرفة"),T("Samples, guides, terms and company knowledge in one searchable place.","عينات وأدلة ومصطلحات ومعرفة الشركة في مكان واحد قابل للبحث."))}<div>${knowledgeTabs("/knowledge")}<div class="stack l">
    <form data-form="hub-search" role="search">${searchBox({id:"hub-q",label:T("Search everything, in Arabic or English","ابحث في كل شيء بالعربية أو الإنجليزية")})}</form>
    ${section(T("Shelves","الأرفف"),`<ul class="shelves">${SHELVES.map(s=>`<li><a href="#/knowledge/shelf/${s.id}"><span class="shelf-mark">${icon(s.icon)}</span><span><b>${tr(s.title)}</b><small>${tr(s.text)}</small></span><span class="num">${number(counts[s.id])}</span></a></li>`).join("")}</ul>`)}
    ${data?section(T("New from colleagues","الجديد من الزملاء"),`${all.length?`<div class="filters">${field({id:"k-cat",label:T("Category","التصنيف"),control:select({id:"k-cat",value:view.category,options:[["",T("All","الكل")],...Object.entries(CATEGORIES())],attrs:'data-change="k-filter" data-key="category"'})})}${all.some(a=>a.status!=="published")?field({id:"k-status",label:T("Status","الحالة"),control:select({id:"k-status",value:view.status,options:[["",T("All","الكل")],...Object.entries(STATUS()).map(([k,[l]])=>[k,l])],attrs:'data-change="k-filter" data-key="status"'})}):""}</div>${items.length?rows(items.slice(0,20).map(articleRow)):`<p class="soft">${T("Nothing fits these filters.","لا يوجد ما يناسب هذا الاختيار.")}</p>`}`:empty("folder",T("No article yet","لا توجد مقالات بعد"),T("Write down what your last project taught you.","اكتب ما علمك إياه آخر مشروع."))}`,{actions:linkButton("/knowledge/write",T("Write an article","اكتب مقالًا"),{small:true,icon:"pencil"})})
    :alert("",T("Company articles need Team mode","مقالات الشركة تحتاج وضع الفريق"),T("Lessons learned, procedures and project knowledge are written, reviewed and published by your own colleagues on the company server.","الدروس المستفادة والإجراءات ومعرفة المشروعات يكتبها زملاؤك ويراجعونها وينشرونها على خادم الشركة."))}
    ${section(T("More places to look","أماكن أخرى للبحث"),rows([row({path:"/knowledge/glossary",title:T("Glossary","المصطلحات"),text:T("Terms of the office in Arabic and English","مصطلحات المكتب بالعربية والإنجليزية"),mark:icon("type","s"),end:icon("chevron-right","s")}),row({path:"/ai/documents",title:T("Company documents","مستندات الشركة"),text:T("Ask a question and get the passage with its source","اطرح سؤالًا واحصل على المقطع مع مصدره"),mark:icon("text-search","s"),end:icon("chevron-right","s")}),row({path:"/sources",title:T("Public standards and sources","المعايير والمصادر العامة"),text:T("Where the lessons point to","ما تحيل إليه الدروس"),mark:icon("scale","s"),end:icon("chevron-right","s")})]))}
    </div></div></div>`;
  }
};
on({"submit hub-search":()=>{location.hash=`#/search?q=${encodeURIComponent(document.getElementById("hub-q").value.trim())}`;},"change k-filter":el=>{view[el.dataset.key]=el.value;return redraw({fields:false});}});
