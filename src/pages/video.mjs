import {answered,PASS} from "../core/assess.mjs";
import {esc} from "../core/dom.mjs";
import {academy,details,lessonCard,loadFile} from "../core/content.mjs";
import {REFLECTION_MIN,validYoutubeId} from "../core/engine.mjs";
import {on,refresh} from "../core/kit.mjs";
import {gradeCheck} from "../core/learning.mjs";
import {T,addActivity,dateText,nMinutes,number,persist,persistSoon,remember,state,tr} from "../core/store.mjs";
import {lessonTile,videoCard} from "../ui/cards.mjs";
import {approvalOf} from "../ui/approval.mjs";
import {request,signedIn} from "../core/team.mjs";
import {hueStyle} from "../ui/hues.mjs";
import {icon} from "../ui/icons.mjs";
import {play} from "../ui/sound.mjs";
import {alert,button,external,field,fieldError,rows,row,section,textarea,ticks,toast} from "../ui/components.mjs";
import {markButton} from "../ui/learning.mjs";
import {questionMarkup,setAnswers} from "../ui/questions.mjs";
import {missing} from "./missing.mjs";
import {LANG,allVideos,clipSeen,publisher,videoDone} from "../ui/videos.mjs";

let open=null,result=null;
async function find(id){const clip=details.clips.find(c=>c.id===id);if(clip)return {...clip,clip:true,watch:(await loadFile("clips.json"))[id]};const f=await loadFile("library.json"),v=f.videos.find(x=>x.id===id);return v?{...v,questions:f.questions[id]}:null;}
const progress=id=>state.progress[id]??={attempts:[],bestScore:0,reflection:""};
// Answers live in the same place as in release 3. An unfinished draft of that release starts again,
// because the options got neutral names; results, attempts and reflections are kept.
function draft(id){const d=state.quizDrafts[id];if(d&&!d.optionOrder&&!d.submitted)return d;return state.quizDrafts[id]={answers:{},order:[]};}
const videoId=v=>{const o=state.contentOverrides[v.id]?.youtubeId;return validYoutubeId(o)?o:v.youtubeId;};
export const page={
  details:true,title:(p,v)=>tr(v?.title)||T("Not found","غير موجود"),crumbs:(p,v)=>[[T("Videos","الفيديوهات"),"/knowledge/videos"],[tr(v?.title)||"—"]],
  async load({id}){const [v,said]=await Promise.all([find(id),signedIn()?request("GET",`/videos/${encodeURIComponent(id)}/feedback`).catch(()=>null):null]);return v&&{...v,said};},
  view({id},v){
    if(!v)return missing();open=v;if(v.clip)return clipView(v);const p=state.progress[id]||{},d=draft(id),list=details.videos.lessons,at=list.findIndex(x=>x.id===id),next=list[at+1],text=state.drafts[`reflect:${id}`]??p.reflection??"",cover=allVideos().find(x=>x.id===id);
    return `<div class="page read hue" style="${hueStyle(cover?.hueId||"lead")}">${watchHead(v,cover?.symbol||"clapperboard",esc(tr(details.videos.modules.find(m=>m.id===v.moduleId)?.title)),`${p.attempts?.length?`<span>${icon("list-checks")}${number(p.bestScore)}%</span>`:""}`,v.checkedAt)}
    ${videoDone(id)?alert("ok",T("Completed","مكتمل"),T("Take one idea into your next conversation.","طبّق فكرة واحدة في محادثتك التالية.")):""}
    ${section(T("After this lesson you can","بعد هذا الدرس تستطيع"),ticks(v.objectives))}
    ${section(T("The main ideas","الأفكار الرئيسية"),`<div class="prose stack">${v.brief.map(b=>`<p>${esc(tr(b))}</p>`).join("")}</div><p class="why-line"><b>${T("Try it at work","جرّبه في العمل")}:</b> ${esc(tr(v.application))}</p>`)}
    ${section(T("Check your understanding","اختبر فهمك"),`<form class="quiz" data-form="video-quiz" novalidate>${result?`<div class="result ${result.percent>=PASS?"pass":"retry"}" id="video-result" tabindex="-1" role="status"><div class="score">${number(result.percent)}%</div><p>${T(`${number(result.correct)} of ${number(result.total)} correct.`,`${number(result.correct)} من ${number(result.total)} صحيحة.`)} ${result.percent>=PASS?"":T("You need 80%.","تحتاج 80%.")}</p></div>`:""}${v.questions.map((q,i)=>questionMarkup(q,i,{answer:d.answers[q.id],result:result?.items.find(x=>x.id===q.id)||null,seed:`${id}:${p.attempts?.length||0}`,scope:"video"})).join("")}<div>${result?button(T("Try again","حاول مرة أخرى"),{action:"video-retry",icon:"rotate-ccw"}):button(T("Submit answers","أرسل الإجابات"),{type:"submit",variant:"primary"})}</div></form>`)}
    ${saidBox(v)}
    ${section(T("Your next step","خطوتك التالية"),`<div class="stack">${field({id:"video-reflect",label:T("What will you try, where, and how will you know that it helped?","ماذا ستجرب؟ وأين؟ وكيف ستعرف أنه أفاد؟"),hint:`${icon("lock")} ${T(`Private, on this device. At least ${number(REFLECTION_MIN)} characters.`,`خاص وعلى هذا الجهاز. ${number(REFLECTION_MIN)} حرفًا على الأقل.`)}`,control:textarea({id:"video-reflect",value:text,rows:4,hint:true,attrs:'data-input="video-reflect"'})})}<div>${button(T("Save","حفظ"),{action:"video-save",variant:"primary",icon:"save"})}</div></div>`)}
    ${next?rows([row({path:`/knowledge/video/${next.id}`,title:esc(tr(next.title)),text:T("Next video lesson","درس الفيديو التالي"),mark:icon("video","s"),done:videoDone(next.id),end:icon("chevron-right","s")})]):""}</div>`;
  },
  after({id},v){if(!v)return;if(v.clip)return;setAnswers("video",{questions:v.questions,answers:draft(id).answers,seed:`${id}:${state.progress[id]?.attempts?.length||0}`});remember("video",id);},
  leave(){result=null;}
};
// If a video is gone, slow or without captions, the text carries the same idea. In Team mode a report reaches the content team.
function saidBox(v){
  const s=v.said,lessons=(v.lessons||[]).map(lessonCard).filter(Boolean);
  return `<section class="card stack s video-said no-print"><h2 style="font-size:var(--t-card)">${T("Does it not play, or do you prefer to read?","لا يعمل، أو تفضل القراءة؟")}</h2><p class="small">${v.clip?`${T("The lesson has the same idea as text, with a voice from your device","الدرس يشرح الفكرة نفسها نصًا مع صوت من جهازك")}: ${lessons.map(l=>`<a href="#/lesson/${l.id}">${esc(tr(l.title))}</a>`).join(T(", ","، "))}`:T("The main ideas stand on this page as text. You need no video for the questions.","الأفكار الرئيسية مكتوبة في هذه الصفحة، ولا تحتاج الفيديو للإجابة عن الأسئلة.")}</p>
  ${s?`<div class="actions"><span class="small">${T("Rate it","قيّمه")}</span>${[1,2,3,4,5].map(n=>button(number(n),{action:"video-rate",small:true,attrs:`data-value="${n}" aria-pressed="${s.mine?.rating===n}" aria-label="${T(`${n} of 5`,`${n} من 5`)}"`})).join("")}${button(s.mine?.broken&&!s.mine.solved?T("Reported, thank you","تم الإبلاغ، شكرًا"):T("Report: it does not play","أبلغ: لا يعمل"),{action:"video-broken",small:true,variant:"quiet",icon:"flag",attrs:s.mine?.broken&&!s.mine.solved?"disabled":""})}</div><p class="tiny muted">${s.average===null?T(`Ratings: ${number(s.count)}. The average appears from ${number(s.needed)} on.`,`عدد التقييمات: ${number(s.count)}. يظهر المتوسط بدءًا من ${number(s.needed)}.`):T(`${number(s.average)} of 5 from ${number(s.count)} ratings`,`${number(s.average)} من 5، عدد التقييمات ${number(s.count)}`)}</p>`:""}</section>`;
}
// The player area with its drawn cover. YouTube loads after a press on Play, never before.
function watchHead(v,symbol,kicker,extra,checked){
  const watched=["technical","approved"].includes(approvalOf("video",v.id));
  return `<header class="watch"><div id="video-slot" class="watch-cover"><svg class="vcard-lines" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-opacity=".22" stroke-width="1"><path d="M160 210L320 118M160 176L320 84M160 142L320 50M160 108L320 16M160 210L0 118M160 176L0 84M160 142L0 50M160 108L0 16"/></g></svg><span class="vcard-symbol">${icon(symbol)}</span><button type="button" class="watch-play" data-action="video-play"><span class="vcard-play">${icon("play")}</span><b>${T("Play video","تشغيل الفيديو")}</b></button></div>
  <div class="watch-text"><span class="lcard-kicker">${kicker}</span><h1 tabindex="-1">${esc(tr(v.title))}</h1><div class="meta"><span>${icon("circle-play")}<bdi>${esc(publisher(v.source))}</bdi></span><span>${icon("languages")}${LANG()[v.language]}</span>${v.minutes?`<span>${icon("clock")}${nMinutes(v.minutes)}</span>`:""}${extra}<span class="mark-cell">${markButton("video",v.id,false)}</span></div>
  <p class="tiny muted">${T(`YouTube receives technical data such as your IP address only after you press Play. Title, publisher and length were looked up on ${dateText(checked)}. ${watched?"A reviewer of KAD has watched all of it. ":"Nobody at KAD has watched all of it yet. "}Captions and playback in your country were not checked. Ask the publisher before you use it in formal company training.`,`يستقبل يوتيوب بيانات تقنية مثل عنوان IP بعد الضغط على «تشغيل» فقط. تم التحقق من العنوان والناشر والمدة في ${dateText(checked)}. ${watched?"شاهده مراجع من كاد كاملًا. ":"لم يشاهده أحد في كاد كاملًا بعد. "}لم يتم التحقق من الترجمة أو التشغيل في بلدك. ارجع إلى الناشر قبل استخدامه في تدريب رسمي للشركة.`)} ${external(`https://www.youtube.com/watch?v=${videoId(v)}`,T("Open on YouTube","افتح على يوتيوب"))}</p></div></header>`;
}
// A clip belongs to one or more lessons: what to look for, then on to the lesson.
function clipView(v){
  const seen=clipSeen(v.id),lessons=v.lessons.map(lessonCard).filter(Boolean),more=allVideos().filter(x=>x.course===v.course&&x.id!==v.id).slice(0,8);
  return `<div class="page hue" style="${hueStyle(v.course)}">${watchHead(v,lessons[0]?.icon||"clapperboard",esc(tr(academy(v.course)?.title)),"",v.checked)}
  <div class="split">${section(T("What to look for","ما تنتبه له"),ticks(v.watch,"eye"))}<div class="card stack"><h2 style="font-size:var(--t-card)">${seen?T("Watched","شاهدته"):T("Finished watching?","أنهيت المشاهدة؟")}</h2><p class="small soft">${T("Watching is optional. The lesson behind it is what counts.","المشاهدة اختيارية، والدرس المرتبط به هو ما يُحسب.")}</p>${seen?`<p class="ok-text">${icon("circle-check","s")} ${T("Marked as watched","مسجل كمشاهَد")}</p>`:button(T("Mark as watched","سجّله كمشاهَد"),{action:"clip-seen",variant:"primary",icon:"check"})}</div></div>
  ${section(T("The lesson behind it","الدرس المرتبط به"),`<div class="shelf">${lessons.map(l=>lessonTile(l.id)).join("")}</div>`)}
  ${saidBox(v)}
  ${more.length?section(T("More on this topic","المزيد في هذا الموضوع"),`<div class="shelf videos">${more.map(videoCard).join("")}</div>`):""}</div>`;
}
const finish=(id,before)=>{if(!before&&videoDone(id)){progress(id).completedAt??=new Date().toISOString();addActivity("lesson",12);}};
const save=persistSoon;
on({
  "click clip-seen":()=>{state.activities[`clip:${open.id}`]={done:true,at:new Date().toISOString(),right:0,total:0};addActivity("activity",5);persist();play("right");return refresh();},
  "click video-rate":async el=>{await request("PUT",`/videos/${encodeURIComponent(open.id)}/feedback`,{rating:Number(el.dataset.value)});return refresh();},"click video-broken":async()=>{await request("PUT",`/videos/${encodeURIComponent(open.id)}/feedback`,{broken:true});toast(T("Thank you. The content team was told.","شكرًا. وصل البلاغ إلى فريق المحتوى."));return refresh();},
  "click video-play":()=>{document.getElementById("video-slot").outerHTML=`<iframe id="video-slot" class="watch-cover" src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId(open))}?autoplay=1&rel=0" title="${esc(tr(open.title))}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe>`;document.getElementById("video-slot").focus();},
  "submit video-quiz":async()=>{
    const d=draft(open.id),missing=open.questions.find(q=>!answered(q,d.answers[q.id]));if(missing){toast(T("Answer all questions first.","أجب عن كل الأسئلة أولًا."));document.querySelector(`#video-${CSS.escape(missing.id)} input`)?.focus();return;}
    const before=videoDone(open.id);result=await gradeCheck(open.questions,d.answers,"keys/library.json");const p=progress(open.id);
    p.attempts=[...(p.attempts||[]),{percent:result.percent,at:new Date().toISOString()}].slice(-100);p.bestScore=Math.max(p.bestScore||0,result.percent);finish(open.id,before);persist();return refresh({focus:"#video-result"});
  },
  "click video-retry":()=>{result=null;state.quizDrafts[open.id]={answers:{},order:[]};persist();return refresh({fields:false});},
  "input video-reflect":el=>{state.drafts[`reflect:${open.id}`]=el.value.slice(0,4000);save();fieldError("video-reflect","");},
  "click video-save":()=>{const text=document.getElementById("video-reflect").value.trim();if(!fieldError("video-reflect",text.length<REFLECTION_MIN?T(`Write at least ${number(REFLECTION_MIN)} characters.`,`اكتب ${number(REFLECTION_MIN)} حرفًا على الأقل.`):""))return document.getElementById("video-reflect").focus();const before=videoDone(open.id);progress(open.id).reflection=text.slice(0,4000);delete state.drafts[`reflect:${open.id}`];finish(open.id,before);persist();toast(T("Saved.","تم الحفظ."));return refresh();}
});
