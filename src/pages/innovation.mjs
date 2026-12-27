import {esc,today,uid} from "../core/dom.mjs";
import {on,navigate,redraw} from "../core/kit.mjs";
import {T,addActivity,dateText,number,persist,persistSoon,state} from "../core/store.mjs";
import {request,signedIn} from "../core/team.mjs";
import {icon} from "../ui/icons.mjs";
import {alert,button,chips,empty,field,fieldError,input,linkButton,pageHead,row,rows,section,select,tag,textarea,toast} from "../ui/components.mjs";
import {lessonRow} from "../ui/learning.mjs";

export const STAGES=()=>({submitted:[T("Submitted","مُرسلة"),"info"],review:[T("Under review","قيد المراجعة"),"info"],info:[T("Needs information","تحتاج معلومات"),"warn"],pilot:[T("Approved for pilot","معتمدة للتجربة"),"ok"],progress:[T("In progress","قيد التنفيذ"),"ok"],implemented:[T("Implemented","مُنفذة"),"ok"],declined:[T("Declined","لم تُقبل"),"line"],archived:[T("Archived","مؤرشفة"),"line"]});
export const FIELDS=()=>[["problem",T("Which problem do you see?","ما المشكلة التي تراها؟"),T("Who has it, and how often?","من يعاني منها؟ وكم مرة؟"),20],["current",T("How is it done today?","كيف يتم الأمر الآن؟"),"",10],["proposal",T("What do you suggest?","ماذا تقترح؟"),T("Start with the smallest version that could work.","ابدأ بأصغر نسخة قد تنجح."),20],["benefits",T("What gets better, and for whom?","ما الذي سيتحسن؟ ولمن؟"),"",10],["risks",T("What could go wrong?","ما الذي قد يتعثر؟"),"",0],["resources",T("What do you need to try it?","ما الذي تحتاجه للتجربة؟"),"",0],["info",T("Links or facts that help","روابط أو حقائق مفيدة"),"",0]];
export const EFFORT=()=>({small:T("Small: days","صغير: أيام"),medium:T("Medium: weeks","متوسط: أسابيع"),large:T("Large: months","كبير: أشهر")});
let stage="",writing=false,editId="";
const KEY="idea";
export const page={feature:"ideas",
  details:true,title:()=>T("Innovation hub","مركز الابتكار"),
  async load(p,query){writing=query.get("new")==="1";editId=query.get("edit")||"";return signedIn()?request("GET","/ideas"):null;},
  view(p,data){
    const items=data?data.items:state.ideas.map(i=>({id:i.id,title:i.fields.title,problem:i.fields.problem,stage:"",at:i.at,author:""})),s=STAGES();
    if(writing)return formView(data);
    const shown=items.filter(i=>!stage||i.stage===stage),mine=data?shown.filter(i=>i.mine):shown,others=data?shown.filter(i=>!i.mine):[];
    const list=l=>rows(l.map(i=>row({path:`/innovation/${i.id}`,title:esc(i.title),text:`${esc(i.problem.slice(0,140))}${i.problem.length>140?"…":""}<br><span class="tiny muted">${dateText(i.at)}${i.author?` · ${esc(i.author)}`:""}</span>`,mark:icon("lightbulb","s"),end:i.stage?tag(...s[i.stage]):tag(T("On this device","على هذا الجهاز"),"line")})));
    return `<div class="page">${pageHead(T("Innovation hub","مركز الابتكار"),T("Small improvements from the people who do the work.","تحسينات صغيرة ممن يؤدون العمل."),{actions:linkButton("/innovation?new=1",T("New idea","فكرة جديدة"),{variant:"primary",icon:"plus"})})}
    ${data?"":alert("",T("Your ideas stay private here","تبقى أفكارك خاصة هنا"),T("In Personal mode, write the idea, then print it or send the file to your manager. Team mode adds review, pilots and measured results.","في الوضع الشخصي اكتب الفكرة ثم اطبعها أو أرسل الملف إلى مديرك. ويضيف وضع الفريق المراجعة والتجارب والنتائج المقاسة."))}
    ${items.length&&data?chips([["",T("All","الكل")],...Object.entries(s).filter(([k])=>items.some(i=>i.stage===k)).map(([k,[l]])=>[k,l])],stage,"idea-stage"):""}
    ${items.length?`${mine.length?section(data?T("Your ideas","أفكارك"):T("Ideas","الأفكار"),list(mine)):""}${others.length?section(T("Ideas from colleagues","أفكار الزملاء"),list(others)):""}`:empty("lightbulb",T("No idea yet","لا توجد أفكار بعد"),T("What takes too long every week? Start there.","ما الذي يستغرق وقتًا طويلًا كل أسبوع؟ ابدأ من هناك."),linkButton("/innovation?new=1",T("Write the first idea","اكتب أول فكرة")))}
    ${section(T("From idea to result","من الفكرة إلى النتيجة"),rows(["inv-opportunity","inv-pitch","adapt-experiments"].map(id=>lessonRow(id)).filter(Boolean)))}</div>`;
  },leave(){stage="";}
};
function formView(data){
  const old=editId?(data?data.items.find(i=>i.id===editId):state.ideas.find(i=>i.id===editId)?.fields):null;let v=old||{};const draft=state.drafts[`${KEY}:${editId}`];if(draft)try{v={...v,...JSON.parse(draft)};}catch{}
  return `<div class="page read">${pageHead(editId?T("Edit idea","تعديل الفكرة"):T("New idea","فكرة جديدة"),T("Five minutes are enough. Facts help more than nice words.","خمس دقائق تكفي. الحقائق تفيد أكثر من الكلمات الجميلة."))}<form class="form" data-form="idea" novalidate>${field({id:"idea-title",label:T("Name of the idea","اسم الفكرة"),control:input({id:"idea-title",value:v.title||"",attrs:'maxlength="120" data-input="idea-draft"'})})}${FIELDS().map(([k,label,hint,min])=>field({id:`idea-${k}`,label,hint,optional:!min,control:textarea({id:`idea-${k}`,value:v[k]||"",rows:3,max:3000,hint:Boolean(hint),attrs:'data-input="idea-draft"'})})).join("")}
  <div class="form-grid">${field({id:"idea-effort",label:T("Effort (your estimate)","الجهد (تقديرك)"),control:select({id:"idea-effort",value:v.effort||"small",options:Object.entries(EFFORT()),attrs:'data-change="idea-draft"'})})}${field({id:"idea-saving",label:T("Hours saved per month (estimate)","الساعات الموفرة شهريًا (تقدير)"),optional:true,hint:T("An estimate, not a proven result","تقدير وليس نتيجة مثبتة"),control:input({id:"idea-saving",type:"number",value:v.saving||"",hint:true,attrs:'min="0" max="10000" data-input="idea-draft"'})})}</div>
  <div class="actions">${button(data?T("Send idea","أرسل الفكرة"):T("Save idea","احفظ الفكرة"),{type:"submit",variant:"primary"})}${linkButton("/innovation",T("Back","رجوع"),{variant:"quiet"})}</div></form></div>`;
}
const val=id=>document.getElementById(id)?.value.trim()||"";
const collect=()=>({title:val("idea-title"),...Object.fromEntries(FIELDS().map(([k])=>[k,val(`idea-${k}`)])),effort:val("idea-effort"),saving:val("idea-saving")});
// Read at once, saved after a short pause: the form may be gone when the pause is over.
const keep=()=>{state.drafts[`${KEY}:${editId}`]=JSON.stringify(collect());persistSoon();};
on({
  "click idea-stage":el=>{stage=el.dataset.value;return redraw();},"input idea-draft":keep,"change idea-draft":keep,
  "submit idea":async()=>{
    const v=collect();let ok=fieldError("idea-title",v.title.length<5?T("Write at least 5 characters.","اكتب 5 أحرف على الأقل."):"");for(const [k,,,min] of FIELDS())ok=fieldError(`idea-${k}`,v[k].length<min?T(`Write at least ${number(min)} characters.`,`اكتب ${number(min)} حرفًا على الأقل.`):"")&&ok;
    if(!ok)return document.querySelector('[aria-invalid="true"]')?.focus();let id=editId;
    if(signedIn())id=(await request(id?"PUT":"POST",id?`/ideas/${id}`:"/ideas",v)).id;
    else{const at=new Date().toISOString();if(id)state.ideas=state.ideas.map(i=>i.id===id?{...i,fields:v}:i);else{id=uid("idea");state.ideas=[{id,at,status:"draft",fields:v},...state.ideas].slice(0,300);addActivity("idea",5);}}
    delete state.drafts[`${KEY}:${editId}`];persist();toast(signedIn()?T("Idea sent. Thank you.","أُرسلت الفكرة. شكرًا لك."):T("Idea saved.","حُفظت الفكرة."));navigate(`/innovation/${id}`);
  }
});
