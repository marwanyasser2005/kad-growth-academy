import {esc} from "../core/dom.mjs";
import {academy,academyLessons,catalog,details,lessonCard,simulationCard} from "../core/content.mjs";
import {on,refresh} from "../core/kit.mjs";
import {findRisks} from "../core/prompt-check.mjs";
import {T,nLessons,number,persist,state,tr} from "../core/store.mjs";
import {can,feature,request,signedIn} from "../core/team.mjs";
import {icon} from "../ui/icons.mjs";
import {alert,button,confirmDialog,copyText,field,pageHead,row,rows,section,select,tag,textarea,toast} from "../ui/components.mjs";
import {richText} from "../ui/rich.mjs";
import {aiTabs} from "./prompts.mjs";

export const TOOLS=()=>[
  ["assistant","message-square-text",T("Assistant","المساعد"),T("Draft, rewrite or think through a work task.","صياغة أو إعادة كتابة أو تفكير في مهمة عمل."),T("Describe the task, the facts and the form you need.","صف المهمة والحقائق والشكل المطلوب.")],
  ["coach","graduation-cap",T("Learning coach","مدرب التعلم"),T("Explains a lesson and asks you questions. It does not give test answers.","يشرح درسًا ويسألك. ولا يعطي إجابات الاختبارات."),T("What is unclear, or what do you want to try?","ما غير الواضح؟ أو ماذا تريد أن تجرب؟")],
  ["improve","wand-sparkles",T("Prompt improver","محسّن الأوامر"),T("Shows what is missing in your prompt and suggests a better one.","يوضح ما ينقص أمرك ويقترح صيغة أفضل."),T("Paste the prompt that you want to improve.","الصق الأمر الذي تريد تحسينه.")],
  ["roleplay","messages-square",T("Conversation practice","تدرّب على محادثة"),T("Plays the client, contractor or colleague, then gives feedback.","يلعب دور العميل أو المقاول أو الزميل ثم يعطيك ملاحظات."),T("Describe the situation and who the tool should play.","صف الموقف ومن ستلعب الأداة دوره.")],
  ["summarize","scroll-text",T("Summary","التلخيص"),T("Shortens a text that you paste and lists open questions.","يختصر نصًا تلصقه ويذكر الأسئلة المفتوحة."),T("Paste the text and say who will read the summary.","الصق النص واذكر من سيقرأ الملخص.")],
  ["quiz","list-checks",T("Practice questions","أسئلة تدريب"),T("Writes draft questions from your notes. A person must review them.","يكتب مسودة أسئلة من ملاحظاتك، ويجب أن يراجعها شخص."),T("Paste your notes or a topic.","الصق ملاحظاتك أو اكتب موضوعًا.")]
];
// Conversations live in memory only. They are gone when the page is left or reloaded.
const talks=new Map();let info=null,halt=null,busy=false,visit=0,current="assistant",context={};
const talk=()=>talks.get(current)||talks.set(current,[]).get(current);
const rules=()=>section(T("What may I paste?","ماذا يمكنني أن ألصق؟"),`<div class="rows">${[["circle-check","ok",T("Public","عام"),T("Published texts, general questions, invented examples. Fine in any tool that the company allows.","نصوص منشورة وأسئلة عامة وأمثلة مخترعة. مناسبة لأي أداة تسمح بها الشركة.")],["triangle-alert","warn",T("Internal","داخلي"),T("Procedures, drafts, notes without names. Only in a tool that the company approved.","إجراءات ومسودات وملاحظات دون أسماء. فقط في أداة معتمدة من الشركة.")],["lock","danger",T("Confidential","سري"),T("Client names, prices, drawings, contracts, personal data. Only with an approved tool and clear permission. If unsure, do not paste.","أسماء العملاء والأسعار والرسومات والعقود والبيانات الشخصية. فقط بأداة معتمدة وإذن واضح. وإذا شككت فلا تلصق.")]].map(([i,t,a,b])=>`<div class="row lead"><span class="row-mark" style="color:var(--${t});background:var(--${t}-soft)">${icon(i,"s")}</span><div class="row-main"><span class="row-title">${a}</span><span class="row-text">${b}</span></div></div>`).join("")}</div>`);
export const page={
  details:true,title:()=>T("AI workspace","مساحة الذكاء الاصطناعي"),
  async load(p,query){context={sim:query.get("sim")||"",lesson:query.get("lesson")||""};current=TOOLS().some(([id])=>id===query.get("tool"))?query.get("tool"):"assistant";info=signedIn()&&feature("ai")?await request("GET","/ai").catch(()=>null):null;return info;},
  view(p,status){
    const head=`${pageHead(T("AI workspace","مساحة الذكاء الاصطناعي"),T("Use AI for drafts and ideas. You check the result and stay responsible for it.","استخدم الذكاء الاصطناعي للمسودات والأفكار، وراجع أنت النتيجة وتبقى مسؤولًا عنها."),{help:"ai-data"})}<div>${aiTabs("/ai")}`;
    const works=section(T("Works now, without an AI service","يعمل الآن دون خدمة ذكاء اصطناعي"),rows([
      row({path:"/ai/prompts",title:T("Prompt library","مكتبة الأوامر"),text:T(`${number(details.prompts.length)} texts for real tasks. Copy them into the tool that your company allows.`,`${number(details.prompts.length)} نصًا لمهام حقيقية. انسخها إلى الأداة التي تسمح بها شركتك.`),mark:icon("library","s"),end:icon("chevron-right","s")}),
      row({path:"/ai/checker",title:T("Prompt checker","مدقق الأوامر"),text:T("Finds missing parts and data that should not leave the company.","يكتشف الأجزاء الناقصة والبيانات التي يجب ألا تخرج من الشركة."),mark:icon("search-check","s"),end:icon("chevron-right","s")}),
      ...catalog.simulations.filter(s=>s.group==="ai").slice(0,2).map(s=>row({path:`/practice/sim/${s.id}`,title:esc(tr(s.title)),text:esc(tr(s.summary)),mark:icon("flask-conical","s"),end:icon("chevron-right","s")})),
      row({path:"/academies/ai",title:T("AI essentials","أساسيات الذكاء الاصطناعي"),text:`${nLessons(academyLessons(academy("ai")).length)}. ${T("No technical background needed.","دون حاجة إلى خلفية تقنية.")}`,mark:icon("graduation-cap","s"),end:icon("chevron-right","s")})]));
    if(!status?.enabled)return `<div class="page">${head}<div class="stack l">${alert("",T("No AI service is connected","لا توجد خدمة ذكاء اصطناعي متصلة"),signedIn()?T("Your administrator can connect an approved provider. Until then nothing you write here is sent anywhere.","يستطيع مسؤول النظام ربط مزود معتمد. وحتى ذلك الحين لا يُرسل أي شيء تكتبه هنا."):T("An AI service needs Team mode and a provider that the company has approved. Nothing you write here is sent anywhere.","تحتاج خدمة الذكاء الاصطناعي إلى وضع الفريق ومزود اعتمدته الشركة. ولا يُرسل أي شيء تكتبه هنا."))}
      ${works}${rules()}${section(T("Available after connection","يتاح بعد الربط"),`<ul class="rows">${TOOLS().map(([,name,title,text])=>`<li class="row lead"><span class="row-mark">${icon(name,"s")}</span><div class="row-main"><span class="row-title">${title}</span><span class="row-text">${text}</span></div><div class="end">${tag(T("Not connected","غير متصل"),"line")}</div></li>`).join("")}</ul>`)}</div></div></div>`;
    const [id,,title,text,hint]=TOOLS().find(([x])=>x===current),list=talk(),left=status.limit-status.used,sim=context.sim&&simulationCard(context.sim),lesson=context.lesson&&lessonCard(context.lesson);
    return `<div class="page">${head}<div class="split"><div class="stack l">
    <div class="chips" role="group" aria-label="${T("Tools","الأدوات")}">${TOOLS().filter(([x])=>status.tools.includes(x)).map(([x,,t])=>`<a class="chip" href="#/ai?tool=${x}"${x===id?' aria-current="page"':""}>${t}</a>`).join("")}</div>
    <section class="stack"><h2>${title}</h2><p class="soft">${text}${sim?` <b>${esc(tr(sim.title))}</b>`:""}</p>
    ${id==="coach"?field({id:"ai-lesson",label:T("Lesson","الدرس"),control:select({id:"ai-lesson",value:lesson?.id||"",options:[["",T("No lesson, general question","دون درس، سؤال عام")],...catalog.lessons.map(l=>[l.id,esc(tr(l.title))])],attrs:'data-change="ai-lesson"'})}):""}
    <div class="talk" id="talk" aria-live="polite">${list.map(messageMarkup).join("")}${busy?`<p class="soft" role="status">${T("Writing…","جارٍ الكتابة…")} ${button(T("Stop","إيقاف"),{action:"ai-stop",small:true,variant:"quiet",icon:"x"})}</p>`:""}</div>
    <form class="stack" data-form="ai-send">${field({id:"ai-text",label:list.length?T("Your next message","رسالتك التالية"):hint,control:textarea({id:"ai-text",value:state.drafts[`ai:${id}`]||"",rows:list.length?4:8,max:12000,attrs:'data-input="ai-draft"'})})}<div class="actions">${button(T("Send","إرسال"),{type:"submit",variant:"primary",icon:"send",attrs:busy||left<=0?"disabled":""})}${list.length?button(T("New conversation","محادثة جديدة"),{action:"ai-reset",variant:"quiet"}):""}<span class="count">${T(`${number(Math.max(0,left))} of ${number(status.limit)} requests left today`,`المتبقي اليوم ${number(Math.max(0,left))} من ${number(status.limit)} طلبًا`)}</span></div></form></section></div>
    <aside class="stack l"><section class="card stack"><h2 style="font-size:var(--t-card)">${T("Where your text goes","إلى أين يذهب نصك")}</h2><p class="small soft">${T(`Your message is sent to ${esc(status.label)}, which your company connected. The academy stores only the time, the tool and the size of the request, not the text. This conversation disappears when you leave the page.`,`تُرسل رسالتك إلى ${esc(status.label)} الذي ربطته شركتك. وتحفظ الأكاديمية وقت الطلب والأداة والحجم فقط وليس النص. وتختفي هذه المحادثة عند مغادرة الصفحة.`)}</p>${status.notice?`<p class="small">${esc(tr(status.notice))}</p>`:""}</section>
    <section class="card stack"><h2 style="font-size:var(--t-card)">${T("AI must not decide","ما لا يقرره الذكاء الاصطناعي")}</h2><p class="small soft">${T("Calculations, code compliance, structural safety, approvals, contracts and decisions about people always need a responsible person.","الحسابات والمطابقة للأكواد والسلامة الإنشائية والاعتمادات والعقود وقرارات الأشخاص تحتاج دائمًا إلى شخص مسؤول.")}</p></section></aside></div>
    <div class="stack l" style="margin-block-start:var(--s8)">${rules()}</div></div></div>`;
  },
  leave(){visit++;halt?.abort();talks.clear();busy=false;}
};
const messageMarkup=(m,i)=>m.role==="user"?`<div class="msg me"><p class="pre">${esc(m.text)}</p></div>`:`<div class="msg ai"><span class="who">${icon("sparkles","s")} ${T("AI answer. Check it before you use it.","إجابة ذكاء اصطناعي. راجعها قبل استخدامها.")}</span><div class="rich" dir="auto">${richText(m.text)}</div><div class="actions">${button(T("Copy","نسخ"),{action:"ai-copy",small:true,variant:"quiet",icon:"copy",attrs:`data-value="${i}"`})}${button(T("Report a problem","أبلغ عن مشكلة"),{action:"ai-report",small:true,variant:"quiet",icon:"flag",attrs:`data-value="${i}"`})}</div></div>`;
// A last look at the text before it leaves the browser.
export async function confirmRisks(text){
  const risks=findRisks(text);if(!risks.length)return true;
  return confirmDialog({title:T("Check your text first","راجع نصك أولًا"),text:`${T("It seems to contain","يبدو أنه يحتوي على")} ${risks.map(r=>`${esc(tr(r.title))} (<bdi>${esc(r.sample)}</bdi>)`).join(T(", ","، "))}. ${T("Send it only if this is allowed for the connected service.","أرسله فقط إذا كان ذلك مسموحًا للخدمة المتصلة.")}`,confirm:T("Send anyway","إرسال على أي حال"),cancel:T("Edit text","عدّل النص"),danger:true});
}
export function aiError(error){
  const text={AI_LIMIT:T("You have used today’s requests. They are renewed tomorrow.","استخدمت طلبات اليوم، وتتجدد غدًا."),AI_BUDGET:T("The company has used its AI budget for this month. Everything else keeps working.","استُهلكت ميزانية الشركة للذكاء الاصطناعي هذا الشهر. وكل ما عدا ذلك يعمل."),AI_BUSY:T("The AI service is busy. Wait a moment and try again. Your text is still here.","خدمة الذكاء الاصطناعي مشغولة. انتظر قليلًا وحاول مرة أخرى. نصك ما زال هنا."),AI_TIMEOUT:T("The AI service took too long. Your text is still here.","استغرقت الخدمة وقتًا طويلًا. نصك ما زال هنا."),AI_REFUSED:T("The service did not answer this request. Rephrase it or do this task without AI.","لم تُجب الخدمة عن هذا الطلب. أعد صياغته أو نفّذ المهمة دون ذكاء اصطناعي."),AI_OFF:T("The AI service is switched off.","خدمة الذكاء الاصطناعي متوقفة.")}[error.code];
  toast(text||(error.code==="OFFLINE"?T("No connection. Your text is still here.","لا يوجد اتصال. نصك ما زال هنا."):T("The AI service could not answer. Your text is still here.","تعذر الحصول على إجابة. نصك ما زال هنا.")));
}
on({
  "click ai-stop":()=>halt?.abort(),
  "input ai-draft":el=>{state.drafts[`ai:${current}`]=el.value.slice(0,12000);},
  "change ai-lesson":el=>{context.lesson=el.value;},
  "submit ai-send":async()=>{
    const box=document.getElementById("ai-text"),text=box.value.trim();if(!text||busy)return;if(!await confirmRisks(text))return;
    const list=talk();list.push({role:"user",text});busy=true;halt=new AbortController();const here=visit;await refresh({fields:false});
    try{const r=await request("POST",`/ai/${current}`,{language:state.language,messages:list,lesson:context.lesson,simulation:context.sim},{signal:halt.signal});if(r.masked)toast(T("An address, number or password was taken out before sending.","حُذف عنوان أو رقم أو كلمة مرور قبل الإرسال."));list.push({role:"assistant",text:r.text});info.used=r.used;delete state.drafts[`ai:${current}`];persist();}
    catch(error){list.pop();state.drafts[`ai:${current}`]=text;if(error.code==="STOPPED")toast(T("Stopped. Your text is still here.","توقف. نصك ما زال هنا."));else aiError(error);}
    finally{if(here===visit)busy=false;}
    // The answer may arrive when the person is already on another page. That page stays as it is.
    if(here!==visit)return;return refresh({fields:false,focus:"#ai-text"});
  },
  "click ai-reset":()=>{talks.delete(current);return refresh({fields:false,focus:"#ai-text"});},
  "click ai-copy":el=>copyText(talk()[Number(el.dataset.value)].text,T("Copied. Check it before you use it.","تم النسخ. راجعه قبل استخدامه.")),
  "click ai-report":async el=>{if(!await confirmDialog({title:T("Report this answer?","الإبلاغ عن هذه الإجابة؟"),text:T("The question and the answer are sent to your administrator so that they can look into it.","يُرسل السؤال والإجابة إلى مسؤول النظام لمراجعتهما."),confirm:T("Send report","أرسل البلاغ")}))return;const i=Number(el.dataset.value),list=talk();await request("POST","/feedback",{kind:"ai",text:`${list[i-1]?.text||""}\n---\n${list[i].text}`.slice(0,4000)});toast(T("Thank you. It was sent.","شكرًا لك. تم الإرسال."));}
});
