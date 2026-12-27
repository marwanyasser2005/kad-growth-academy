import {answered,PASS} from "../core/assess.mjs";
import {debounce,esc} from "../core/dom.mjs";
import {details,loadFile} from "../core/content.mjs";
import {REFLECTION_MIN,validYoutubeId} from "../core/engine.mjs";
import {on,refresh} from "../core/kit.mjs";
import {gradeCheck} from "../core/learning.mjs";
import {T,addActivity,dateText,number,persist,remember,state,tr} from "../core/store.mjs";
import {icon} from "../ui/icons.mjs";
import {alert,button,external,field,fieldError,rows,row,section,textarea,ticks,toast} from "../ui/components.mjs";
import {markButton} from "../ui/learning.mjs";
import {questionMarkup,setAnswers} from "../ui/questions.mjs";
import {missing} from "./missing.mjs";
import {LANG,videoDone} from "./videos.mjs";

let open=null,result=null;
const progress=id=>state.progress[id]??={attempts:[],bestScore:0,reflection:""};
// Answers live in the same place as in release 3. An unfinished draft of that release starts again,
// because the options got neutral names; results, attempts and reflections are kept.
function draft(id){const d=state.quizDrafts[id];if(d&&!d.optionOrder&&!d.submitted)return d;return state.quizDrafts[id]={answers:{},order:[]};}
const videoId=v=>{const o=state.contentOverrides[v.id]?.youtubeId;return validYoutubeId(o)?o:v.youtubeId;};
export const page={
  details:true,title:(p,v)=>tr(v?.title)||T("Not found","غير موجود"),crumbs:(p,v)=>[[T("Knowledge hub","مركز المعرفة"),"/knowledge"],[T("Video lessons","دروس الفيديو"),"/knowledge/videos"],[tr(v?.title)||"—"]],
  async load({id}){const f=await loadFile("library.json"),v=f.videos.find(x=>x.id===id);return v?{...v,questions:f.questions[id]}:null;},
  view({id},v){
    if(!v)return missing();open=v;const p=state.progress[id]||{},d=draft(id),list=details.videos.lessons,at=list.findIndex(x=>x.id===id),next=list[at+1],text=state.drafts[`reflect:${id}`]??p.reflection??"";
    return `<div class="page read"><header class="block"><div class="block-main"><span class="block-code">${esc(tr(details.videos.modules.find(m=>m.id===v.moduleId)?.title))}</span><h1 tabindex="-1">${esc(tr(v.title))}</h1></div><div class="block-cells"><div><div class="k">${T("Language","اللغة")}</div><div class="v">${LANG()[v.language]}</div></div><div><div class="k">${T("Publisher","الناشر")}</div><div class="v"><bdi>${esc(v.source)}</bdi></div></div><div><div class="k">${T("Quiz","الاختبار")}</div><div class="v">${p.attempts?.length?`${number(p.bestScore)}%`:"—"}</div></div><div style="display:flex;justify-content:flex-end;align-items:center">${markButton("video",id,false)}</div></div></header>
    ${videoDone(id)?alert("ok",T("Completed","مكتمل"),T("Take one idea into your next conversation.","طبّق فكرة واحدة في محادثتك التالية.")):""}
    <div id="video-slot" class="card stack" style="justify-items:start"><p class="small soft">${T("The player loads from YouTube only after you press Play. YouTube then receives technical data such as your IP address.","يُحمّل المشغل من يوتيوب بعد الضغط على «تشغيل» فقط. وعندها يستقبل يوتيوب بيانات تقنية مثل عنوان IP.")}</p><div class="actions">${button(T("Play video","تشغيل الفيديو"),{action:"video-play",variant:"primary",icon:"play"})}${external(`https://www.youtube.com/watch?v=${videoId(v)}`,T("Open on YouTube","افتح على يوتيوب"))}</div><p class="tiny muted">${T(`Title and address were looked up on ${dateText(v.checkedAt)}. Length, captions and playback in your country were not checked. Ask the publisher before you use it in formal company training.`,`تم التحقق من العنوان والرابط في ${dateText(v.checkedAt)}. لم يتم التحقق من المدة أو الترجمة أو التشغيل في بلدك. ارجع إلى الناشر قبل استخدامه في تدريب رسمي للشركة.`)}</p></div>
    ${section(T("After this lesson you can","بعد هذا الدرس تستطيع"),ticks(v.objectives))}
    ${section(T("The main ideas","الأفكار الرئيسية"),`<div class="prose stack">${v.brief.map(b=>`<p>${esc(tr(b))}</p>`).join("")}</div><p class="why-line"><b>${T("Try it at work","جرّبه في العمل")}:</b> ${esc(tr(v.application))}</p>`)}
    ${section(T("Check your understanding","اختبر فهمك"),`<form class="quiz" data-form="video-quiz" novalidate>${result?`<div class="result ${result.percent>=PASS?"pass":"retry"}" id="video-result" tabindex="-1" role="status"><div class="score">${number(result.percent)}%</div><p>${T(`${number(result.correct)} of ${number(result.total)} correct.`,`${number(result.correct)} من ${number(result.total)} صحيحة.`)} ${result.percent>=PASS?"":T("You need 80%.","تحتاج 80%.")}</p></div>`:""}${v.questions.map((q,i)=>questionMarkup(q,i,{answer:d.answers[q.id],result:result?.items.find(x=>x.id===q.id)||null,seed:`${id}:${p.attempts?.length||0}`,scope:"video"})).join("")}<div>${result?button(T("Try again","حاول مرة أخرى"),{action:"video-retry",icon:"rotate-ccw"}):button(T("Submit answers","أرسل الإجابات"),{type:"submit",variant:"primary"})}</div></form>`)}
    ${section(T("Your next step","خطوتك التالية"),`<div class="stack">${field({id:"video-reflect",label:T("What will you try, where, and how will you know that it helped?","ماذا ستجرب؟ وأين؟ وكيف ستعرف أنه أفاد؟"),hint:`${icon("lock")} ${T(`Private, on this device. At least ${number(REFLECTION_MIN)} characters.`,`خاص وعلى هذا الجهاز. ${number(REFLECTION_MIN)} حرفًا على الأقل.`)}`,control:textarea({id:"video-reflect",value:text,rows:4,hint:true,attrs:'data-input="video-reflect"'})})}<div>${button(T("Save","حفظ"),{action:"video-save",variant:"primary",icon:"save"})}</div></div>`)}
    ${next?rows([row({path:`/knowledge/video/${next.id}`,title:esc(tr(next.title)),text:T("Next video lesson","درس الفيديو التالي"),mark:icon("video","s"),done:videoDone(next.id),end:icon("chevron-right","s")})]):""}</div>`;
  },
  after({id},v){if(!v)return;setAnswers("video",{questions:v.questions,answers:draft(id).answers,seed:`${id}:${state.progress[id]?.attempts?.length||0}`});if(state.recent[0]?.id!==id)remember("video",id);},
  leave(){result=null;}
};
const finish=(id,before)=>{if(!before&&videoDone(id)){progress(id).completedAt??=new Date().toISOString();addActivity("lesson",12);}};
const save=debounce(()=>persist(),400);
on({
  "click video-play":()=>{document.getElementById("video-slot").outerHTML=`<iframe id="video-slot" style="width:100%;aspect-ratio:16/9;border:0;border-radius:var(--r3);background:#000" src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId(open))}?autoplay=1&rel=0" title="${esc(tr(open.title))}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe>`;document.getElementById("video-slot").focus();},
  "submit video-quiz":async()=>{
    const d=draft(open.id),missing=open.questions.find(q=>!answered(q,d.answers[q.id]));if(missing){toast(T("Answer all questions first.","أجب عن كل الأسئلة أولًا."));document.querySelector(`#video-${CSS.escape(missing.id)} input`)?.focus();return;}
    const before=videoDone(open.id);result=await gradeCheck(open.questions,d.answers,"keys/library.json");const p=progress(open.id);
    p.attempts=[...(p.attempts||[]),{percent:result.percent,at:new Date().toISOString()}].slice(-100);p.bestScore=Math.max(p.bestScore||0,result.percent);finish(open.id,before);persist();return refresh({focus:"#video-result"});
  },
  "click video-retry":()=>{result=null;state.quizDrafts[open.id]={answers:{},order:[]};persist();return refresh({fields:false});},
  "input video-reflect":el=>{state.drafts[`reflect:${open.id}`]=el.value.slice(0,4000);save();fieldError("video-reflect","");},
  "click video-save":()=>{const text=document.getElementById("video-reflect").value.trim();if(!fieldError("video-reflect",text.length<REFLECTION_MIN?T(`Write at least ${number(REFLECTION_MIN)} characters.`,`اكتب ${number(REFLECTION_MIN)} حرفًا على الأقل.`):""))return document.getElementById("video-reflect").focus();const before=videoDone(open.id);progress(open.id).reflection=text.slice(0,4000);delete state.drafts[`reflect:${open.id}`];finish(open.id,before);persist();toast(T("Saved.","تم الحفظ."));return refresh();}
});
