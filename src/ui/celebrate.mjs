// The moment when something is finished: paper in the colours of the course, and the new certificate.
import {markAwards,newAwards} from "../core/awards.mjs";
import {esc} from "../core/dom.mjs";
import {T,state,tr} from "../core/store.mjs";
import {linkButton,openDialog} from "./components.mjs";
import {hue,hueStyle} from "./hues.mjs";
import {icon} from "./icons.mjs";
import {buildingSvg,stairsSvg} from "./iso.mjs";
import {play} from "./sound.mjs";
import {specTown} from "./cards.mjs";
import {specialization,track} from "../core/content.mjs";
const calm=()=>state.reducedMotion||matchMedia("(prefers-reduced-motion: reduce)").matches;
export function confetti(id="lead",count=120,host=document.body){
  if(calm())return;const h=hue(id),colors=[h.a,h.m,h.b,"#F0384A","#FFC247","#FFFFFF"],canvas=document.createElement("canvas"),pen=canvas.getContext("2d");
  canvas.className="confetti";canvas.setAttribute("aria-hidden","true");const w=canvas.width=innerWidth,hh=canvas.height=innerHeight;host.appendChild(canvas);
  const bits=Array.from({length:count},(_,i)=>({x:w*(.5+(Math.random()-.5)*.3),y:hh*.42,vx:(Math.random()-.5)*w*.019,vy:-(5+Math.random()*13)*Math.min(1.15,hh/760),s:6+Math.random()*7,a:Math.random()*6,va:(Math.random()-.5)*.34,c:colors[i%colors.length],tilt:Math.random()}));
  let start=0;const draw=now=>{
    start||=now;const t=(now-start)/1000;pen.clearRect(0,0,w,hh);
    for(const b of bits){b.vy+=.34;b.vx*=.988;b.x+=b.vx;b.y+=b.vy;b.a+=b.va;pen.save();pen.globalAlpha=Math.max(0,Math.min(1,3.2-t));pen.translate(b.x,b.y);pen.rotate(b.a);pen.scale(1,Math.abs(Math.sin(b.a*2+b.tilt*6)));pen.fillStyle=b.c;pen.beginPath();pen.moveTo(-b.s*.87,0);pen.lineTo(0,-b.s*.5);pen.lineTo(b.s*.87,0);pen.lineTo(0,b.s*.5);pen.fill();pen.restore();}
    if(t<3.2&&canvas.isConnected)requestAnimationFrame(draw);else canvas.remove();
  };
  requestAnimationFrame(draw);
}
export const awardArt=(a,mode="model")=>a.kind==="spec"?specTown(specialization(a.id),{mode:"night"}):a.kind==="track"?stairsSvg(track(a.id).lessons.length,a.hue,{mode}):buildingSvg(a.kind==="library"?"lead":a.id,{mode});
// Shows the certificates that became ready since the last visit. The largest one comes first.
export function celebrateAwards(){
  const list=newAwards();if(!list.length||document.querySelector("dialog[open]"))return false;
  const order={spec:0,course:1,track:2,library:3},sorted=[...list].sort((a,b)=>order[a.kind]-order[b.kind]),a=sorted[0],more=sorted.slice(1);markAwards(list);
  const kind={spec:T("Specialization certificate","شهادة إتمام التخصص"),course:T("Course certificate","شهادة كورس"),track:T("Track certificate","شهادة مسار"),library:T("Certificate","شهادة")};
  openDialog({title:T("Congratulations!","مبروك!"),body:`<div class="award hue" style="${hueStyle(a.hue)}"><div class="award-art${a.kind==="spec"?" night":""}">${awardArt(a)}</div><div class="award-text"><span class="tag gold">${icon("award")}${kind[a.kind]}</span><h3>${esc(tr(a.title))}</h3><p>${a.kind==="spec"?T("You completed every course of this specialization. The specialization certificate names them all.","أكملت كل كورسات هذا التخصص، وشهادة إتمام التخصص تذكرها كلها."):a.kind==="track"?T("You finished every lesson of this track.","أنهيت كل دروس هذا المسار."):T("You finished the course and passed its final test.","أنهيت الكورس واجتزت اختباره النهائي.")}</p>${more.length?`<p class="small soft">${T("Also ready","جاهزة أيضًا")}: ${more.slice(0,4).map(x=>`<a href="#/certificate/${x.ref}">${esc(tr(x.title))}</a>`).join(T(", ","، "))}</p>`:""}</div></div>`,foot:linkButton(`/certificate/${a.ref}`,T("Open my certificate","افتح شهادتي"),{variant:"primary big",icon:"award",attrs:'data-close autofocus'})});
  document.querySelector("#dialog [data-close]")?.addEventListener("click",()=>document.getElementById("dialog")?.close());for(const link of document.querySelectorAll("#dialog .award a"))link.addEventListener("click",()=>document.getElementById("dialog")?.close());
  play("award");confetti(a.kind==="spec"?"lead":a.hue,a.kind==="spec"?220:140,document.getElementById("dialog"));return true;
}
