import {esc,today} from "../core/dom.mjs";
import {department,details,stage} from "../core/content.mjs";
import {on,refresh,redraw} from "../core/kit.mjs";
import {normalize} from "../core/search.mjs";
import {T,dateText,number,tr} from "../core/store.mjs";
import {request} from "../core/team.mjs";
import {stats} from "../ui/charts.mjs";
import {icon} from "../ui/icons.mjs";
import {alert,button,closeDialog,empty,field,fieldError,input,linkButton,openDialog,pageHead,searchBox,section,select,table,tabs,tag,toast} from "../ui/components.mjs";
export const teamTabs=(current,waiting)=>tabs([["/team",T("People","الأشخاص")],["/team/evidence",T("Evidence to review","أدلة للمراجعة"),...(waiting===undefined?[]:[waiting])],["/team/assign",T("Assign lessons","تكليف بدروس")]],current,T("My team","فريقي"));
const view={text:"",sort:{key:"name",dir:1}};
let people=[];
const SORT={name:p=>p.name,completed:p=>p.completed,late:p=>p.late,last:p=>p.last||"",evidence:p=>p.evidence};
export const page={
  team:true,details:true,title:()=>T("My team","فريقي"),load:()=>request("GET","/team"),
  view(p,data){
    people=data.items;const q=normalize(view.text),{key,dir}=view.sort,list=people.filter(x=>!q||normalize(`${x.name} ${x.title} ${tr(department(x.department)?.title)}`).includes(q)).sort((a,b)=>{const x=SORT[key](a),y=SORT[key](b);return (typeof x==="number"?x-y:String(x).localeCompare(String(y)))*dir;}),sum=f=>people.reduce((n,x)=>n+x[f],0),need=people.filter(x=>x.late||x.evidence||x.certificates);
    return `<div class="page">${pageHead(T("My team","فريقي"),{reports:T("Your direct reports.","من يتبعونك مباشرة."),department:T("Everyone in your department.","كل من في قسمك."),all:T("Everyone in the company.","كل من في الشركة.")}[data.scope],{actions:`${linkButton("/team/assign",T("Assign lessons","تكليف بدروس"),{variant:"primary",small:true,icon:"plus"})}${button(T("Start onboarding","ابدأ تأهيلًا"),{action:"team-onboard",small:true,icon:"footprints"})}`})}<div>${teamTabs("/team",sum("evidence"))}<div class="stack l">
    ${people.length?`${stats([[T("People","الأشخاص"),number(people.length)],[T("Open assignments","تكليفات مفتوحة"),number(sum("open"))],[T("Late","متأخر"),number(sum("late")),T("past the due date","تجاوز الموعد")],[T("Evidence waiting","أدلة تنتظر"),number(sum("evidence"))]])}
    ${need.length?section(T("Needs you this week","يحتاجك هذا الأسبوع"),`<ul class="rows">${need.slice(0,6).map(x=>`<li class="row lead"><span class="row-mark">${icon(x.evidence?"clipboard-check":x.late?"clock-alert":"award","s")}</span><div class="row-main"><a class="row-title cover" href="#${x.evidence?"/team/evidence":`/team/person/${x.id}`}">${esc(x.name)}</a><span class="row-text">${[x.evidence?T(`${number(x.evidence)} evidence to review`,`${number(x.evidence)} دليل للمراجعة`):"",x.late?T(`${number(x.late)} late lessons: ask what stands in the way`,`${number(x.late)} درس متأخر: اسأل عما يعوق`):"",x.certificates?T("certificate to confirm","شهادة تحتاج تأكيدًا"):""].filter(Boolean).join(" · ")}</span></div><div class="end">${icon("chevron-right","s")}</div></li>`).join("")}</ul>`):""}
    ${section(T("People","الأشخاص"),`<div class="filters">${searchBox({id:"tm-q",label:T("Search a name or department","ابحث باسم أو قسم"),value:view.text,attrs:'data-input="team-search"'})}</div>${table({caption:T("Team members","أعضاء الفريق"),items:list,sort:{...view.sort,action:"team-sort"},columns:[[T("Name","الاسم"),x=>`<a href="#/team/person/${x.id}">${esc(x.name)}</a><br><span class="tiny muted" style="font-weight:400">${esc(x.title||tr(stage(x.stage)?.title)||"")}</span>`,{sort:"name"}],...(data.scope==="reports"?[]:[[T("Department","القسم"),x=>esc(tr(department(x.department)?.title)||"—")]]),[T("Completed","المكتمل"),x=>number(x.completed),{num:true,sort:"completed"}],[T("Open","المفتوح"),x=>number(x.open),{num:true}],[T("Late","المتأخر"),x=>x.late?tag(number(x.late),"danger"):number(0),{num:true,sort:"late"}],[T("Evidence","الأدلة"),x=>x.evidence?tag(number(x.evidence),"info"):"–",{num:true,sort:"evidence"}],[T("Last activity","آخر نشاط"),x=>dateText(x.last,{day:"numeric",month:"short"}),{sort:"last"}],["",x=>[x.onboarding?tag(T("Onboarding","تأهيل"),"info"):"",x.plan?tag(T("Plan shared","خطة مشتركة"),"line"):""].join(" ")]]})}`)}
    ${alert("",T("Read these numbers with care","اقرأ هذه الأرقام بحذر"),T("They show learning activity, not performance. Private notes, reflections, self-ratings and the text of applications are not visible to you. Do not use this page to decide pay, promotion or dismissal.","تعرض نشاط التعلم وليس الأداء. الملاحظات والتأملات والتقييم الذاتي ونصوص التطبيقات لا تظهر لك. لا تستخدم هذه الصفحة لقرارات الأجر أو الترقية أو إنهاء العمل."))}`
    :empty("users",T("Nobody is linked to you yet","لا يوجد من يتبعك بعد"),T("HR or your administrator sets the manager of each person in Administration.","تحدد الموارد البشرية أو مسؤول النظام مدير كل شخص من الإدارة."))}</div></div></div>`;
  }
};
const val=id=>document.getElementById(id)?.value||"";
on({
  "input team-search":el=>{view.text=el.value;return redraw({fields:false});},"click team-sort":el=>{const key=el.dataset.value;view.sort={key,dir:view.sort.key===key?-view.sort.dir:key==="name"?1:-1};return redraw();},
  "click team-onboard":async()=>{
    const {mentors}=await request("GET","/mentoring").catch(()=>({mentors:[]}));
    openDialog({title:T("Start onboarding","ابدأ تأهيلًا"),body:`<form class="form" id="onb-form" data-form="team-onboard" novalidate>${field({id:"on-person",label:T("New colleague","الزميل الجديد"),control:select({id:"on-person",options:[["",T("Choose…","اختر…")],...people.map(p=>[p.id,esc(p.name)])]})})}${field({id:"on-journey",label:T("Journey","الرحلة"),control:select({id:"on-journey",options:details.journeys.map(j=>[j.id,esc(tr(j.title))])})})}<div class="form-grid">${field({id:"on-start",label:T("First day","أول يوم"),control:input({id:"on-start",type:"date",value:today()})})}${field({id:"on-mentor",label:T("Mentor","المرشد"),optional:true,control:select({id:"on-mentor",options:[["",T("Later","لاحقًا")],...mentors.map(m=>[m.id,esc(m.name)])]})})}</div></form>`,foot:`<button class="btn primary" type="submit" form="onb-form">${T("Start","ابدأ")}</button>`});
  },
  "submit team-onboard":async()=>{if(!fieldError("on-person",val("on-person")?"":T("Choose a person.","اختر شخصًا.")))return;await request("POST","/onboarding",{userId:val("on-person"),journey:val("on-journey"),start:val("on-start"),mentorId:val("on-mentor")});closeDialog();toast(T("Onboarding started. All of them got a notice.","بدأ التأهيل ووصل إشعار للجميع."));return refresh();}
});
