// Draws the certificates as one SVG picture: for the screen, for printing and for the PNG and PDF files.
// The text comes from the record. The certificate can be in another language than the page.
import {esc} from "../core/dom.mjs";
import {skill,track} from "../core/content.mjs";
import {dateText,nCourses,nHours,nLessons,gen} from "../core/store.mjs";
import {CORNER,MARK,RED,markAt} from "./brand.mjs";
import {hue} from "./hues.mjs";
import {building,paint,stairs} from "./iso.mjs";
import {qrPath} from "./qr.mjs";

const INK="#14163A",SOFT="#474A6E",QUIET="#62668A",f=n=>Math.round(n*10)/10;
export const FONT="Alexandria, 'Plus Jakarta Sans', sans-serif";
let pen=null;
// Width of a text in the fonts of the page. The browser measures it.
export function measure(text,size,weight){pen??=document.createElement("canvas").getContext("2d");pen.font=`${weight} ${size}px ${FONT}`;return pen.measureText(text).width;}
// The largest size up to max at which a text fits.
const fit=(text,max,width,weight)=>Math.max(13,Math.min(max,Math.floor(max*width/Math.max(1,measure(text,max,weight)))));
const T=(x,y,text,{s=24,w=400,fill=INK,a="start",rtl=false,ls=0,o=1,mono=false,cls=""}={})=>`<text${cls?` class="${cls}"`:""} x="${f(x)}" y="${f(y)}" font-size="${s}" font-weight="${w}" fill="${fill}" text-anchor="${a}"${rtl?' direction="rtl"':""}${ls?` letter-spacing="${ls}"`:""}${o<1?` opacity="${o}"`:""}${mono?' font-family="ui-monospace,Consolas,Menlo,monospace"':""}>${esc(text)}</text>`;
// Fine lines like those on a banknote.
function rosette(cx,cy,R,n,k,amp,stroke,w,o){
  let out="";
  for(let i=0;i<k;i++){const ph=i/k*Math.PI*2;let d="";for(let t=0;t<360;t+=1.5){const th=t/180*Math.PI,r=R*(1-amp+amp*Math.sin(n*th+ph));d+=`${t?"L":"M"}${f(cx+r*Math.cos(th))} ${f(cy+r*Math.sin(th))}`;}out+=`${d}Z`;}
  return `<path d="${out}" fill="none" stroke="${stroke}" stroke-width="${w}" opacity="${o}"/>`;
}
function seal(cx,cy,R,id){
  const n=40,k=R/104;let d="";for(let t=0;t<n*4;t++){const th=t/(n*2)*Math.PI,r=R*(1+.035*Math.cos(n*th));d+=`${t?"L":"M"}${f(cx+r*Math.cos(th))} ${f(cy+r*Math.sin(th))}`;}
  return `<path d="${d}Z" fill="url(#gold-${id})"/><circle cx="${cx}" cy="${cy}" r="${f(R*.9)}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.5"/><circle cx="${cx}" cy="${cy}" r="${f(R*.66)}" fill="${INK}"/><circle cx="${cx}" cy="${cy}" r="${f(R*.61)}" fill="none" stroke="url(#gold-${id})" stroke-width="2"/><path id="ring-${id}" d="M${f(cx-R*.735)} ${cy}a${f(R*.735)} ${f(R*.735)} 0 1 1 ${f(R*1.47)} 0a${f(R*.735)} ${f(R*.735)} 0 1 1 ${f(-R*1.47)} 0" fill="none"/><text font-size="${f(R*.135)}" font-weight="800" fill="#5B3F05" letter-spacing="${f(R*.021)}"><textPath href="#ring-${id}" startOffset="0" textLength="${f(R*.735*Math.PI*2*.985)}">KAD ELEVATE ACADEMY ★ LEARN ★ BUILD ★ RISE ★ </textPath></text>
  <g transform="translate(${cx} ${cy}) scale(${f(k*100)/100})"><g transform="translate(-37 -14) scale(${f(74/122*1000)/1000})"><path fill="#fff" d="${MARK}"/><path fill="${RED}" d="${CORNER}"/></g><path d="M-26 34l7 -10l7 10zM-7 34l7 -14l7 14zM12 34l7 -10l7 10z" fill="url(#gold-${id})"/></g>`;
}
const defs=(id,h)=>`<linearGradient id="gold-${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#A8771B"/><stop offset=".28" stop-color="#F2D27A"/><stop offset=".48" stop-color="#FFF3C8"/><stop offset=".68" stop-color="#DDAA3E"/><stop offset="1" stop-color="#8F6212"/></linearGradient><pattern id="grid-${id}" width="34" height="34" patternUnits="userSpaceOnUse"><path d="M34 0H0V34" fill="none" stroke="${h.a}" stroke-opacity=".07" stroke-width="1"/></pattern><pattern id="wave-${id}" width="48" height="26" patternUnits="userSpaceOnUse"><path d="M0 13C8 -3 16 -3 24 13S40 29 48 13M0 13C8 29 16 29 24 13S40 -3 48 13M0 13C8 5 16 5 24 13S40 21 48 13" fill="none" stroke="${h.a}" stroke-opacity=".55" stroke-width="1"/></pattern>`;
// Written words of a certificate in its own language.
function words(lang){
  const L=(en,ar)=>lang==="ar"?ar:en,about=minutes=>`${L("about","نحو")} ${gen(nHours(Math.max(1,Math.round(minutes/60)),lang))}`;
  return {L,about,date:at=>dateText(at||new Date().toISOString(),{day:"numeric",month:"long",year:"numeric"},lang),lessons:n=>nLessons(n,lang),courses:n=>nCourses(n,lang),pick:pair=>pair?.[lang]||pair?.en||""};
}
const note=(L,verified)=>verified?L("Issued by the company’s KAD ELEVATE server. An internal certificate, not a professional license or an external accreditation.","صادرة عن خادم KAD ELEVATE في الشركة. شهادة داخلية وليست ترخيصًا مهنيًا أو اعتمادًا خارجيًا.")
  :L("A personal record from this device, not verified by anyone. Not a professional license or an external accreditation.","سجل شخصي من هذا الجهاز لم يتحقق منه أحد. ليست ترخيصًا مهنيًا أو اعتمادًا خارجيًا.");
const signature=(x,y,w,label,rtl,size=18)=>`<path d="M${f(x)} ${y}h${f(w)}" stroke="${INK}" stroke-opacity=".55" stroke-width="1.5"/>${T(x+w/2,y+size+7,label,{s:size,w:500,fill:QUIET,a:"middle",rtl})}`;
const code=(x,y,size,url)=>{const d=url&&qrPath(url,size);return d?`<g transform="translate(${f(x)} ${f(y)})"><rect x="-8" y="-8" width="${size+16}" height="${size+16}" fill="#fff"/><path d="${d}" fill="${INK}"/></g>`:"";};
// A sample shows what a certificate will look like. It carries the word in large letters and no name.
const sample=(L,w,h,size)=>`<g transform="translate(${w/2} ${h/2}) rotate(-24)" opacity=".2">${[-1,0,1].map(i=>T(0,i*size*1.9+size*.35,L("SAMPLE  ·  SAMPLE  ·  SAMPLE","نموذج  ·  نموذج  ·  نموذج"),{s:size,w:800,a:"middle",fill:RED,rtl:L("","ar")==="ar"})).join("")}</g>`;
let copies=0;

// ---- One track or one course ----
function small(a,o){
  const {L,about,date,lessons,pick}=words(o.lang),W=1684,H=1190,rtl=o.lang==="ar",h=hue(a.hue),PW=566,id=`c${++copies}`,px=rtl?0:W-PW,edge=rtl?PW:W-PW,S=rtl?W-112:112,sx=n=>rtl?S-n:S+n,width=W-PW-112-104;
  const t=(x,y,text,opt={})=>T(sx(x),y,text,{rtl,...opt}),title=pick(a.title),name=o.name||L("Your name","اسمك"),isTrack=a.kind==="track";
  const heading=isTrack?L("Track certificate","شهادة إتمام مسار"):L("Certificate of completion","شهادة إتمام كورس"),other=isTrack?(rtl?"TRACK CERTIFICATE":"شهادة إتمام مسار"):(rtl?"CERTIFICATE OF COMPLETION":"شهادة إتمام كورس");
  const facts=[...(a.minutes?[[L("Learning time","ساعات التعلم"),about(a.minutes)]]:[]),[L("Lessons","الدروس"),lessons(a.lessons)],[a.kind==="course"?L("Final test","الاختبار النهائي"):L("Average score","متوسط النتائج"),o.sample?"—":`${a.score}%`],[L("Completed on","تاريخ الإتمام"),o.sample?"—":date(o.at||a.at)]];
  const share=facts.map((_,i)=>i===facts.length-1?1.32:.89),whole=share.reduce((x,y)=>x+y,0),cy=832;let used=0;
  const wide=share.map(v=>v/whole*width),vs=Math.min(...facts.map((c,i)=>fit(c[1],31,wide[i]-34,700)));
  const cells=facts.map(([label,value],i)=>{const x0=sx(used),gap=i?20:0,x=rtl?x0-gap:x0+gap;used+=wide[i];return `${i?`<path d="M${f(x0)} ${cy}v112" stroke="${INK}" stroke-opacity=".22" stroke-width="1.5"/>`:""}${T(x,cy+38,label,{s:20,w:500,fill:QUIET,rtl})}${T(x,cy+82,value,{s:vs,w:700,rtl})}`;}).join("");
  const skills=a.skills.map(s=>pick(skill(s)?.title)).filter(Boolean).join("  ·  "),skillLine=skills&&`${L("Skills","المهارات")}: ${skills}`,colors=paint(a.hue,"model"),art=isTrack?stairs(track(a.id)?.lessons.length||a.lessons,{colors,u:66}):building(a.kind==="library"?"lead":a.id,{colors,u:66});
  const free=(o.url?130:0)+(o.sign?300:0),signX=rtl?S-width+(o.url?130:0):S+width-260-(o.url?130:0);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="${FONT}" direction="ltr" role="img" aria-label="${esc(`${heading}: ${title}. ${name}`)}"><defs>${defs(id,h)}</defs>
  <rect width="${W}" height="${H}" fill="#fff"/><rect width="${W}" height="${H}" fill="url(#grid-${id})"/>
  <rect x="${rtl?PW:0}" y="0" width="${W-PW}" height="26" fill="url(#wave-${id})"/><g transform="translate(0 ${H-26})"><rect x="${rtl?PW:0}" y="0" width="${W-PW}" height="26" fill="url(#wave-${id})"/></g>
  <path d="${rtl?`M${W} 0h-150l150 150z`:"M0 0h150L0 150z"}" fill="${RED}"/>
  <svg x="${px}" y="0" width="${PW}" height="${H}" viewBox="0 0 ${PW} ${H}"><rect width="${PW}" height="${H}" fill="${h.p}"/>${rosette(PW/2,650,470,12,9,.2,h.o,1.2,.2)}<g transform="translate(${PW/2} 818)">${[5.2,4.2,3.2].map((s,i)=>`<path d="M${f(-s*114.3)} 0L0 ${f(-s*66)}L${f(s*114.3)} 0L0 ${f(s*66)}Z" fill="none" stroke="${h.o}" stroke-opacity="${f((.16+i*.08)*100)/100}" stroke-width="1.5"/>`).join("")}${art}</g>${T(PW/2,176,a.code,{s:Math.min(112,fit(a.code,112,PW-130,800)),w:800,fill:h.o,a:"middle",o:.2,ls:6})}${T(PW/2,1116,"kadesigns · elevate",{s:19,w:600,fill:h.o,a:"middle",o:.85,ls:3})}</svg>
  ${markAt(rtl?S-168:S,112,168)}<path d="M${sx(194)} 112v63" stroke="${INK}" stroke-opacity=".3" stroke-width="2"/>${T(sx(216),138,"ELEVATE",{s:24,w:800,a:rtl?"end":"start",ls:2})}${T(sx(216),170,L("Learning academy","أكاديمية التعلم والتطوير"),{s:19,w:500,fill:QUIET,rtl})}
  ${t(0,318,heading,{s:fit(heading,88,width-100,800),w:800})}${T(sx(4),380,other,{s:rtl?23:26,w:600,fill:h.a,rtl:!rtl,a:"end",ls:rtl?5:0})}
  ${t(0,462,L("This certificate is presented to","تُمنح هذه الشهادة إلى"),{s:25,fill:SOFT})}${t(0,560,name,{s:fit(name,82,width,800),w:800,o:o.name?1:.35})}
  <path d="M${sx(0)} 602H${sx(width)}M${sx(0)} 592v20M${sx(width)} 592v20" stroke="${h.a}" stroke-width="2.5"/><path d="M${sx(0)} 602h${rtl?-120:120}" stroke="${RED}" stroke-width="6"/>
  ${t(0,664,{course:L("for completing every requirement of the course","لإتمام جميع متطلبات كورس"),track:L("for completing every lesson of the track","لإتمام جميع دروس مسار"),library:L("for completing the video lessons, the written cases and the challenge of","لإتمام دروس الفيديو والحالات المكتوبة وتحدي")}[a.kind],{s:25,fill:SOFT})}${t(0,740,title,{s:fit(title,58,width,700),w:700,fill:h.a})}${skillLine?t(0,790,skillLine,{s:fit(skillLine,21,width,400),fill:QUIET}):""}
  <path d="M${sx(0)} ${cy}H${sx(width)}M${sx(0)} ${cy+112}H${sx(width)}" stroke="${INK}" stroke-opacity=".22" stroke-width="1.5"/>${cells}
  ${T(sx(0),1006,L("Certificate no.","رقم الشهادة"),{s:18,w:500,fill:QUIET,rtl})}${T(sx(0),1040,o.number,{s:23,w:700,a:rtl?"end":"start",mono:true})}
  ${code(rtl?S-width:S+width-104,982,104,o.url)}${o.sign?signature(signX,1036,260,L("Signature","التوقيع"),rtl):""}
  ${t(0,1108,note(L,o.verified),{s:fit(note(L,o.verified),17,free?width-(o.url?130:0):width,400),fill:QUIET})}
  ${seal(edge,322,104,id)}${o.sample?sample(L,W,H,120):""}</svg>`;
}

// ---- A professional specialization: the night skyline of the finished courses, and each course with its numbers ----
function balanced(text,size,width,weight){
  if(measure(text,size,weight)<=width)return [text];const list=text.split(" ");let best=null;
  for(let i=1;i<list.length;i++){const a=list.slice(0,i).join(" "),b=list.slice(i).join(" "),m=Math.max(measure(a,size,weight),measure(b,size,weight));if(!best||m<best.m)best={m,l:[a,b]};}
  return best?best.l:[text];
}
function large(a,o){
  const {L,about,date,lessons,courses,pick}=words(o.lang),W=2380,H=1684,rtl=o.lang==="ar",id=`s${++copies}`,BAND=790,M=150,S=rtl?W-M:M,sx=n=>rtl?S-n:S+n,width=W-2*M,h=hue(a.hue),n=a.courses.length,name=o.name||L("Your name","اسمك"),title=pick(a.title);
  const t=(x,y,text,opt={})=>T(sx(x),y,text,{rtl,...opt});
  // The plots stand on one street grid: every second one is half a block nearer.
  const u=n>4?40:n>3?46:52,G=4.95,dx=G*.866*u,dy=G*.5*u,sky=dx*(n-1)+7.8*u,x0=rtl?M+3.9*u-20:W-M-sky+3.9*u+20,textW=width-sky-20;
  const city=a.courses.map((c,i)=>({c,x:x0+(rtl?n-1-i:i)*dx,y:BAND-196+((rtl?n-1-i:i)%2?dy:0)-(n>1?dy*.5:0)})).sort((p,q)=>p.y-q.y).map(({c,x,y})=>`<g transform="translate(${f(x)} ${f(y)})">${building(c.id,{colors:paint(c.id,"night"),u})}</g>`).join("");
  let stars="";for(let i=0;i<110;i++){const x=(i*9301+49297)%233280/233280,y=(i*4177+1237)%139968/139968,r=i%7?1.6:2.8;stars+=`<circle cx="${f(x*W)}" cy="${f(y*600)}" r="${r}" opacity="${f((.25+(i%5)*.13)*100)/100}"/>`;}
  const gap=28,cw=(width-gap*(n-1))/n,cy=1140,ch=250,line=c=>`${lessons(c.lessons)} · ${about(c.minutes)}`,titleS=Math.min(...a.courses.map(c=>fit(pick(c.title),33,cw-60,700))),lineS=Math.min(...a.courses.map(c=>fit(line(c),21,cw-60,500)));
  const cards=a.courses.map((c,i)=>{const p=hue(c.hue),x=rtl?S-(i+1)*cw-i*gap:S+i*(cw+gap),ix=q=>rtl?x+cw-q:x+q,mx=rtl?x+46:x+cw-46;return `<rect x="${f(x)}" y="${cy}" width="${f(cw)}" height="${ch}" rx="14" fill="#fff" stroke="${p.a}" stroke-opacity=".4" stroke-width="2"/><path d="M${f(x)} ${cy+14}a14 14 0 0 1 14 -14h${f(cw-28)}a14 14 0 0 1 14 14v6h${f(-cw)}z" fill="${p.a}"/>${T(ix(30),cy+70,`${L("Course","كورس")} ${i+1}`,{s:20,w:600,fill:p.a,rtl})}<circle cx="${f(mx)}" cy="${cy+64}" r="19" fill="${p.a}"/><path d="M${f(mx-8)} ${cy+64}l6 6l11 -12" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    ${T(ix(30),cy+122,pick(c.title),{s:titleS,w:700,rtl})}${T(ix(30),cy+166,line(c),{s:lineS,w:500,fill:SOFT,rtl})}<path d="M${f(x+30)} ${cy+190}h${f(cw-60)}" stroke="${INK}" stroke-opacity=".12" stroke-width="1.5"/>${T(ix(30),cy+224,o.sample?"—":date(c.at),{s:20,w:500,fill:QUIET,rtl})}${T(rtl?x+30:x+cw-30,cy+224,o.sample?"":`${c.score}%`,{s:23,w:800,fill:p.a,a:rtl?"start":"end"})}`;}).join("");
  const facts=[[L("Courses","الكورسات"),courses(n)],[L("Lessons","الدروس"),lessons(a.lessons)],[L("Learning time","ساعات التعلم"),about(a.minutes)],[L("Completed on","تاريخ الإتمام"),o.sample?"—":date(o.at||a.at)]];
  let at=0;const row=facts.map(([label,value])=>{const x=at,s=32;at+=Math.max(measure(value,s,700),measure(label,21,500))+64;return `${t(x,1448,label,{s:21,w:500,fill:QUIET})}${t(x,1490,value,{s,w:700})}`;}).join("");
  const heading=L("Professional specialization","شهادة إتمام التخصص"),lines=balanced(title,86,textW,800),ts=Math.min(...lines.map(x=>fit(x,86,textW,800))),end=o.url?width-126:width,under=note(L,o.verified);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="${FONT}" direction="ltr" role="img" aria-label="${esc(`${heading}: ${title}. ${name}. ${a.courses.map(c=>pick(c.title)).join(L(", ","، "))}`)}"><defs>${defs(id,h)}<linearGradient id="night-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0B0D28"/><stop offset=".62" stop-color="#1B2060"/><stop offset="1" stop-color="#3D43AB"/></linearGradient><linearGradient id="frame-${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C9982F"/><stop offset=".25" stop-color="#F0D07C"/><stop offset=".5" stop-color="#C08C24"/><stop offset=".75" stop-color="#E3BC5B"/><stop offset="1" stop-color="#A3741A"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="#fff"/><rect y="${BAND}" width="${W}" height="${H-BAND}" fill="url(#grid-${id})"/>
  <svg width="${W}" height="${BAND}" viewBox="0 0 ${W} ${BAND}"><rect width="${W}" height="${BAND}" fill="url(#night-${id})"/><g fill="#fff">${stars}</g>${rosette(x0+dx*(n-1)/2,430,640,14,9,.18,"#E9C766",1.3,.3)}${city}</svg>
  <rect y="${BAND}" width="${W}" height="10" fill="url(#frame-${id})"/><path d="${rtl?`M${W} 0h-190l190 190z`:"M0 0h190L0 190z"}" fill="${RED}"/>
  <rect x="38" y="38" width="${W-76}" height="${H-76}" fill="none" stroke="url(#frame-${id})" stroke-width="4"/><rect x="50" y="50" width="${W-100}" height="${H-100}" fill="none" stroke="url(#frame-${id})" stroke-width="1.5"/>
  ${markAt(rtl?S-204:S,128,204,"#fff")}<path d="M${sx(236)} 128v77" stroke="#fff" stroke-opacity=".4" stroke-width="2"/>${T(sx(264),160,"ELEVATE",{s:30,w:800,a:rtl?"end":"start",ls:3,fill:"#fff"})}${T(sx(264),199,L("Learning academy","أكاديمية التعلم والتطوير"),{s:22,w:500,fill:"#C9CEF5",rtl})}
  ${t(0,372,heading,{s:fit(heading,76,textW,800),w:800,fill:`url(#gold-${id})`,cls:"cert-gold"})}${T(sx(3),424,rtl?"PROFESSIONAL SPECIALIZATION":"شهادة إتمام التخصص",{s:rtl?22:28,w:600,fill:"#C9CEF5",rtl:!rtl,a:"end",ls:rtl?5:0})}
  ${lines.map((x,i)=>t(0,(lines.length>1?536:566)+i*ts*1.28,x,{s:ts,w:800,fill:"#fff"})).join("")}
  ${t(0,884,L("This certificate is presented to","تُمنح هذه الشهادة إلى"),{s:29,fill:SOFT})}${t(0,998,name,{s:fit(name,108,width*.72,800),w:800,o:o.name?1:.35})}
  <path d="M${sx(0)} 1040H${sx(width*.74)}M${sx(width*.74)} 1028v24" stroke="${h.a}" stroke-width="2.5"/><path d="M${sx(0)} 1040h${rtl?-160:160}" stroke="${RED}" stroke-width="7"/>${t(0,1100,L("for completing every course of this specialization and passing their final tests","لإتمام جميع كورسات هذا التخصص المهني واجتياز اختباراتها النهائية"),{s:28,fill:SOFT})}
  ${cards}${row}${T(sx(end),1448,L("Certificate no.","رقم الشهادة"),{s:21,w:500,fill:QUIET,rtl,a:"end"})}${T(sx(end),1490,o.number,{s:27,w:700,a:rtl?"start":"end",mono:true})}${code(rtl?S-width:S+width-100,1408,100,o.url)}
  <path d="M${sx(0)} 1522H${sx(width)}" stroke="${INK}" stroke-opacity=".16" stroke-width="1.5"/>${t(0,1584,under,{s:fit(under,20,o.sign?width-760:width,400),fill:QUIET})}${o.sign?[0,1].map(i=>{const w=320,off=i*(w+50),x=rtl?S-width+off:S+width-w-off;return signature(x,1590,w,i?L("Human resources","الموارد البشرية"):L("Manager","المدير المسؤول"),rtl,17);}).join(""):""}
  ${seal(rtl?M+176:W-M-176,948,166,id)}${o.sample?sample(L,W,H,170):""}</svg>`;
}
// o: {lang, name, number, at, verified, url, sign, sample}
export const certificateSvg=(a,o)=>a.kind==="spec"?large(a,o):small(a,o);
// Page size of the printed certificate in millimetres.
export const pageOf=a=>a.kind==="spec"?{w:420,h:297,px:[2380,1684]}:{w:297,h:210,px:[1684,1190]};
