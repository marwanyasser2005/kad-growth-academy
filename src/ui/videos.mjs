// All videos in one list: the video lessons of the leadership library and the clips that belong to courses.
import {catalog,details,lessonCard} from "../core/content.mjs";
import {esc} from "../core/dom.mjs";
import {lessonComplete} from "../core/engine.mjs";
import {T,isDone,nMinutes,state,tr} from "../core/store.mjs";
import {external} from "./components.mjs";
import {icon} from "./icons.mjs";
// The leadership library has nine chapters. Each one borrows a colour family and has a symbol.
const CHAPTERS={essentials:["lead","flag"],"self-awareness":["innovation","compass"],"emotional-intelligence":["soft","heart-pulse"],communication:["digital","messages-square"],trust:["practice","handshake"],delegation:["pm","hand-helping"],feedback:["ai","message-square-heart"],conflict:["aieng","scale"],teams:["business","users-round"]};
export const LANG=()=>({ar:T("Arabic","عربي"),en:T("English","إنجليزي")});
// The leadership library names its publishers in English only.
export const publisher=source=>source==="Edraak"?T("Edraak","إدراك"):tr(source);
// Videos in the language of the page stand first.
const mine=list=>[...list].sort((a,b)=>(b.language===state.language)-(a.language===state.language));
const seenKey=id=>`clip:${id}`;
export const clipSeen=id=>Boolean(state.activities[seenKey(id)]?.done);
export const videoDone=id=>lessonComplete(state.progress[id]);
export function allVideos(){
  const library=details.videos.lessons.map(v=>{const [hueId,symbol]=CHAPTERS[v.moduleId]||["lead","clapperboard"];return {kind:"lesson",id:v.id,path:`/knowledge/video/${v.id}`,title:esc(tr(v.title)),text:`${v.title.en} ${v.title.ar} ${v.source}`,source:publisher(v.source),language:v.language,minutes:v.minutes,hueId,symbol,course:"lead",lessons:[],done:videoDone(v.id)};});
  const clips=details.clips.map(c=>({kind:"clip",id:c.id,path:`/knowledge/video/${c.id}`,title:esc(tr(c.title)),text:`${c.title.en} ${c.title.ar} ${c.source.en} ${c.source.ar}`,source:publisher(c.source),language:c.language,minutes:c.minutes,hueId:c.course,symbol:lessonCard(c.lessons[0])?.icon||"clapperboard",course:c.course,lessons:c.lessons,done:clipSeen(c.id)}));
  return mine([...clips,...library]);
}
export const hasVideo=l=>Boolean(l.video||details?.clips.some(c=>c.lessons.includes(l.id)));
// The videos of one lesson: the one that its text names, and the clips that belong to it.
export function lessonVideos(l){
  const known=l.video&&details.videos.lessons.find(v=>v.youtubeId===l.video.youtubeId);
  return mine([...(l.video?[{title:l.title,...known,...l.video}]:[]),...details.clips.filter(c=>c.lessons.includes(l.id))]);
}
export const videoButtons=(list,action)=>`<div class="play-videos">${list.map(v=>`<div class="play-video"><button type="button" data-action="${action}" data-value="${esc(v.youtubeId)}" data-title="${esc(tr(v.title))}"><span class="vcard-play">${icon("play")}</span><span><b>${esc(tr(v.title))}</b><small><bdi>${esc(publisher(v.source))}</bdi>${v.language?`<span>${LANG()[v.language]}</span>`:""}${v.minutes?`<span>${nMinutes(v.minutes)}</span>`:""}</small></span></button></div>`).join("")}</div>`;
// The button gives way to the player of YouTube. Nothing is asked from YouTube before that.
export function openVideo(el){
  const {value,title}=el.dataset,box=el.closest(".play-video");
  box.innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(value)}?autoplay=1&rel=0" title="${esc(title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe><p class="small">${external(`https://www.youtube.com/watch?v=${encodeURIComponent(value)}`,T("Open on YouTube","افتح على يوتيوب"))}</p>`;
  box.querySelector("iframe").focus();
}
// A few videos for the home page: those that belong to suggested lessons first, in the language of the page, one per course.
export function videoPicks(suggested=[],limit=8){
  const place=new Map(suggested.slice(0,40).map((x,i)=>[x.lesson.id,i])),near=v=>Math.min(99,...v.lessons.filter(l=>!isDone(l)).map(l=>place.get(l)??99)),order=new Map(catalog.academies.map((a,i)=>[a.id,i])),count=new Map();
  return allVideos().filter(v=>!v.done).map((v,i)=>({v,score:near(v)+(v.language===state.language?0:30)+(v.kind==="clip"?0:8)+(order.get(v.course)||0)*.1+i*.001})).sort((a,b)=>a.score-b.score)
    .filter(({v})=>{const n=count.get(v.course)||0;count.set(v.course,n+1);return n<2;}).slice(0,limit).map(x=>x.v);
}
