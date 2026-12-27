import {esc} from "../core/dom.mjs";
import {catalog,department,skill} from "../core/content.mjs";
import {on,refresh} from "../core/kit.mjs";
import {T,nPeople,number,state,tr} from "../core/store.mjs";
import {request,signedIn} from "../core/team.mjs";
import {normalize} from "../core/search.mjs";
import {icon} from "../ui/icons.mjs";
import {alert,empty,field,linkButton,pageHead,row,rows,searchBox,select} from "../ui/components.mjs";
import {initials} from "../ui/shell.mjs";
import {knowledgeTabs} from "./knowledge.mjs";
const view={text:"",skill:""};
export const page={
  details:true,title:()=>T("People","الزملاء"),crumbs:()=>[[T("Knowledge hub","مركز المعرفة"),"/knowledge"],[T("People","الزملاء")]],
  async load(){return signedIn()?request("GET","/people"):null;},
  view(p,data){
    const head=`${pageHead(T("Who knows about this?","من يعرف عن هذا الموضوع؟"),T("Colleagues who offered to answer questions.","زملاء عرضوا الإجابة عن الأسئلة."))}<div>${knowledgeTabs("/knowledge/people")}<div class="stack l">`;
    if(!data)return `<div class="page">${head}${alert("",T("The directory needs Team mode","الدليل يحتاج وضع الفريق"),T("It lists only colleagues who switched it on in their profile. Nobody is added automatically.","يعرض فقط الزملاء الذين فعّلوا الظهور في ملفهم. ولا يُضاف أحد تلقائيًا."))}</div></div></div>`;
    const q=normalize(view.text),list=data.items.filter(x=>(!view.skill||x.skills.includes(view.skill))&&(!q||normalize([x.name,x.title,x.about,tr(department(x.department)?.title),...x.skills.map(s=>tr(skill(s)?.title))].join(" ")).includes(q)));
    return `<div class="page">${head}<div class="filters">${searchBox({id:"pe-q",label:T("Search a name or topic","ابحث باسم أو موضوع"),value:view.text,attrs:'data-input="people-filter" data-key="text"'})}${field({id:"pe-skill",label:T("Topic","الموضوع"),control:select({id:"pe-skill",value:view.skill,options:[["",T("All","الكل")],...catalog.skills.map(s=>[s.id,esc(tr(s.title))])],attrs:'data-change="people-filter" data-key="skill"'})})}</div>
    ${list.length?rows(list.map(x=>row({title:esc(x.name),text:`${[esc(x.title||""),department(x.department)?esc(tr(department(x.department).title)):""].filter(Boolean).join(" · ")}${x.about?`<br>${esc(x.about)}`:""}${x.skills.length?`<br><span class="tiny">${T("Ask about","اسأل عن")}: ${x.skills.map(s=>esc(tr(skill(s)?.title||s))).join(T(", ","، "))}</span>`:""}`,mark:`<b>${esc(initials(x.name))}</b>`,end:x.email?`<a class="btn small above" href="mailto:${esc(x.email)}">${icon("mail")}${T("Email","بريد")}</a>`:""}))):empty("users",T("Nobody found","لا يوجد أحد"),T("Colleagues appear here after they switch on “Show me in the directory” in their profile.","يظهر الزملاء هنا بعد تفعيل «أظهرني في الدليل» من ملفهم الشخصي."),linkButton("/profile",T("Offer my help","أعرض مساعدتي"),{small:true}))}</div></div></div>`;
  }
};
const set=el=>{view[el.dataset.key]=el.value;return refresh({fields:false});};on({"input people-filter":set,"change people-filter":set});
