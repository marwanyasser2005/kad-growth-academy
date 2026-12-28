// Picture cards: courses, lessons, videos and specializations. The drawing carries the colour of the course.
import {cls,esc} from "../core/dom.mjs";
import {academy,academyLessons,catalog,lessonCard,moduleOf} from "../core/content.mjs";
import {T,academyRecordReady,academyState,groupPercent,isDone,isStarted,nCourses,nLessons,nMinutes,nTime,number,outOf,tr} from "../core/store.mjs";
import {bar,tag} from "./components.mjs";
import {SPRITE,icon} from "./icons.mjs";
import {hue,hueStyle} from "./hues.mjs";
import {buildingSvg,plates,stairsSvg,town} from "./iso.mjs";
import {hasVideo} from "./videos.mjs";

// How far a course is, seen as a building: lessons first, and the roof waits for the final test.
export const heightOf=a=>{const s=academyState(a);return academyRecordReady(a)?1:Math.min(.99,s.percent/100);};
export function ring(value,label,{size=88,text=`${number(Math.round(value))}%`,small=""}={}){
  const r=(size-10)/2,len=2*Math.PI*r,v=Math.max(0,Math.min(100,value));
  return `<span class="ring" role="img" aria-label="${esc(label)}" style="width:${size}px;height:${size}px"><svg viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle cx="${size/2}" cy="${size/2}" r="${r}" class="track"/>${v?`<circle cx="${size/2}" cy="${size/2}" r="${r}" class="value" stroke-dasharray="${(len*v/100).toFixed(1)} ${len.toFixed(1)}"/>`:""}</svg><span><b>${text}</b>${small?`<small>${small}</small>`:""}</span></span>`;
}
export function courseCard(a,{note=""}={}){
  const s=academyState(a),ready=academyRecordReady(a),h=hue(a.id);
  return `<article class="ccard hue" style="${hueStyle(a.id)}"><div class="ccard-art${h.o==="#FFFFFF"?"":" pale"}" data-code="${esc(a.code)}">${buildingSvg(a.id,{mode:"model",progress:s.done?heightOf(a):1})}${ready?`<span class="ccard-seal">${icon("award")}</span>`:""}</div>
  <div class="ccard-body"><h3><a class="cover-link" href="#/academies/${a.id}">${esc(tr(a.title))}</a></h3><p class="ccard-text">${note||esc(tr(a.summary))}</p><div class="ccard-foot"><span class="meta"><span>${icon("book-open")}${nLessons(s.lessons)}</span><span>${icon("clock")}${nTime(s.minutes)}</span></span>${s.done?`<span class="progress-line">${bar(s.percent,tr(a.title))}<span>${ready?T("Certificate ready","الشهادة جاهزة"):`${number(s.percent)}%`}</span></span>`:""}</div></div></article>`;
}
export function trackCard(t){
  const done=t.lessons.filter(isDone).length,n=t.lessons.length,id=t.hue||t.id,h=hue(id);
  return `<article class="ccard hue" style="${hueStyle(id)}"><div class="ccard-art${h.o==="#FFFFFF"?"":" pale"}">${stairsSvg(n,id,{mode:"model",done:done||n})}${done===n?`<span class="ccard-seal">${icon("award")}</span>`:""}</div><div class="ccard-body"><h3><a class="cover-link" href="#/tracks/${t.id}">${esc(tr(t.title))}</a></h3><p class="ccard-text">${esc(tr(t.summary))}</p><div class="ccard-foot"><span class="meta"><span>${icon("book-open")}${nLessons(n)}</span><span>${icon("clock")}${nTime(t.lessons.reduce((m,x)=>m+(lessonCard(x)?.minutes||0),0))}</span></span>${done?`<span class="progress-line">${bar(done/n*100,tr(t.title))}<span>${done===n?T("Certificate ready","الشهادة جاهزة"):outOf(done,n)}</span></span>`:""}</div></div></article>`;
}
// The picture of one lesson: plates in the colour of its course with a symbol of its own.
export const lessonArt=(lesson,extra="")=>plates(lesson.academy,lesson.icon||academy(lesson.academy)?.icon||"book-open",SPRITE,{cls:extra});
export function lessonTile(id,{note="",number:n=""}={}){
  const l=lessonCard(id);if(!l)return "";const done=isDone(id),m=moduleOf(l);
  return `<article class="lcard hue" style="${hueStyle(l.academy)}"><div class="lcard-art">${lessonArt(l)}${n===""?"":`<span class="lcard-n">${number(n)}</span>`}${done?`<span class="lcard-done">${icon("check")}</span>`:hasVideo(l)?`<span class="lcard-video">${icon("clapperboard")}<span class="sr">${T("With a video","معه فيديو")}</span></span>`:""}</div>
  <div class="lcard-body"><span class="lcard-kicker">${esc(tr(m?.academy.title)||"")}</span><h3><a class="cover-link" href="#/lesson/${id}">${esc(tr(l.title))}</a></h3>${note?`<p>${note}</p>`:""}<span class="meta"><span>${icon("clock")}${nMinutes(l.minutes)}</span>${done?`<span class="ok-text">${T("Completed","مكتمل")}</span>`:isStarted(id)?`<span class="a-text">${T("In progress","قيد التقدم")}</span>`:""}</span></div></article>`;
}
// Covers are drawn here. Nothing is loaded from YouTube before somebody presses Play.
export function videoCard({path,title,source,language,minutes=0,hueId="soft",symbol="play",done=false}){
  return `<article class="vcard hue" style="${hueStyle(hueId)}"><div class="vcard-art${hue(hueId).o==="#FFFFFF"?"":" pale"}"><svg class="vcard-lines" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-opacity=".22" stroke-width="1.5"><path d="M160 210L320 118M160 176L320 84M160 142L320 50M160 108L320 16M160 210L0 118M160 176L0 84M160 142L0 50M160 108L0 16"/></g></svg><span class="vcard-symbol">${icon(symbol)}</span><span class="vcard-play">${icon("play")}</span><span class="vcard-lang">${language==="ar"?"عربي":"English"}</span>${done?`<span class="lcard-done">${icon("check")}</span>`:""}</div><div class="vcard-body"><h3><a class="cover-link" href="#${path}">${title}</a></h3><p><span>${icon("circle-play","s")}<bdi>${esc(source)}</bdi></span>${minutes?`<span>${icon("clock","s")}${nMinutes(minutes)}</span>`:""}</p></div></article>`;
}
export function specState(s){
  const courses=s.courses.map(academy).filter(Boolean),states=courses.map(a=>({a,...academyState(a),ready:academyRecordReady(a)})),lessons=states.reduce((n,x)=>n+x.lessons,0),done=states.reduce((n,x)=>n+x.done,0);
  return {courses:states,lessons,done,minutes:courses.flatMap(academyLessons).reduce((n,l)=>n+l.minutes,0),finished:states.filter(x=>x.ready).length,ready:states.length>0&&states.every(x=>x.ready),percent:groupPercent(courses)};
}
export const specTown=(s,{links=false,mode="night",u=20}={})=>town(s.courses.map(academy).filter(Boolean).map(a=>({id:a.id,title:esc(tr(a.title)),progress:heightOf(a),...(links?{path:`/academies/${a.id}`,note:esc(tr(a.title))}:{})})),{columns:s.courses.length,mode,u});
export function specCard(s,{badge="",big=false}={}){
  const x=specState(s);
  return `<article class="${cls("scard hue",big&&"big")}" style="${hueStyle(s.hue)}"><div class="scard-art">${specTown(s)}</div><div class="scard-body">${badge?tag(badge,"gold","sparkles"):""}<h3><a class="cover-link" href="#/specializations/${s.id}">${esc(tr(s.title))}</a></h3><p>${esc(tr(s.short))}</p><ul class="scard-list">${x.courses.map(c=>`<li class="hue${c.ready?" is-done":""}" style="${hueStyle(c.a.id)}">${icon(c.ready?"circle-check":c.a.icon,"s")}<span>${esc(tr(c.a.title))}</span></li>`).join("")}</ul><div class="scard-foot"><span class="meta"><span>${icon("building-2")}${nCourses(x.courses.length)}</span><span>${icon("clock")}${nTime(x.minutes)}</span></span>${x.done?`<span class="progress-line">${bar(x.percent,tr(s.title))}<span>${number(x.percent)}%</span></span>`:""}</div></div></article>`;
}
// The specialization that fits best: what somebody has started, then the career stage, then the courses of the suggestions.
export function bestSpecialization(stageId,suggested=[]){
  const own=new Map();for(const id of suggested){const l=lessonCard(id);if(l)own.set(l.academy,(own.get(l.academy)||0)+1);}
  return [...catalog.specializations].map((s,i)=>{const x=specState(s);return {s,x,score:(x.ready?-100:0)+x.percent*.8+(stageId&&s.stages?.includes(stageId)?12:0)+s.courses.reduce((n,c)=>n+Math.min(6,own.get(c)||0),0)-i*.01};}).sort((a,b)=>b.score-a.score)[0]?.s||null;
}
