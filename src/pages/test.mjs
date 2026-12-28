import {TESTS,answered,testId,testLessons} from "../core/assess.mjs";
import {esc} from "../core/dom.mjs";
import {academy,catalog,lessonCard} from "../core/content.mjs";
import {on,refresh} from "../core/kit.mjs";
import {startTest,submitTest,testQuestions,weakLessons} from "../core/learning.mjs";
import {T,dateText,isDone,nDays,nHours,nLessons,nMinutes,nQuestions,number,passMark,persist,rules,state,testOf,tr,gen} from "../core/store.mjs";
import {icon} from "../ui/icons.mjs";
import {alert,bar,button,confirmDialog,helpLink,linkButton,pageHead,rows,section,toast} from "../ui/components.mjs";
import {lessonRow} from "../ui/learning.mjs";
import {questionMarkup,setAnswers,startOrder} from "../ui/questions.mjs";
import {missing} from "./missing.mjs";

const finished=new Map();
function info(kind,ref){
  if(kind==="module"){const [a,m]=ref.split("."),x=academy(a),mod=x?.modules.find(i=>i.id===m);return mod&&{title:tr(mod.title),label:T("Module test","اختبار الوحدة"),back:`/academies/${a}`,parent:tr(x.title)};}
  if(kind==="final"||kind==="base"){const x=academy(ref);return x&&{title:tr(x.title),label:kind==="final"?T("Final test","الاختبار النهائي"):T("Starting check","اختبار البداية"),back:`/academies/${ref}`,parent:tr(x.title)};}
  if(kind==="review"){const [id,days]=ref.split("."),x=lessonCard(id);return x&&["7","30"].includes(days)&&{title:tr(x.title),label:T(`${days}-day review`,`مراجعة بعد ${gen(nDays(Number(days)))}`),back:`/lesson/${id}`,parent:tr(x.title)};}
  return null;
}
const ABOUT={
  module:()=>T(`It covers every lesson of the module. Questions you missed last time come back together with new ones. You need ${number(passMark())}% to pass.`,`يغطي كل دروس الوحدة. تعود الأسئلة التي أخطأت فيها آخر مرة مع أسئلة جديدة. تحتاج ${number(passMark())}% للنجاح.`),
  final:()=>T(`Twelve questions from the whole course. You need ${number(passMark())}% to pass.`,`اثنا عشر سؤالًا من الكورس كله. تحتاج ${number(passMark())}% للنجاح.`)+(rules.wait?` ${T(`Waiting time before another try, if you do not pass: ${nHours(rules.wait)}.`,`مدة الانتظار قبل محاولة أخرى إذا لم تنجح: ${nHours(rules.wait)}.`)}`:""),
  base:()=>T("It shows what you already know and what to study first. There is no pass mark, and the answers are not shown, so that the final test stays fair.","يوضح ما تعرفه بالفعل وما تدرسه أولًا. لا توجد درجة نجاح ولا تظهر الإجابات حتى يبقى الاختبار النهائي عادلًا."),
  review:()=>T("Three questions from a lesson you passed. Your completed lesson stays complete, whatever the result.","ثلاثة أسئلة من درس اجتزته. يبقى الدرس مكتملًا مهما كانت النتيجة.")
};
export const page={
  title:p=>info(p.kind,p.ref)?.label||T("Not found","غير موجود"),
  crumbs:p=>{const i=info(p.kind,p.ref);return i?[[i.parent,i.back],[i.label]]:[["—"]];},
  async load({kind,ref}){const draft=state.testDrafts[testId(kind,ref)];return draft&&!finished.has(testId(kind,ref))?{questions:await testQuestions(draft.ids)}:null;},
  view({kind,ref},data){
    const i=TESTS[kind]&&testLessons(catalog,kind,ref).length?info(kind,ref):null;if(!i)return missing();
    const id=testId(kind,ref),result=finished.get(id),past=testOf(kind,ref);
    if(result)return resultView(kind,ref,i,result,past);
    if(data?.questions.length){
      const draft=state.testDrafts[id],n=data.questions.filter(q=>answered(q,draft.answers[q.id])).length;
      return `<div class="page read">${pageHead(esc(i.title),"",{above:`<span class="block-code" style="padding:0">${i.label}</span>`})}<form class="quiz" data-form="test" data-kind="${kind}" data-ref="${esc(ref)}" novalidate>${data.questions.map((q,x)=>questionMarkup(q,x,{answer:draft.answers[q.id],seed:draft.seed,scope:"test"})).join("")}
      <div class="sticky-foot"><div style="flex:1;max-width:16rem"><span class="tiny soft" id="test-count">${T(`${number(n)} of ${number(data.questions.length)} answered`,`أجبت عن ${number(n)} من ${number(data.questions.length)}`)}</span>${bar(n/data.questions.length*100,T("Answered","تمت الإجابة"),{ink:true})}</div><div class="actions">${button(T("Finish","إنهاء"),{type:"submit",variant:"primary"})}</div></div></form><p class="hint">${icon("cloud-check","s")} ${T("Your answers are saved while you work. You can leave and continue later.","تُحفظ إجاباتك أثناء العمل. يمكنك المغادرة والمتابعة لاحقًا.")}</p></div>`;
    }
    const pool=testLessons(catalog,kind,ref).reduce((s,x)=>s+(lessonCard(x)?.checks||0),0),size=Math.min(TESTS[kind].count,pool),open=testLessons(catalog,kind,ref).filter(x=>!isDone(x));
    return `<div class="page read">${pageHead(esc(i.title),"",{above:`<span class="block-code" style="padding:0">${i.label}</span>`})}<div class="card stack"><p>${ABOUT[kind]()}</p>${helpLink(kind==="review"?"review-checks":"wrong-answers")}<dl class="facts"><div><dt>${T("Questions","الأسئلة")}</dt><dd>${number(size)}</dd></div><div><dt>${T("Time","الوقت")}</dt><dd>${T("about","نحو")} ${gen(nMinutes(Math.max(3,Math.round(size*.9))))}</dd></div><div><dt>${T("Best score","أفضل نتيجة")}</dt><dd>${past.attempts.length?`${number(past.best)}%`:"—"}</dd></div><div><dt>${T("Attempts","المحاولات")}</dt><dd>${number(past.attempts.length)}</dd></div></dl><div class="actions">${button(past.attempts.length?T("Start again","ابدأ من جديد"):T("Start","ابدأ"),{action:"test-start",variant:"primary",attrs:`data-kind="${kind}" data-ref="${esc(ref)}"`})}${linkButton(i.back,T("Back","رجوع"),{variant:"quiet"})}</div></div>
    ${kind!=="base"&&kind!=="review"&&open.length?alert("",T("You can take the test now","يمكنك إجراء الاختبار الآن"),T(`${nLessons(open.length)} of this test ${open.length===1?"is":"are"} not complete yet. The test helps you find what to study.`,`${number(open.length)} من دروس هذا الاختبار لم تكتمل بعد. يساعدك الاختبار على معرفة ما تدرسه.`)):""}
    ${past.attempts.length?section(T("Earlier attempts","المحاولات السابقة"),`<div class="table-wrap"><table class="table"><thead><tr><th>${T("Date","التاريخ")}</th><th class="num">${T("Score","النتيجة")}</th></tr></thead><tbody>${past.attempts.slice(-8).reverse().map(a=>`<tr><td>${dateText(a.at)}</td><td class="num">${number(a.percent)}%</td></tr>`).join("")}</tbody></table></div>`):""}</div>`;
  },
  after({kind,ref},data){
    if(!data)return;const draft=state.testDrafts[testId(kind,ref)];
    setAnswers("test",{questions:data.questions,answers:draft.answers,seed:draft.seed,changed(){
      const n=data.questions.filter(q=>answered(q,draft.answers[q.id])).length,label=document.getElementById("test-count");if(!label)return;
      label.textContent=T(`${number(n)} of ${number(data.questions.length)} answered`,`أجبت عن ${number(n)} من ${number(data.questions.length)}`);document.querySelector(".sticky-foot .bar i")?.style.setProperty("--v",`${n/data.questions.length*100}%`);
    }});
  },
  leave(){finished.clear();}
};
function resultView(kind,ref,i,r,past){
  const weak=weakLessons(r.items,r.questions),passed=r.passed,neutral=passed===null;
  const title=kind==="base"?T("This is your starting point","هذه نقطة بدايتك"):kind==="review"?(r.percent>=passMark()?T("You still know it","ما زلت تتذكره"):T("Worth a second look","يستحق نظرة ثانية")):passed?T("Passed","اجتزت الاختبار"):T(`Not yet. You need ${number(passMark())}%.`,`ليس بعد. تحتاج ${number(passMark())}%.`);
  return `<div class="page read">${pageHead(esc(i.title),"",{above:`<span class="block-code" style="padding:0">${i.label}</span>`})}<div class="result ${neutral?(r.percent>=passMark()?"pass":""):passed?"pass":"retry"}" id="test-result" tabindex="-1" role="status"><div class="score">${number(r.percent)}%</div><div><h2 style="font-size:var(--t-card)">${title}</h2><p class="soft">${T(`${number(r.correct)} of ${number(r.total)} correct.`,`${number(r.correct)} من ${number(r.total)} صحيحة.`)} ${!neutral&&!passed&&!r.revealed?T("The right answers appear after the third attempt.","تظهر الإجابات الصحيحة بعد المحاولة الثالثة."):""}</p></div></div>
  ${weak.length?section(kind==="base"?T("Study these lessons first","ادرس هذه الدروس أولًا"):T("Go back to these lessons","ارجع إلى هذه الدروس"),rows(weak.map(x=>lessonRow(x,{reason:T("You missed a question on this topic","أخطأت في سؤال عن هذا الموضوع")}))),{actions:button(T("Add to my plan","أضف إلى خطتي"),{action:"test-plan",small:true,icon:"plus",attrs:`data-value="${weak.join(" ")}"`})}):""}
  <div class="actions">${kind==="review"?linkButton("/",T("Home","الرئيسية"),{variant:"primary"}):linkButton(i.back,T("Back to the course","العودة إلى الكورس"),{variant:passed||kind==="base"?"primary":""})}${kind!=="base"?button(T("Try again","حاول مرة أخرى"),{action:"test-start",icon:"rotate-ccw",attrs:`data-kind="${kind}" data-ref="${esc(ref)}"`}):""}</div>
  ${kind==="base"?"":section(T("Your answers","إجاباتك"),`<div class="quiz">${r.questions.map((q,x)=>questionMarkup(q,x,{answer:r.answers[q.id],result:r.items.find(y=>y.id===q.id),seed:r.at,scope:"done"})).join("")}</div>`)}</div>`;
}
on({
  "click test-start":async el=>{const {kind,ref}=el.dataset;finished.delete(testId(kind,ref));el.classList.add("busy");await startTest(kind,ref);await refresh({fields:false});window.scrollTo(0,0);document.querySelector(".question input,.question select,.question button")?.focus({preventScroll:true});},
  "submit test":async form=>{
    const {kind,ref}=form.dataset,id=testId(kind,ref),draft=state.testDrafts[id],questions=await testQuestions(draft.ids);
    for(const q of questions)if(q.type==="order"&&!draft.answers[q.id])draft.answers[q.id]=startOrder(q,draft.seed);
    const open=questions.filter(q=>!answered(q,draft.answers[q.id]));
    if(open.length&&!await confirmDialog({title:T("Finish the test?","إنهاء الاختبار؟"),text:T(`${nQuestions(open.length)} without an answer will count as wrong.`,`${nQuestions(open.length)} دون إجابة ستُحسب خاطئة.`),confirm:T("Finish now","أنهِ الآن"),cancel:T("Go back","العودة")})){document.getElementById(`test-${open[0].id}`)?.scrollIntoView({block:"center"});return;}
    const btn=form.querySelector('[type="submit"]');btn.classList.add("busy");
    try{finished.set(id,await submitTest(kind,ref));}finally{btn.classList.remove("busy");}
    await refresh({fields:false,focus:"#test-result"});window.scrollTo(0,0);
  },
  "click test-plan":el=>{const add=el.dataset.value.split(" ").filter(x=>!state.plan.pinned.includes(x));state.plan.pinned=[...state.plan.pinned,...add];persist();toast(T("Added to your plan.","أُضيفت إلى خطتك."));}
});
