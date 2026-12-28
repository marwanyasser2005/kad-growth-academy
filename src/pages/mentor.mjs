// KAD Mentor. Everything on this page works without an AI service: rehearsals, a look at an email, a lesson in four steps,
// a plan for a coaching talk, the next role and the next lesson with their reasons, and a search with sources.
import {catalog,details,lessonCard,loadLesson,skill} from "../core/content.mjs";
import {esc} from "../core/dom.mjs";
import {readDraft} from "../core/drafts.mjs";
import {priorities,readIdp,standing} from "../core/idp.mjs";
import {on,redraw} from "../core/kit.mjs";
import {SITUATIONS,checkEmail,coachingPlan,intent,needsPerson} from "../core/mentor.mjs";
import {T,myDepartment,myStage,number,recommendations,state,statuses,tr} from "../core/store.mjs";
import {can,request,signedIn,team} from "../core/team.mjs";
import {pointList,riskNote,ruleNote,sourceTag} from "../ui/check-list.mjs";
import {icon} from "../ui/icons.mjs";
import {alert,button,copyText,field,linkButton,pageHead,row,rows,section,select,tabs,tag,textarea,ticks,toast} from "../ui/components.mjs";
import {findAll,noteText,typeInfo} from "../ui/finder.mjs";
import {lessonRow,reasonText} from "../ui/learning.mjs";
import {richText} from "../ui/rich.mjs";
import {aiError,confirmRisks} from "./ai.mjs";
export const KINDS=()=>({client:[T("Client meeting","اجتماع عميل"),"handshake"],feedback:[T("Difficult feedback","ملاحظة صعبة"),"message-square-heart"],negotiation:[T("Negotiation","تفاوض"),"scale"],objection:[T("Objections","اعتراضات"),"messages-square"]});
const TABS=()=>[["/mentor",T("Ask and rehearse","اسأل وتدرّب")],["/mentor?tab=email",T("Email check","مراجعة بريد")],["/mentor?tab=explain",T("Explain a lesson","اشرح درسًا")],["/mentor?tab=growth",T("My next step","خطوتي التالية")],["/mentor?tab=coach",T("Prepare a coaching talk","حضّر لقاء إرشاد")]];
// Texts of this page live in memory only.
let answer=null,question="",busy=false,email="",lesson=null,step=0,plan=null,mine=0;
export const page={
  details:true,title:()=>"KAD Mentor",
  async load(p,q){const id=q.get("lesson");if(q.get("tab")==="explain"&&id&&id!==lesson?.id&&lessonCard(id)){lesson=await loadLesson(id);step=0;}return null;},
  view(p,d,q){
    const tab=q.get("tab")||"";
    return `<div class="page">${pageHead("KAD Mentor",T("Practise, prepare and find the next step. It works with fixed rules and the content of the academy, without artificial intelligence.","تدرّب وحضّر واعرف خطوتك التالية. يعمل بقواعد ثابتة ومحتوى الأكاديمية ودون ذكاء اصطناعي."))}<div>${tabs(TABS(),`/mentor${tab?`?tab=${tab}`:""}`,"KAD Mentor")}<div class="stack l">${({email:emailView,explain:explainView,growth:growthView,coach:coachView}[tab]||home)()}</div></div></div>`;
  },
  leave(){answer=null;question="";busy=false;email="";lesson=null;step=0;plan=null;mine++;}
};
function home(){
  return `<form class="stack s" data-form="me-ask">${field({id:"me-q",label:T("What do you need?","ماذا تحتاج؟"),hint:T("For example: prepare a client meeting, what is an RFI, what should I learn next","مثل: حضّر اجتماع عميل، ما هو RFI، ماذا أتعلم بعد ذلك"),control:`<div class="ask-row"><input class="input" id="me-q" maxlength="400" value="${esc(question)}" aria-describedby="me-q-hint">${button(T("Ask","اسأل"),{type:"submit",variant:"primary",icon:"search"})}</div>`})}</form>
  <div id="me-answer" aria-live="polite" tabindex="-1">${busy?`<p class="soft" role="status">${T("Looking…","جارٍ البحث…")}</p>`:answer?answerView():""}</div>
  ${Object.entries(KINDS()).map(([k,[title,name]])=>section(title,rows(details.talks.filter(t=>t.kind===k).map(t=>{const last=(readDraft(`talk:${t.id}`,{runs:[]}).runs||[]).at(-1);return row({path:`/mentor/talk/${t.id}`,title:esc(tr(t.title)),text:esc(tr(t.scene)),mark:icon(name,"s"),end:last?tag(`${number(last.found)} / ${number(last.total)}`,"line"):icon("chevron-right","s")});})))).join("")}
  <p class="hint">${T("Longer practice with decisions and effects stands under Case studies and Simulations.","التدريب الأطول بقرارات وآثار موجود في الحالات الهندسية والمحاكاة.")} <a href="#/cases">${T("Case studies","الحالات الهندسية")}</a> · <a href="#/practice">${T("Simulations","المحاكاة")}</a></p>`;
}
const PERSON=()=>({structure:[T("A responsible engineer decides this","يقرر ذلك مهندس مسؤول"),T("Nothing on this platform may confirm that a structure is safe. Stop the work at this place if you see a danger, and call the responsible structural engineer.","لا يجوز لأي شيء في هذه المنصة أن يؤكد سلامة منشأ. أوقف العمل في هذا المكان إذا رأيت خطرًا واتصل بالمهندس الإنشائي المسؤول.")],people:[T("People decide about people","قرارات الأشخاص يتخذها أشخاص"),T("Promotion, pay, dismissal and penalties belong to the manager and HR in the proper process. Mentor gives no advice about a single person.","الترقية والأجر والفصل والجزاء من اختصاص المدير والموارد البشرية وفق الإجراء السليم. ولا يقدم Mentor رأيًا في شخص بعينه.")],contract:[T("This needs the contract or legal team","يحتاج ذلك فريق العقود أو الشؤون القانونية"),T("Mentor can show you general lessons about contracts, but no answer for a real one.","يستطيع Mentor عرض دروس عامة عن العقود لا إجابة عن عقد حقيقي.")]});
const TO={email:"/mentor?tab=email",coach:"/mentor?tab=coach",career:"/career",next:"/mentor?tab=growth"};
function answerView(){
  const a=answer,person=a.person&&PERSON()[a.person],go=a.go&&TO[a.go],label=a.go&&{email:T("Open the email check","افتح مراجعة البريد"),coach:T("Prepare the talk","حضّر اللقاء"),career:T("Open career paths","افتح المسارات المهنية"),next:T("Show my next step","اعرض خطوتي التالية")}[a.go];
  return `<section class="card stack">${person?alert("warn",...person):""}${a.go==="talk"?`<p>${T("Choose one of the conversations below and answer in your own words.","اختر إحدى المحادثات بالأسفل وأجب بكلماتك.")}</p>`:go?`<div>${linkButton(go,label,{variant:"primary"})}</div>`:""}
  ${a.text?`<div class="stack s">${sourceTag("ai")}<div class="rich" dir="auto">${richText(a.text)}</div><p class="tiny muted">${T("Written from the numbered sources below. Read them before you rely on it.","كُتبت من المصادر المرقمة بالأسفل. اقرأها قبل الاعتماد عليها.")}</p><div>${button(T("Report a problem","أبلغ عن مشكلة"),{action:"me-report",small:true,variant:"quiet",icon:"flag"})}</div></div>`:""}
  ${a.reason?`<p class="small">${{nothing:T("Nothing in the academy or the company knowledge answers this, so nothing was sent to the AI service.","لا يوجد في الأكاديمية أو معرفة الشركة ما يجيب عن هذا، لذلك لم يُرسل شيء إلى خدمة الذكاء الاصطناعي."),unapproved:T("The sources below are not approved by KAD or their review date has passed, so nothing was sent to the AI service. Read them yourself and check with the owner.","المصادر بالأسفل لم تعتمدها كاد أو مر موعد مراجعتها، لذلك لم يُرسل شيء إلى خدمة الذكاء الاصطناعي. اقرأها بنفسك وراجع المسؤول عنها."),person:T("Nothing was sent to the AI service.","لم يُرسل شيء إلى خدمة الذكاء الاصطناعي."),uncited:T("The service gave no answer that names its sources, so it is not shown.","لم تقدم الخدمة إجابة تذكر مصادرها، لذلك لا تُعرض.")}[a.reason]||T("The AI service could not answer now. The sources below still help.","تعذر على خدمة الذكاء الاصطناعي الإجابة الآن. وما زالت المصادر بالأسفل مفيدة.")}</p>`:""}
  ${a.sources.length?`<h2 style="font-size:var(--t-card)">${T("Sources","المصادر")}</h2><ol class="source-list">${a.sources.map(s=>`<li><a href="#${s.path}">${esc(s.title)}</a>${s.section?` · ${esc(s.section)}`:""}<br><span class="small">${esc(s.text.slice(0,220))}${s.text.length>220?"…":""}</span><br><span class="tiny muted">${s.kind?`${{article:T("Company article","مقال من الشركة"),document:T("Company document","مستند من الشركة"),lesson:T("Lesson","درس")}[s.kind]} · ${T("version","إصدار")} <bdi>${esc(String(s.version))}</bdi>${s.date?` · <bdi>${s.date}</bdi>`:""} · ${s.due?T("review date passed","مر موعد مراجعته"):s.approved?T("approved by KAD","معتمد من كاد"):T("not reviewed by KAD yet","لم تراجعه كاد بعد")}`:s.label}</span></li>`).join("")}</ol>`:person||a.go?"":`<p>${T("Nothing found. Try another word, or ask a colleague who knows the topic.","لا توجد نتائج. جرّب كلمة أخرى أو اسأل زميلًا يعرف الموضوع.")}</p>`}
  ${a.ai&&!a.text&&!a.reason&&!person&&a.sources.length?`<div class="ai-offer">${button(T("Let the AI service answer from these sources","اطلب من خدمة الذكاء الاصطناعي الإجابة من هذه المصادر"),{action:"me-ai",icon:"sparkles",small:true})}<p class="tiny muted">${T("Sends your question and the approved passages to the service that your company connected. Email addresses, phone numbers and passwords are taken out first.","يُرسل سؤالك والمقاطع المعتمدة إلى الخدمة التي ربطتها شركتك. وتُحذف قبل ذلك عناوين البريد وأرقام الهاتف وكلمات المرور.")}</p></div>`:""}</section>`;
}
function emailView(){
  const r=checkEmail(email);
  return `<p class="soft">${T("Paste a draft or write one. The check runs in this browser and sends nothing.","الصق مسودة أو اكتبها. تعمل المراجعة في هذا المتصفح ولا ترسل شيئًا.")}</p><div class="split"><div>${field({id:"me-mail",label:T("Your email","بريدك"),control:textarea({id:"me-mail",value:email,rows:12,max:6000,attrs:'data-input="me-mail" dir="auto"'})})}</div><div id="me-mail-out" aria-live="polite">${mailResult(r)}</div></div>
  <p class="small"><a href="#/knowledge/shelf/email">${T("Samples in the email library","عينات في مكتبة البريد")}</a> · <a href="#/lesson/soft-email">${esc(tr(lessonCard("soft-email").title))}</a></p>`;
}
const mailResult=r=>r.empty?`<p class="soft">${T("The result appears here while you type.","تظهر النتيجة هنا أثناء الكتابة.")}</p>`:`<section class="card stack">${riskNote(r.risks)}${ruleNote(r.points.filter(p=>p.ok).length,r.points.length)}${pointList(r.points)}${r.vague.length?`<p class="small">${T("Say it more exactly","قلها بدقة أكبر")}: <b>${r.vague.map(esc).join(T(", ","، "))}</b></p>`:""}<p class="tiny muted">${T(`Words: ${number(r.words)}`,`عدد الكلمات: ${number(r.words)}`)}</p></section>`;
const STEPS=()=>[T("In one breath","باختصار شديد"),T("Why it matters","لماذا يهم"),T("Weak and strong","ضعيف وقوي"),T("Your turn","دورك")];
function explainView(){
  const l=lesson,x=l&&[()=>ticks(l.take),()=>`<p class="prose">${esc(tr(l.why))}</p>`,()=>`<div class="sample bad"><p><b>${T("Weak","ضعيف")}:</b> ${esc(tr(l.weak))}</p></div><div class="sample good"><p><b>${T("Strong","قوي")}:</b> ${esc(tr(l.strong))}</p></div><p>${esc(tr(l.diff))}</p>`,()=>`<p class="prose">${esc(tr(l.apply))}</p>`][step]();
  return `${field({id:"me-lesson",label:T("Which lesson?","أي درس؟"),control:select({id:"me-lesson",value:l?.id||"",options:[["",T("Choose a lesson","اختر درسًا")],...catalog.lessons.map(c=>[c.id,esc(tr(c.title))])],attrs:'data-change="me-lesson"'})})}
  ${l?`<section class="card stack" aria-live="polite"><p class="tiny muted">${T(`Step ${number(step+1)} of ${number(4)}`,`الخطوة ${number(step+1)} من ${number(4)}`)}</p><h2 id="me-step" tabindex="-1">${STEPS()[step]}</h2>${x}<div class="actions">${step<3?button(STEPS()[step+1],{action:"me-step",variant:"primary",icon:"arrow-right",attrs:`data-value="${step+1}"`}):linkButton(`/play/${l.id}`,T("Open the whole lesson","افتح الدرس كاملًا"),{variant:"primary",icon:"play"})}${step?button(T("Back","رجوع"),{action:"me-step",variant:"quiet",attrs:`data-value="${step-1}"`}):""}</div></section>`:`<p class="soft">${T("Mentor goes through it in four short steps, with the words of the lesson.","يمر بك Mentor على الدرس في أربع خطوات قصيرة بكلمات الدرس نفسه.")}</p>`}`;
}
function growthView(){
  const list=recommendations().slice(0,4),now=myStage(),next=catalog.stages.filter(s=>!s.hidden&&Number(s.rank)>Number(now?.rank||0)).sort((a,b)=>a.rank-b.rank)[0],idp=readIdp(),open=priorities(Object.values(statuses()).map(s=>standing(s,idp.adjust)),myDepartment()).slice(0,3),path=details.careers.find(c=>c.id===state.plan.career)||details.careers[0],role=next&&path.roles.find(r=>r.stage===next.id);
  return `${now?"":alert("",T("Tell the academy your department and stage first","أخبر الأكاديمية أولًا بقسمك ومرحلتك"),T("Then the reasons fit you.","عندها تناسبك الأسباب."),{actions:linkButton("/profile",T("Open my profile","افتح ملفي"),{small:true})})}
  ${section(T("Next lessons, and why","الدروس التالية ولماذا"),rows(list.map(i=>lessonRow(i.lesson.id,{reason:reasonText(i.reasons,3)}))),{text:T("The order follows fixed points: required work first, then gaps, department, stage and interests. You may ignore it.","الترتيب بنقاط ثابتة: المطلوب أولًا ثم الفجوات والقسم والمرحلة والاهتمامات. ولك أن تتجاهله.")})}
  ${next?section(T("One stage ahead","المرحلة التالية"),`<div class="card stack"><h3>${esc(tr(role?.title||next.title))}</h3><p class="soft">${esc(tr(role?.note||next.summary))}</p>${role?.experience?.length?`<p><b>${T("Experience that helps","خبرات تفيد")}:</b></p>${ticks(role.experience)}`:""}${open.length?`<p><b>${T("Talk with your manager about","تحدث مع مديرك عن")}:</b> ${open.map(s=>`${esc(tr(skill(s.skill)?.title))} (${s.now===null?T("not assessed yet","لم تُقيَّم بعد"):`${number(s.now)} ← ${number(s.target)}`.replace("←",T("to","إلى"))})`).join(T(", ","، "))}</p>`:""}<div class="actions">${linkButton("/plan/idp",T("My development plan","خطة تطويري"),{variant:"primary",small:true})}${linkButton("/career",T("All career paths","كل المسارات المهنية"),{small:true})}</div></div>`,{text:T("A common path in design offices. It is not a KAD grade and promises no promotion.","مسار شائع في مكاتب التصميم. وليس درجة في كاد ولا يعد بترقية.")}):""}`;
}
function coachView(){
  const ids=catalog.skills;
  return `<p class="soft">${T("Fifteen minutes with one person. Write no name here: the plan needs none.","خمس عشرة دقيقة مع شخص واحد. لا تكتب اسمًا هنا فالخطة لا تحتاجه.")}</p><form class="filters" data-form="me-coach">${field({id:"me-sit",label:T("Situation","الموقف"),control:select({id:"me-sit",value:plan?.situation||"newrole",options:Object.entries(SITUATIONS).map(([k,s])=>[k,tr(s.title)])})})}${field({id:"me-skill",label:T("Skill in focus","المهارة محل التركيز"),control:select({id:"me-skill",value:plan?.skill||ids[0].id,options:ids.map(s=>[s.id,esc(tr(s.title))])})})}${button(T("Prepare","حضّر"),{type:"submit",variant:"primary"})}</form>
  ${plan?`<section class="card stack" id="me-plan" tabindex="-1"><h2>${T("Your fifteen minutes","دقائقك الخمس عشرة")}</h2><ol class="agenda">${plan.parts.map(p=>`<li><b>${T(`${number(p.minutes)} min`,`${number(p.minutes)} د`)}</b><span><b>${esc(tr(p.title))}</b><ul>${p.items.map(i=>`<li>${esc(tr(i))}</li>`).join("")}</ul></span></li>`).join("")}</ol><div class="actions">${button(T("Copy","نسخ"),{action:"me-copy-plan",icon:"copy",small:true})}${button(T("Print","طباعة"),{action:"print",icon:"printer",small:true,variant:"quiet"})}${can("team")?linkButton("/team",T("Open my team","افتح فريقي"),{small:true,variant:"quiet"}):""}</div><p class="tiny muted">${T("What you agree on belongs in the plan of the person, together with them. Mentor keeps nothing.","ما تتفقان عليه مكانه خطة الشخص وبمشاركته. ولا يحفظ Mentor شيئًا.")}</p></section>`:""}
  ${section(T("Read before","اقرأ قبلها"),rows([lessonRow("lead-coach",{showAcademy:true})]))}`;
}
// Without a server the search runs in the browser over the public content. With one it also covers company knowledge.
async function look(text,ai=false){
  const go=intent(text),person=needsPerson(text);if(signedIn()&&!team.offline)try{const r=await request("POST","/mentor/ask",{question:text,language:state.language,ai});return {go,person:r.person||person,sources:r.sources,text:r.answer,reason:r.reason,ai:r.ai};}catch(error){if(ai)throw error;if(!["OFFLINE","UNAVAILABLE"].includes(error.code))throw error;}
  const found=(await findAll(text,{limit:6})).slice(0,6);return {go,person,reason:"",text:"",ai:false,sources:found.map(d=>({path:d.path,title:tr(d.title),text:noteText(d),label:typeInfo(d.type).label,section:""}))};
}
async function ask(ai){
  const run=++mine;busy=true;await redraw({fields:false});try{const a=await look(question,ai);if(run!==mine)return;answer=a;}catch(error){if(run!==mine)return;aiError(error);}busy=false;return redraw({fields:false,focus:"#me-answer"});
}
on({
  "submit me-ask":()=>{question=document.getElementById("me-q").value.trim();if(question.length<3)return;return ask(false);},
  "click me-ai":async()=>{if(!await confirmRisks(question))return;return ask(true);},
  "click me-report":async()=>{await request("POST","/feedback",{kind:"ai",text:`${T("Question","السؤال")}: ${question}\n\n${answer.text}`.slice(0,4000)});toast(T("Reported to the administrator.","أُبلغ مسؤول النظام."));},
  "input me-mail":el=>{email=el.value;document.getElementById("me-mail-out").innerHTML=mailResult(checkEmail(email));},
  "change me-lesson":el=>{location.hash=`#/mentor?tab=explain${el.value?`&lesson=${el.value}`:""}`;},
  "click me-step":el=>{step=Number(el.dataset.value);return redraw({focus:"#me-step"});},
  "submit me-coach":()=>{const situation=document.getElementById("me-sit").value,id=document.getElementById("me-skill").value,s=skill(id);plan={situation,skill:id,parts:coachingPlan({situation,skill:s.title,behaviors:details.skills[id]?.behaviors||s.behaviors||[]})};return redraw({focus:"#me-plan"});},
  "click me-copy-plan":()=>copyText(plan.parts.map(p=>`${tr(p.title)} (${p.minutes})\n${p.items.map(i=>`- ${tr(i)}`).join("\n")}`).join("\n\n"))
});
