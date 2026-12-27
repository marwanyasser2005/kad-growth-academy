// The lesson as a sequence of short screens: one thought at a time, something to do on most of them, and a voice
// that explains when it is asked to. Progress, answers and results are the same as on the lesson page.
import {answered,shuffled} from "../core/assess.mjs";
import {device,setDevice} from "../core/device.mjs";
import {cls,esc} from "../core/dom.mjs";
import {academy,catalog,lessonCard,loadLesson,moduleOf} from "../core/content.mjs";
import {UNIT_APPLICATION_MIN,applicationProblem} from "../core/engine.mjs";
import {navigate,on,redraw} from "../core/kit.mjs";
import {confirmRead,saveApplication,submitLessonCheck} from "../core/learning.mjs";
import {T,isDone,myDepartment,nMinutes,nPoints,number,outOf,passMark,persist,progressOf,remember,state,totalPoints,tr} from "../core/store.mjs";
import {activityMarkup} from "../ui/activity.mjs";
import {heightOf,ring} from "../ui/cards.mjs";
import {celebrateAwards,confetti} from "../ui/celebrate.mjs";
import {button,external,iconButton,linkButton,openDialog,skeleton,toast} from "../ui/components.mjs";
import {hue,hueStyle} from "../ui/hues.mjs";
import {SPRITE,icon} from "../ui/icons.mjs";
import {buildingSvg,built,layers,plates,stairsSvg} from "../ui/iso.mjs";
import {nextAction,nextPath} from "../ui/next.mjs";
import {questionMarkup,setAnswers,startOrder} from "../ui/questions.mjs";
import {play} from "../ui/sound.mjs";
import {sentences,speak,stopSpeaking,voiceFor,voicesFor,voicesReady} from "../ui/speech.mjs";
import {LANG,clipsOf} from "../ui/videos.mjs";
import {missing} from "./missing.mjs";

const PARTS=()=>[["start",T("Situation","الموقف")],["idea",T("Idea","الفكرة")],["steps",T("Steps","الخطوات")],["try",T("Try it","جرّب")],["check",T("Check","اختبر")],["apply",T("Apply","طبّق")]];
const AI=()=>[["inputs","inbox",T("What you give it","ما تعطيه للأداة")],["outputs","file-text",T("What you can expect","ما تتوقعه منها")],["use","circle-check",T("Good use","الاستخدام المناسب")],["fail","triangle-alert",T("How it can fail","كيف قد تخطئ")],["check","search-check",T("How to check","كيف تراجعها")],["privacy","lock",T("Confidentiality","السرية")],["approve","user-check",T("Who approves","من يعتمد")]];
// Choices of the quick plan. A sentence is made of them, in the language of the page.
const WHEN=()=>[T("today","اليوم"),T("tomorrow","غدًا"),T("this week","هذا الأسبوع"),T("in my next meeting","في أول اجتماع قادم")];
const WITH=()=>[T("on my own first","وحدي أولًا"),T("with a colleague","مع زميل"),T("with my team","مع فريقي"),T("with my manager","مع مديري"),T("with a client or contractor","مع عميل أو مقاول")];
const SIGN=()=>[T("I get a clear answer or decision faster","أحصل على رد أو قرار أسرع"),T("fewer questions come back","تقل الأسئلة المتكررة"),T("there is less rework","يقل العمل المعاد"),T("somebody tells me that it was clearer","يقول لي أحدهم إن الأمر أصبح أوضح")];
let l=null,screens=[],run=null;
const key=()=>`play:${l.id}`,draft=()=>state.unitDrafts[l.id]??={},seed=()=>`${l.id}:${progressOf(l.id).attempts?.length||0}`,course=()=>academy(l.academy);
const statements=()=>shuffled([...l.tips.map(x=>({x,good:true})),...l.mistakes.map(x=>({x,good:false}))],`${l.id}:judge`);
const videos=()=>[...(l.video?[{id:l.video.youtubeId,title:l.title,source:l.video.source,language:""}]:[]),...clipsOf(l.id).map(c=>({id:c.youtubeId,title:c.title,source:c.source,language:c.language}))].slice(0,3);
function build(){
  return [{id:"cover",part:"start"},{id:"case",part:"start"},{id:"guess",part:"start",wait:true},{id:"why",part:"idea"},...(l.learn||[]).map((_,i)=>({id:`learn${i}`,kind:"learn",i,part:"idea"})),...(l.ideas?.length?[{id:"ideas",part:"idea",count:l.ideas.length}]:[]),
    {id:"steps",part:"steps",count:l.steps.length},{id:"judge",part:"steps",count:statements().length,wait:true},...(l.ai?[{id:"ai",part:"steps",count:7}]:[]),...(videos().length?[{id:"video",part:"try",wait:true}]:[]),{id:"activity",part:"try",wait:true},
    ...l.check.map((q,i)=>({id:`q${i}`,kind:"question",i,part:"check",wait:true})),{id:"result",part:"check",wait:true},{id:"plan",part:"apply",wait:true},{id:"finish",part:"apply",wait:true}];
}
const screen=()=>screens[run.at],kindOf=s=>s.kind||s.id,where=id=>screens.findIndex(s=>s.id===id);
export const page={
  bare:true,details:true,title:(p,x)=>tr((x||lessonCard(p.id))?.title)||T("Lesson","درس"),
  async load({id}){if(id==="next"){location.replace(`#${nextPath(nextAction())}`);return {moved:true};}voicesReady();return loadLesson(id);},
  view({id},x){
    if(!x)return missing();if(x.moved)return `<main id="main" class="play">${skeleton()}</main>`;
    if(l!==x||!run){l=x;screens=build();const saved=where(state.drafts[key()]);run={at:saved>0&&!["result","finish"].includes(state.drafts[key()])?saved:0,shown:state.drafts[key()]==="judge"?1:99,guess:"",judged:{},result:null,show:false,before:heightOf(course()),points:totalPoints(),was:isDone(id),plan:{when:-1,who:-1,sign:-1,step:-1,own:""},spoken:""};}
    const s=screen(),kind=kindOf(s),h=hue(l.academy),parts=PARTS(),now=parts.findIndex(p=>p[0]===s.part),pale=h.o!=="#FFFFFF",m=moduleOf(l);
    return `<main id="main" tabindex="-1" class="${cls("play hue",pale&&"pale",`on-${kind}`)}" style="${hueStyle(l.academy)}">
    <header class="play-head"><a class="icon-btn" href="#/lesson/${id}" aria-label="${T("Close the player","إغلاق المشغّل")}">${icon("x")}</a><div class="play-name"><span>${esc(tr(m?.academy.title)||"")}</span><h1>${esc(tr(l.title))}</h1></div>
      <div class="play-tools"><button type="button" class="play-voice" data-action="play-show" aria-pressed="${run.show}" aria-label="${run.show?T("Pause the voice","أوقف الشرح مؤقتًا"):T("Play the lesson aloud","اسمع الدرس")}">${icon(run.show?"pause":"headphones")}<span>${run.show?T("Pause","إيقاف مؤقت"):T("Play aloud","اسمع الدرس")}</span></button>${iconButton("settings",T("Voice and speed","الصوت والسرعة"),{action:"play-options"})}<button type="button" class="lang-btn hide-s" data-action="language" aria-label="${T("Switch to Arabic","التبديل إلى الإنجليزية")}">${T("ع","EN")}</button></div></header>
    <nav class="play-parts" aria-label="${T("Parts of the lesson","أجزاء الدرس")}">${parts.map(([part,label],i)=>{const own=screens.filter(q=>q.part===part),first=screens.indexOf(own[0]),done=i<now?100:i>now?0:Math.round((run.at-first+1)/own.length*100);return `<button type="button" data-action="play-part" data-value="${first}"${i===now?' aria-current="step"':""}><i><b style="--v:${done}%"></b></i><span>${label}</span></button>`;}).join("")}</nav>
    <div class="play-stage"><div class="play-art" aria-hidden="true">${art(s,kind)}</div><section class="play-card" aria-labelledby="play-h">${SCREENS[kind](s)}</section></div>
    ${kind==="cover"||kind==="finish"?"":`<footer class="play-foot">${button(T("Back","السابق"),{action:"play-back",icon:"arrow-left",variant:"ghost"})}<div class="play-dots">${s.count&&kind!=="ai"?`<span class="sr">${outOf(Math.min(run.shown,s.count),s.count)}</span>${Array.from({length:s.count},(_,i)=>`<i class="${i<run.shown?"on":""}"></i>`).join("")}`:kind==="question"?`<span>${T("Question","سؤال")} ${outOf(s.i+1,l.check.length)}</span>`:""}</div>${button(nextLabel(s,kind),{action:"play-next",variant:"light",after:"arrow-right"})}</footer>`}</main>`;
  },
  after({id},x){
    if(!x||x.moved||!run)return;const s=screen();setAnswers("play",{questions:l.check,answers:draft().answers??={},seed:seed()});
    if(run.at===0){remember("lesson",id);state.lastLesson=id;}
    const mark=`${s.id}:${run.shown}:${state.language}:${run.guess}:${Object.keys(run.judged).length}`;if(run.show&&run.spoken!==mark){run.spoken=mark;narrate();}
  },
  leave(){stopSpeaking();run=null;l=null;}
};
function nextLabel(s,kind){
  if(s.count&&run.shown<s.count)return T("Next","التالي");if(kind==="question"&&s.i===l.check.length-1)return T("Show my result","اعرض نتيجتي");if(kind==="plan")return T("Finish","إنهاء");if(kind==="video"||kind==="activity")return T("Continue","متابعة");return T("Next","التالي");
}
// ---- Pictures ----
const SYMBOL={case:"message-square-quote",guess:"scale",why:"target",learn:"lightbulb",judge:"thumbs-up",ai:"shield-check",video:"clapperboard",activity:"hand",question:"list-checks",plan:"calendar-check"};
function art(s,kind){
  if(kind==="ideas")return layers(l.academy,l.icon||"lightbulb",SPRITE,s.count,run.shown);
  if(kind==="steps")return stairsSvg(s.count,l.academy,{mode:"model",done:Math.min(run.shown,s.count),fresh:run.shown-1});
  if(kind==="result")return "";
  if(kind==="finish"){const after=heightOf(course()),from=built(l.academy,run.before);return `<div class="grow" style="--from:${from}">${buildingSvg(l.academy,{mode:"model",progress:after,fresh:after>run.before?from:undefined})}</div>`;}
  return plates(l.academy,kind==="cover"?l.icon||"book-open":SYMBOL[kind],SPRITE,{cls:kind==="cover"?"big":""});
}
// ---- Screens ----
// Everything that the voice reads is marked, sentence by sentence.
const said=text=>sentences(tr(text)).map(x=>`<span data-say>${esc(x)}</span>`).join("");
const head=(text,kicker="",say=true)=>`${kicker?`<span class="play-kicker">${kicker}</span>`:""}<h2 id="play-h" tabindex="-1">${say?said(text):esc(tr(text))}</h2>`;
const list=(items,ordered)=>`<${ordered?"ol":"ul"} class="play-list${ordered?" steps":""}">${items.slice(0,run.shown).map((x,i)=>`<li class="${i===run.shown-1?"now":""}"><span class="n" aria-hidden="true">${ordered?number(i+1):icon("lightbulb")}</span><span${i<run.shown-1?" data-old":""}>${said(x)}</span></li>`).join("")}</${ordered?"ol":"ul"}>`;
const SCREENS={
  cover(){
    const done=isDone(l.id);
    return `<span class="play-kicker">${esc(tr(moduleOf(l)?.title)||"")}</span><h2 id="play-h" tabindex="-1">${esc(tr(l.title))}</h2><p class="play-text">${said(l.summary)}</p><ul class="play-goals">${l.goals.slice(0,3).map(g=>`<li>${icon("check")}<span>${esc(tr(g))}</span></li>`).join("")}</ul>
    <div class="play-start">${button(T("Start with the voice","ابدأ مع الشرح الصوتي"),{action:"play-listen",variant:"primary big",icon:"headphones"})}${button(done?T("Review without voice","راجع دون صوت"):T("Start without voice","ابدأ دون صوت"),{action:"play-next",variant:"big",icon:"play"})}</div>
    <p class="small soft">${icon("clock","s")} ${nMinutes(l.minutes)} · ${T("stop and continue at any time","توقف وأكمل في أي وقت")}</p>`;
  },
  case:()=>`${head({en:"Does this sound familiar?",ar:"هل مررت بهذا الموقف؟"},T("A real situation","موقف من الواقع"))}<blockquote class="play-quote">${said(l.case)}</blockquote>`,
  guess(){
    const pair=shuffled(["weak","strong"],`${l.id}:guess`),done=Boolean(run.guess);
    return `${head({en:"Which one works better?",ar:"أي النسختين أفضل؟"},T("Your first guess","تخمينك الأول"))}<div class="guess">${pair.map((k,i)=>`<button type="button" class="${cls("guess-card",done&&(k==="strong"?"right":"wrong"),run.guess===k&&"mine")}" data-action="play-guess" data-value="${k}"${done?' aria-disabled="true"':""}><span class="guess-n">${done?icon(k==="strong"?"circle-check":"circle-x"):number(i+1)}${done?`<b>${k==="strong"?T("Better","أفضل"):T("Weak","ضعيف")}</b>`:""}</span><span>${said(l[k])}</span></button>`).join("")}</div>${done?`<div class="play-note ${run.guess==="strong"?"ok":"no"}" role="status"><b>${run.guess==="strong"?T("Good eye!","عين خبيرة!"):T("Easy to miss.","سهل أن يفوتك.")}</b> ${said(l.diff)}</div>`:""}`;
  },
  why(){
    const dept=myDepartment(),track=catalog.tracks.find(t=>t.lessons.includes(l.id)),lens=track&&dept?.lens?.[track.id];
    return `${head({en:"Why it matters",ar:"لماذا هو مهم؟"},T("The idea","الفكرة"))}<p class="play-text">${said(l.why)}</p>${lens?`<div class="play-note"><b>${T("In your department","في قسمك")}:</b> ${said(lens)}</div>`:""}`;
  },
  learn:s=>`${head({en:s.i?"One more thing":"The idea in short",ar:s.i?"نقطة أخرى مهمة":"الفكرة باختصار"},T("The idea","الفكرة"))}<p class="play-text">${said(l.learn[s.i])}</p>`,
  ideas:()=>`${head({en:"What to keep in mind",ar:"ما تحتاج أن تعرفه"},T("The idea","الفكرة"),run.shown<2)}${list(l.ideas)}`,
  steps:()=>`${head({en:"Step by step",ar:"خطوة بخطوة"},T("How to do it","كيف تنفذها"),run.shown<2)}${list(l.steps,true)}`,
  judge(s){
    const items=statements(),at=Math.min(run.shown,s.count)-1,item=items[at],mine=run.judged[at],done=mine!==undefined,right=mine===item.good;
    return `${head({en:"Do it or avoid it?",ar:"أفعلها أم أتجنبها؟"},T("Quick round","جولة سريعة"),at===0)}<p class="judge-text ${done?item.good?"good":"bad":""}">${said(item.x)}</p><div class="judge">${[[true,"thumbs-up",T("Do it","أفعلها")],[false,"thumbs-down",T("Avoid it","أتجنبها")]].map(([v,i,t])=>`<button type="button" class="${cls("judge-btn",v?"yes":"no",done&&mine===v&&"mine",done&&mine!==v&&"off")}" data-action="play-judge" data-value="${v}"${done?' aria-disabled="true"':""}>${icon(i)}<span>${t}</span></button>`).join("")}</div><div class="play-note ${done?right?"ok":"no":"is-empty"}" role="status">${done?`<b>${right?T("Right.","صحيح."):T("Not quite.","ليس تمامًا.")}</b> ${item.good?T("This is a practical tip for this topic.","هذه نصيحة عملية في هذا الموضوع."):T("This is a common mistake.","هذا خطأ شائع.")}`:""}</div>`;
  },
  ai(){
    const rows=AI(),at=Math.min(run.shown,7)-1,[k,,label]=rows[at];
    return `${head({en:"Before you use AI for this",ar:"قبل استخدام الذكاء الاصطناعي هنا"},T("Rules of use","قواعد الاستخدام"),at===0)}<div class="ai-tiles" role="tablist">${rows.map(([,i,t],n)=>`<button type="button" role="tab" id="ai-tab-${n}" aria-selected="${n===at}" aria-controls="ai-panel" data-action="play-reveal" data-value="${n+1}">${icon(i)}<span>${t}</span></button>`).join("")}</div><div class="play-note" id="ai-panel" role="tabpanel" aria-labelledby="ai-tab-${at}"><b data-say>${label}.</b> ${said(l.ai[k])}</div>`;
  },
  video:()=>`${head({en:"Watch it if you like",ar:"شاهد إن أحببت"},T("Optional video","فيديو اختياري"),false)}<div class="play-videos">${videos().map((v,i)=>`<div class="play-video" id="play-video-${i}"><button type="button" data-action="play-video" data-value="${i}"><span class="vcard-play">${icon("play")}</span><span><b>${esc(tr(v.title))}</b><small><bdi>${esc(v.source)}</bdi>${v.language?` · ${LANG()[v.language]}`:""}</small></span></button></div>`).join("")}</div><p class="small soft">${T("It loads from YouTube only after you press Play, and does not affect your progress.","يُحمّل من يوتيوب بعد الضغط على «تشغيل» فقط، ولا يؤثر في تقدمك.")}</p>`,
  activity:()=>`${head({en:"Your turn",ar:"دورك الآن"},T("Try it yourself","جرّب بنفسك"),false)}${activityMarkup(l)}`,
  question:s=>`<h2 id="play-h" class="sr" tabindex="-1">${T("Question","سؤال")} ${outOf(s.i+1,l.check.length)}</h2>${questionMarkup(l.check[s.i],s.i,{answer:draft().answers?.[l.check[s.i].id],seed:seed(),scope:"play"})}`,
  result(){
    const r=run.result;if(!r)return `${head({en:"Your answers are saved",ar:"إجاباتك محفوظة"},"",false)}<p class="play-text">${T("They will be graded when the connection returns.","ستُصحح عند عودة الاتصال.")}</p>`;
    return `<div class="play-score${r.passed?"":" no"}">${ring(r.percent,`${r.percent}%`,{size:132,small:outOf(r.correct,r.total)})}<div><h2 id="play-h" tabindex="-1">${r.passed?T("You passed!","اجتزت الاختبار!"):T("Almost there","اقتربت")}</h2><p>${r.passed?T("Open a question to see why.","افتح أي سؤال لتعرف السبب."):T(`You need ${number(passMark(l.id))}%. Read the notes and try again: there is no limit.`,`تحتاج ${number(passMark(l.id))}%. اقرأ الملاحظات وحاول مجددًا، دون حد للمحاولات.`)}</p></div></div>
    <div class="play-answers">${l.check.map((q,i)=>{const x=r.items.find(y=>y.id===q.id);return `<details class="${x?.correct?"ok":"no"}"><summary>${icon(x?.correct?"circle-check":"circle-x")}<span>${esc(tr(q.prompt))}</span>${icon("chevron-down")}</summary><p>${esc(tr(x?.why))}</p></details>`;}).join("")}</div>${r.passed?"":`<div class="actions">${button(T("Try again","حاول مرة أخرى"),{action:"play-again",variant:"primary",icon:"rotate-ccw"})}${button(T("Read the idea again","راجع الفكرة"),{action:"play-part",attrs:`data-value="${where("why")}"`})}</div>`}`;
  },
  plan(){
    const saved=(progressOf(l.id).application||"").trim(),p=run.plan,group=(name,label,items)=>`<fieldset class="plan-row"><legend>${label}</legend><div class="chips">${items.map((t,i)=>`<button type="button" class="chip" data-action="play-plan" data-name="${name}" data-value="${i}" aria-pressed="${p[name]===i}">${esc(t)}</button>`).join("")}</div></fieldset>`;
    if(saved.length>=UNIT_APPLICATION_MIN&&!run.edit)return `${head({en:"Your plan is saved",ar:"خطتك محفوظة"},T("At work","في عملك"),false)}<blockquote class="play-quote">${esc(saved)}</blockquote><div class="actions">${button(T("Make a new plan","اكتب خطة جديدة"),{action:"play-edit",icon:"pencil"})}</div>`;
    return `${head({en:"Use it once this week",ar:"طبّقها مرة هذا الأسبوع"},T("Your plan in four taps","خطتك في أربع لمسات"),false)}<p class="play-text small-text">${esc(tr(l.apply))}</p>${group("step",T("I start with","سأبدأ بـ"),l.steps.map(s=>tr(s)))}${group("when",T("When?","متى؟"),WHEN())}${group("who",T("With whom?","مع من؟"),WITH())}${group("sign",T("I will know that it worked when","سأعرف أنها نجحت عندما"),SIGN())}
    <label class="plan-own"><span>${T("In your own words","بكلماتك")} <small class="muted">(${T("optional, no client names","اختياري ودون أسماء عملاء")})</small></span><input class="input" id="plan-own" maxlength="600" value="${esc(p.own)}" data-input="play-own"></label><div class="play-note${planText()?"":" is-empty"}" id="plan-text" role="status">${esc(planText())}</div>`;
  },
  finish(){
    const p=progressOf(l.id),done=isDone(l.id),gained=totalPoints()-run.points,order=course().modules.flatMap(m=>m.lessons),next=order.slice(order.indexOf(l.id)+1).find(x=>!isDone(x))||order.find(x=>!isDone(x)),left=[[T("Read the lesson","قراءة الدرس"),p.readConfirmed],[T(`Pass the check (${number(passMark(l.id))}%)`,`اجتياز الاختبار (${number(passMark(l.id))}%)`),(p.bestScore||0)>=passMark(l.id)],[T("Save a plan or result","حفظ خطة أو نتيجة"),(p.application||"").trim().length>=UNIT_APPLICATION_MIN]];
    return `<h2 id="play-h" tabindex="-1">${done?run.was?T("Well reviewed!","مراجعة ممتازة!"):T("Lesson completed!","اكتمل الدرس!"):T("Almost done","اقتربت من النهاية")}</h2><p class="play-text">${done?run.was?T("Coming back is how knowledge stays.","العودة للمراجعة هي ما يثبت المعرفة."):T("Your building has grown.","ارتفع مبناك."):T("One thing is still open:","بقي شيء واحد:")}</p>
    ${done?`<div class="finish-facts">${gained?`<span class="tag gold">${icon("star")}+${nPoints(gained)}</span>`:""}<span class="tag a">${icon("building-2")}${esc(tr(course().title))}: ${number(Math.round(heightOf(course())*100))}%</span></div>`:`<ul class="left-list">${left.map(([t,d],i)=>`<li class="${d?"is-done":""}">${icon(d?"circle-check":"circle-dot")}<span>${d?t:`<button type="button" class="link" data-action="play-part" data-value="${where(["steps","q0","plan"][i])}">${t}</button>`}</span></li>`).join("")}</ul>`}
    <div class="take"><h3>${icon("sparkles")}${T("Take it with you","خذها معك")}</h3><ul>${l.take.map(x=>`<li>${esc(tr(x))}</li>`).join("")}</ul></div>
    <div class="play-start">${next?linkButton(`/play/${next}`,T("Next lesson","الدرس التالي"),{variant:"primary big",icon:"play"}):linkButton(`/test/final/${l.academy}`,T("Take the final test","ادخل الاختبار النهائي"),{variant:"primary big",icon:"list-checks"})}${linkButton(`/academies/${l.academy}`,T("Back to the course","العودة إلى الكورس"),{variant:"big"})}</div>${next?`<p class="small soft">${T("Next","التالي")}: ${esc(tr(lessonCard(next)?.title))}</p>`:""}`;
  }
};
function planText(){
  const p=run.plan,step=p.step>=0?tr(l.steps[p.step]).replace(/[.\s]+$/,""):"";if(p.step<0||p.when<0||p.who<0||p.sign<0)return "";
  const own=p.own.trim().replace(/[.\s]+$/,"");
  return T(`My plan: I will use “${tr(l.title)}” ${WHEN()[p.when]}, ${WITH()[p.who]}. I start with: ${step}. ${own?`${own}. `:""}I will know that it worked when ${SIGN()[p.sign]}.`,`خطتي: سأطبق «${tr(l.title)}» ${WHEN()[p.when]} ${WITH()[p.who]}. سأبدأ بـ: ${step}. ${own?`${own}. `:""}وسأعرف أنها نجحت عندما ${SIGN()[p.sign]}.`);
}
// ---- Moving ----
function go(to,{shown=1}={}){
  const at=Math.max(0,Math.min(screens.length-1,to)),old=run.at;run.at=at;run.shown=shown;run.edit=false;const s=screen();
  // Whoever has seen every screen of the lesson has read it.
  if(at>old&&["try","check","apply"].includes(s.part)&&!progressOf(l.id).readConfirmed)confirmRead(l.id);
  if(s.id==="cover"||s.id==="finish")delete state.drafts[key()];else state.drafts[key()]=s.id;persist();stopSpeaking();
  document.querySelector(".play-card")?.scrollTo?.(0,0);const done=redraw({focus:"#play-h",fields:false});
  return Promise.resolve(done).then(()=>{window.scrollTo(0,0);if(s.id==="finish")arrive();});
}
function arrive(){
  if(isDone(l.id)){if(!run.was){play("build");setTimeout(()=>play("done"),420);confetti(l.academy,90);setTimeout(celebrateAwards,1500);}else play("done");}
}
async function forward(){
  const s=screen(),kind=kindOf(s);
  if(kind==="guess"&&!run.guess)return toast(T("Choose one first.","اختر واحدة أولًا."));
  if(kind==="judge"&&run.judged[Math.min(run.shown,s.count)-1]===undefined)return toast(T("Choose first: do it or avoid it?","اختر أولًا: أفعلها أم أتجنبها؟"));
  if(s.count&&run.shown<s.count){run.shown++;play(kind==="steps"?"build":"step");stopSpeaking();return Promise.resolve(redraw({focus:'[data-action="play-next"]',fields:false})).then(()=>document.querySelector(".play-list .now,.judge-text,#ai-panel")?.scrollIntoView({block:"nearest",behavior:"smooth"}));}
  if(kind==="question"){
    const q=l.check[s.i],answers=draft().answers??={};if(q.type==="order"&&!answers[q.id]){answers[q.id]=startOrder(q,seed());persist();}
    if(!answered(q,answers[q.id]))return toast(q.type==="match"?T("Answer every line first.","أجب عن كل الأسطر أولًا."):T("Choose an answer first.","اختر إجابة أولًا."));
    if(s.i===l.check.length-1)return grade();
  }
  if(kind==="plan"&&!savePlan())return;
  if(s.id==="cover")play("step");else if(kind!=="plan")play("step");
  return go(run.at+1);
}
async function grade(){
  const answers=draft().answers,open=l.check.findIndex(q=>!answered(q,answers[q.id]));if(open>=0)return go(where(`q${open}`));
  const btn=document.querySelector('[data-action="play-next"]');btn?.classList.add("busy");
  try{const r=await submitLessonCheck(l,answers);if(!run)return;run.result=r.queued?null:r;}finally{btn?.classList.remove("busy");}
  await go(where("result"));if(run?.result){play(run.result.passed?"done":"wrong");if(run.result.passed)confetti(l.academy,70);}
}
function savePlan(){
  const old=(progressOf(l.id).application||"").trim();if(old.length>=UNIT_APPLICATION_MIN&&!run.edit)return true;
  const text=planText();if(!text||applicationProblem(text)){toast(T("Choose one answer in every line. It takes ten seconds.","اختر إجابة في كل سطر. يستغرق ذلك عشر ثوانٍ."));document.querySelector(".plan-row:not(:has([aria-pressed=true])) button")?.focus();return false;}
  // An earlier note about this lesson stays: the new plan is added to it.
  saveApplication(l.id,old&&!old.includes(text)?`${text}\n\n${old}`:text);return true;
}
// ---- The voice ----
function narrate(){
  const s=screen(),spots=[...document.querySelectorAll(".play-card [data-say]")].filter(el=>!el.closest("[data-old]"));for(const el of document.querySelectorAll(".play-card .speaking"))el.classList.remove("speaking");
  const texts=spots.map(el=>el.textContent);if(!texts.length)return;const mine=run;
  speak(texts,{language:state.language,local:Boolean(l.team),
    onPart(i){for(const el of spots)el.classList.remove("speaking");spots[i].classList.add("speaking");if(spots[i].getBoundingClientRect().bottom>innerHeight-110)spots[i].scrollIntoView({block:"center",behavior:"smooth"});},
    onEnd(){for(const el of spots)el.classList.remove("speaking");if(run!==mine||!run.show)return;const more=s.count&&run.shown<s.count;if(!s.wait||(more&&!s.wait))setTimeout(()=>{if(run===mine&&run.show&&screen()===s)forward();},650);},
    onBlocked(){run.show=false;redraw({fields:false});}});
}
async function listen(value){
  if(value){await voicesReady();if(!run)return;}
  run.show=value;run.spoken="";if(!value){stopSpeaking();return redraw({focus:'[data-action="play-show"]',fields:false});}
  if(!voiceFor(state.language,{local:Boolean(l.team)})&&!run.told){run.told=true;toast(state.language==="ar"?"لا يوجد صوت عربي على هذا الجهاز، لذلك يظهر الشرح مكتوبًا بإيقاع القراءة. جرّب متصفح Edge أو هاتفك لصوت طبيعي.":"This device has no English voice, so the text runs as captions. Edge or a phone usually has a natural voice.");}
  return screen().id==="cover"?go(1):redraw({focus:'[data-action="play-show"]',fields:false});
}
const options=()=>{
  const voices=voicesFor(state.language,{local:Boolean(l?.team)}),own=voiceFor(state.language,{local:Boolean(l?.team)});
  return `<div class="stack"><div><h3 class="small">${T("Speed","السرعة")}</h3><div class="seg" role="radiogroup" aria-label="${T("Speed","السرعة")}">${[.8,1,1.2,1.5].map(v=>`<label><input type="radio" name="rate" value="${v}" data-change="play-rate"${device().rate===v?" checked":""}><span dir="ltr">${v}×</span></label>`).join("")}</div></div>
  <div class="field"><label for="play-voice">${T("Voice","الصوت")}</label>${voices.length?`<select class="select" id="play-voice" data-change="play-voice">${voices.slice(0,30).map(v=>`<option value="${esc(v.voiceURI)}"${v===own?" selected":""}>${esc(v.name.replace(/^Microsoft |\s*Online|\(Natural\)/g,"").trim())}</option>`).join("")}</select>`:`<p class="hint">${T("This device has no voice for this language. The text runs as captions instead. The browser Edge and most phones have natural voices.","لا يوجد صوت لهذه اللغة على هذا الجهاز، فيظهر الشرح مكتوبًا. متصفح Edge ومعظم الهواتف بها أصوات طبيعية.")}</p>`}</div>
  <label class="switch"><span><b>${T("Short sounds","أصوات قصيرة")}</b><br><span class="hint">${T("For answers and finished lessons","للإجابات والدروس المكتملة")}</span></span><input type="checkbox" role="switch" data-change="play-sound"${device().sound?" checked":""}></label>
  <p class="hint">${T("The voice comes from your device or browser. Some browser voices are created on the servers of their maker, which then receive the text of the lesson, not your data.","الصوت من جهازك أو متصفحك. بعض أصوات المتصفح تُنشأ على خوادم الشركة المنتجة له، فتستقبل نص الدرس فقط وليس بياناتك.")}</p></div>`;
};
on({
  "click play-next":()=>forward(),"click play-back":()=>{const s=screens[run.at-1];if(s)return go(run.at-1,{shown:s.count||1});},"click play-part":el=>{const to=Number(el.dataset.value);return go(to);},
  "click play-listen":()=>listen(true),"click play-show":()=>listen(!run.show),"click play-options":()=>{const was=run.show;stopSpeaking();openDialog({title:T("Voice and speed","الصوت والسرعة"),body:options(),onClose:()=>{if(run&&was){run.spoken="";redraw({fields:false});}}});},
  "change play-rate":el=>setDevice({rate:Number(el.value)}),"change play-voice":el=>{setDevice({voices:{...device().voices,[state.language]:el.value}});speak([T("This is how I sound.","هكذا سيكون صوتي.")],{language:state.language});},"change play-sound":el=>{setDevice({sound:el.checked});play("right");},
  "click play-guess":el=>{if(run.guess)return;run.guess=el.dataset.value;play(run.guess==="strong"?"right":"wrong");stopSpeaking();return Promise.resolve(redraw({focus:'[data-action="play-next"]',fields:false})).then(()=>document.querySelector(".play-card .play-note")?.scrollIntoView({block:"nearest",behavior:"smooth"}));},
  "click play-judge":el=>{const at=Math.min(run.shown,screen().count)-1;if(run.judged[at]!==undefined)return;const v=el.dataset.value==="true";run.judged[at]=v;play(v===statements()[at].good?"right":"wrong");stopSpeaking();return redraw({focus:'[data-action="play-next"]',fields:false});},
  "click play-reveal":el=>{run.shown=Number(el.dataset.value);return redraw({fields:false});},
  "click play-video":el=>{const v=videos()[Number(el.dataset.value)];if(run.show){run.show=false;stopSpeaking();}document.getElementById(`play-video-${el.dataset.value}`).innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.id)}?autoplay=1&rel=0" title="${esc(tr(v.title))}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe><p class="small">${external(`https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}`,T("Open on YouTube","افتح على يوتيوب"))}</p>`;},
  "click play-again":()=>{delete state.unitDrafts[l.id]?.answers;run.result=null;persist();return go(where("q0"));},
  "click play-plan":el=>{const {name,value}=el.dataset,v=Number(value);run.plan[name]=run.plan[name]===v?-1:v;play("step");return redraw({fields:false});},"click play-edit":()=>{run.edit=true;return redraw({focus:"#play-h",fields:false});},
  "input play-own":el=>{run.plan.own=el.value.slice(0,600);const note=document.getElementById("plan-text"),text=planText();if(note){note.textContent=text;note.classList.toggle("is-empty",!text);}}
});
// Arrow keys turn the pages. They leave form fields alone.
document.addEventListener("keydown",event=>{
  if(!run||!document.querySelector(".play")||document.querySelector("dialog[open]")||event.ctrlKey||event.metaKey||event.altKey||event.target.closest("input,select,textarea,[role=tablist],iframe"))return;
  const ahead=document.documentElement.dir==="rtl"?"ArrowLeft":"ArrowRight",back=document.documentElement.dir==="rtl"?"ArrowRight":"ArrowLeft";
  if(event.key===ahead||event.key==="PageDown"){event.preventDefault();document.querySelector('[data-action="play-next"]')?.click();}
  else if(event.key===back||event.key==="PageUp"){event.preventDefault();document.querySelector('[data-action="play-back"]')?.click();}
  else if(event.key==="Escape")navigate(`/lesson/${l.id}`);
});
// A swipe does the same on a phone.
let touch=null;
document.addEventListener("touchstart",event=>{touch=run&&event.touches.length===1&&!event.target.closest("input,select,textarea,iframe,.shelf,.play-parts,dialog")?{x:event.touches[0].clientX,y:event.touches[0].clientY}:null;},{passive:true});
document.addEventListener("touchend",event=>{
  if(!touch||!run||!document.querySelector(".play"))return;const dx=event.changedTouches[0].clientX-touch.x,dy=event.changedTouches[0].clientY-touch.y;touch=null;if(Math.abs(dx)<70||Math.abs(dy)>50)return;
  const ahead=document.documentElement.dir==="rtl"?dx>0:dx<0;document.querySelector(`[data-action="${ahead?"play-next":"play-back"}"]`)?.click();
},{passive:true});
