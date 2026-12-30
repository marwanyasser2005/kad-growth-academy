// Print-safe certificates. The Arabic layout is genuinely mirrored, not translated English artwork.
import {esc} from "../core/dom.mjs";
import {skill} from "../core/content.mjs";
import {RED,markAt} from "./brand.mjs";
import {qrPath} from "./qr.mjs";
const INK="#14163A",GOLD="#947442",QUIET="#555A6E",PAPER="#FCFBF7", CW=1684,CH=1190, MAIN=1400;
const AR="Alexandria, sans-serif",EN="'Plus Jakarta Sans', sans-serif";
export const FONT="Alexandria, 'Plus Jakarta Sans', sans-serif";
let pen=null;
export function measure(text,size,weight,rtl=false){pen??=document.createElement("canvas").getContext("2d");pen.font=`${weight} ${size}px ${rtl?AR:EN}`;pen.direction=rtl?"rtl":"ltr";return pen.measureText(text).width;}
const fit=(text,max,width,weight,rtl)=>{let s=max;while(s>10&&measure(text,s,weight,rtl)>width)s--;return s;};
const tidy=v=>String(v??"").normalize("NFC").replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,"").replace(/\s+/g," ").trim();
const T=(x,y,text,{s=24,w=400,fill=INK,a="start",rtl=false,ls=0,o=1,role=""}={})=>`<text x="${x}" y="${y}" font-family="${rtl?AR:EN}" font-size="${s}" font-weight="${w}" fill="${fill}" text-anchor="${a}" direction="${rtl?"rtl":"ltr"}" style="unicode-bidi:isolate" letter-spacing="${rtl?0:ls}" opacity="${o}"${role?` data-cert-role="${role}"`:""}>${esc(text)}</text>`;
const lines=(value,max,width,weight,rtl,maxLines=2,min=24)=>{
 const text=tidy(value);for(let size=max;size>=min;size--){
  const words=text.split(" "),rows=[];let row="";
  for(const word of words){const next=row?row+" "+word:word;if(row&&measure(next,size,weight,rtl)>width){rows.push(row);row=word;}else row=next;}
  if(row)rows.push(row);
  if(rows.length<=maxLines&&rows.every(r=>measure(r,size,weight,rtl)<=width))return {rows,size};
 }
 return {rows:[text],size:fit(text,min,width,weight,rtl)};
};
function block(x,center,value,{max=56,width=1196,w=700,rtl=false,fill=INK,o=1,role="",limit=2,min=24,multilineMax=max}={}){
 let result=lines(value,max,width,w,rtl,limit,min);if(result.rows.length>1&&result.size>multilineMax)result=lines(value,multilineMax,width,w,rtl,limit,Math.min(min,multilineMax));
 const {rows,size}=result,step=size*1.27;
 return rows.map((r,i)=>T(x,center+(i-(rows.length-1)/2)*step,r,{s:size,w,rtl,fill,o,role})).join("");
}
const num=(n,rtl)=>Number(n).toLocaleString(rtl?"ar-EG-u-nu-arab":"en-GB");
function count(n,rtl,type){
 if(!rtl)return `${num(n,false)} ${type==="course"?(n===1?"course":"courses"):(n===1?"lesson":"lessons")}`;
 const a=type==="course"?["دورة واحدة","دورتان","دورات","دورة"]:["درس واحد","درسان","دروس","درسًا"];
 return n===1?a[0]:n===2?a[1]:`${num(n,true)} ${n%100>=3&&n%100<=10?a[2]:a[3]}`;
}
const date=(v,rtl)=>{const d=v?new Date(v):null;return d&&!Number.isNaN(d.getTime())?new Intl.DateTimeFormat(rtl?"ar-EG-u-nu-arab":"en-GB",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).format(d):"—";};
const pct=(n,rtl)=>Number.isFinite(n)?(rtl?`${num(n,true)}٪`:`${num(n,false)}%`):"—";
function time(n,rtl){if(!n)return "—";const h=Math.floor(n/60),m=n%60;
 if(!rtl)return [h?`${h} hr`:"",m?`${m} min`:""].filter(Boolean).join(" ");
 const unit=(v,one,two,few,rest)=>v===1?one:v===2?two:`${num(v,true)} ${v%100>=3&&v%100<=10?few:rest}`;
 return [h?unit(h,"ساعة","ساعتان","ساعات","ساعة"):"",m?unit(m,"دقيقة","دقيقتان","دقائق","دقيقة"):""].filter(Boolean).join(" و");
}
const code=(x,y,size,url)=>{const d=url&&qrPath(url,size);return d?`<g transform="translate(${x} ${y})"><rect x="-6" y="-6" width="${size+12}" height="${size+12}" fill="#fff"/><path d="${d}" fill="${INK}"/></g>`:"";};
export const pageOf=a=>a.kind==="spec"?{w:420,h:297,px:[2380,1684]}:{w:297,h:210,px:[1684,1190]};
export function certificateSvg(a,o){
 const isSpec=a.kind==="spec",isTrack=a.kind==="track",isLibrary=a.kind==="library",p=pageOf(a),[W,H]=p.px,k=W/CW,rtl=o.lang==="ar",L=(en,ar)=>rtl?ar:en;
 const pick=x=>tidy(typeof x==="string"?x:x?.[o.lang]); // Never substitute the other language in a certificate.
 const mx=x=>rtl?CW-x:x,rx=(x,w)=>rtl?CW-x-w:x;
 const tx=(x,y,v,opt={})=>T(mx(x),y,v,{rtl,...opt});
 const rect=(x,y,w,h,fill,opt="")=>`<rect x="${rx(x,w)}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${opt}/>`;
 const path=(d,stroke,width=1.5,opt="")=>`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" ${rtl?'transform="translate(1684 0) scale(-1 1)"':""} ${opt}/>`;
 const scheme=isSpec?{rail:INK,accent:GOLD,high:"#D8C18C",mark:"#fff",label:"#fff",paper:PAPER,panel:"#F0EEE8"}:isTrack||isLibrary?{rail:"#344B63",accent:"#607B91",high:"#D4E7F2",mark:"#fff",label:"#fff",paper:"#FBFCFD",panel:"#EAF0F4"}:{rail:"#E8EEF3",accent:"#61758B",high:INK,mark:INK,label:INK,paper:"#FFFFFF",panel:"#EFF3F6"};
 const heading=isSpec?L("Specialization completion certificate","شهادة إتمام تخصص مهني"):isTrack?L("Learning track completion certificate","شهادة إتمام مسار تدريبي"):isLibrary?L("Leadership foundations certificate","شهادة إتمام برنامج القيادة"):L("Course completion certificate","شهادة إتمام دورة تدريبية");
 const sub=isSpec?L("Integrated professional learning","برنامج تعلّم مهني متكامل"):isTrack?L("Focused learning pathway","مسار تعلّم مترابط"):isLibrary?L("Leadership video learning program","برنامج القيادة بالتعلّم المرئي"):L("Individual course achievement","إنجاز دورة تدريبية");
 const kind=isSpec?L("SPECIALIZATION","تخصص مهني"):isTrack?L("LEARNING TRACK","مسار تدريبي"):isLibrary?L("LEADERSHIP PROGRAM","برنامج القيادة"):L("COURSE","دورة تدريبية");
 const title=pick(a.title)||L("Learning program","برنامج تدريبي"),name=tidy(o.name)||L("Full name","الاسم الكامل"),nameX=mx(102),mainW=1196;
 const facts=[[L("Lessons","عدد الدروس"),count(a.lessons,rtl,"lesson")],[L("Estimated duration","المدة التقديرية"),time(a.minutes,rtl)],[L("Completion date","تاريخ الإتمام"),o.sample?"—":date(o.at||a.at,rtl)]];
 if(isSpec)facts.unshift([L("Courses","عدد الدورات"),count(a.courses.length,rtl,"course")]);else facts.splice(2,0,[isTrack||isLibrary?L("Mean quiz score","متوسط الاختبارات"):L("Final test score","نتيجة الاختبار النهائي"),o.sample?"—":pct(a.score,rtl)]);
 const note=o.sample?L("Design sample only. It does not certify completion or confer accreditation.","نموذج للمعاينة فقط، لا يثبت الإتمام ولا يمنح أي اعتماد."):o.verified?L("Issued by KAD Academy. Internal learning certificate only; not external accreditation or a professional licence.","صادرة عن أكاديمية كاد للتعلّم الداخلي؛ لا تُعد اعتمادًا خارجيًا أو ترخيصًا مهنيًا."):L("Personal learning record stored on this device; not independently verified and confers no external accreditation.","سجل تعلّم شخصي محفوظ على هذا الجهاز، غير موثّق من جهة مستقلة ولا يمنح اعتمادًا مهنيًا.");
 const list=isSpec?a.courses.map(c=>pick(c.title)):a.skills.map(s=>pick(skill(s)?.title)).filter(Boolean);
 const rows=isSpec?list.map((v,i)=>{const x=102+(i%2)*598,y=737+Math.floor(i/2)*39,label=`${num(i+1,rtl)}.  ${v}${o.sample?"":`  ·  ${pct(a.courses[i].score,rtl)}`}`;return tx(x,y,label,{s:fit(label,22,565,600,rtl),w:600,role:"course-list"});}).join(""):list.length?block(nameX,746,list.join(L("  ·  ","  •  ")),{max:24,min:18,rtl,w:500,fill:QUIET,role:"skills"}):"";
 const fw=1228/facts.length,cells=facts.map(([label,v],i)=>{const x=86+(i+.5)*fw;return tx(x,861,label,{s:fit(label,20,fw-32,500,rtl),fill:QUIET,w:500,a:"middle",role:"metric-label"})+tx(x,913,v,{s:fit(v,30,fw-34,700,rtl),w:700,a:"middle",role:"metric-value"})+(i?path(`M${86+i*fw} 842v81`,scheme.accent,1,'opacity=".27"'):"");}).join("");
 const railShape=isSpec?Array.from({length:9},(_,i)=>`M${MAIN+15+i*28} 1190V${790-i*45}l${202-i*22} -${116-i*8}V1190`).join(" "):isTrack||isLibrary?Array.from({length:7},(_,i)=>`M1418 ${1005-i*45}h${30+i*31}v-${34+i*5}H1418`).join(" "):"M1438 690H1644V920H1438Z M1452 704H1630V906H1452Z M1541 704V790H1630 M1452 846H1541V906 M1490 704V752H1452 M1583 790V906 M1430 676H1652 M1424 682V928 M1658 682V928 M1430 934H1652 M1452 790H1520 M1520 790A38 38 0 0 1 1558 828 M1583 846H1630";
 const railCenter=mx(1542),stamp=`<circle cx="${railCenter}" cy="285" r="83" fill="none" stroke="${scheme.high}" stroke-width="2"/><circle cx="${railCenter}" cy="285" r="70" fill="none" stroke="${scheme.high}" stroke-width="1"/>${markAt(rx(1488,108),256,108,scheme.mark)}${tx(1542,327,L("ELEVATE","أكاديمية"),{s:16,w:700,fill:scheme.high,a:"middle",ls:2})}`;
 const status=o.sample?L("DESIGN SAMPLE","نموذج للمعاينة"):o.verified?L("TEAM ISSUED","إصدار مؤسسي"):L("PERSONAL RECORD","سجل شخصي");
 const sign=(x,label)=>path(`M${x} 1019h206`,scheme.accent)+tx(x+103,1046,label,{s:fit(label,17,205,500,rtl),w:500,fill:QUIET,a:"middle"});
 const id=tidy(o.number)||"—",statusWidth=o.sign?340:880;
 const watermark=o.sample?T(mx(695),578,L("SAMPLE","نموذج"),{s:110,w:800,a:"middle",fill:RED,o:.12,rtl}):"";
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="${FONT}" role="img" aria-label="${esc(heading+": "+title+". "+name)}" lang="${o.lang}" direction="ltr" data-cert-lang="${o.lang}"><defs><clipPath id="rail"><rect x="${rx(MAIN,284)}" width="284" height="1190"/></clipPath></defs><g transform="scale(${k})">
 ${rect(0,0,CW,CH,scheme.paper)}${watermark}${rect(MAIN,0,284,CH,scheme.rail)}<g clip-path="url(#rail)">${path(railShape,scheme.high,1.7,'opacity=".32"')}</g>${rect(1395,0,5,CH,scheme.accent)}${rect(36,36,1325,1118,"none",`stroke="${scheme.accent}" stroke-width="1.4"`)}${path("M36 36h96M36 36v96",RED,5)}
 ${markAt(rx(102,158),87,158)}${tx(283,110,L("KAD ELEVATE","أكاديمية كاد"),{s:25,w:800,ls:1})}${tx(283,143,L("LEARNING & DEVELOPMENT","التعلّم والتطوير المهني"),{s:18,w:500,fill:QUIET,ls:1})}
 ${stamp}${tx(1542,409,kind,{s:fit(kind,17,244,700,rtl),w:700,fill:scheme.high,a:"middle",ls:1.6})}${tx(1542,468,status,{s:fit(status,16,244,600,rtl),w:600,fill:scheme.label,a:"middle"})}
 ${tx(1542,1091,L("PEOPLE","الإنسان"),{s:19,w:600,fill:scheme.label,a:"middle",ls:1.5})}${tx(1542,1120,L("IDEAS","الأفكار"),{s:19,w:600,fill:scheme.label,a:"middle",ls:1.5})}${tx(1542,1149,L("BETTER PLACES","أماكن أفضل"),{s:17,w:600,fill:scheme.label,a:"middle",ls:1})}
 ${tx(102,230,heading,{s:fit(heading,60,mainW,800,rtl),w:800,role:"heading"})}${tx(102,306,sub,{s:fit(sub,25,mainW,600,rtl),w:600,fill:scheme.accent,role:"subtitle"})}
 ${tx(102,347,L("Presented to","تُمنح هذه الشهادة إلى"),{s:27,fill:QUIET,role:"recipient-label"})}
 ${block(nameX,457,name,{max:76,min:38,multilineMax:48,w:800,rtl,o:o.name?1:.5,role:"recipient"})}
 ${path("M102 533H1298",scheme.accent)}${path("M102 533h110",RED,5)}
 ${tx(102,586,L("For successfully completing","تقديرًا لإتمام متطلبات"),{s:25,fill:QUIET,role:"completion-label"})}
 ${block(nameX,658,title,{max:52,min:29,multilineMax:36,w:700,rtl,role:"program-title"})}${rows}
 ${rect(86,817,1228,128,scheme.panel,'rx="6"')}${cells}
 ${tx(102,983,L("Certificate number","رقم الشهادة"),{s:18,w:500,fill:QUIET,role:"id-label"})}
 ${T(nameX,1020,id,{s:fit(id,23,statusWidth,700,false),w:700,a:rtl?"end":"start",role:"certificate-id"})}
 ${o.url?code(rx(1204,92),966,92,o.url):""}${o.sign?sign(480,L("Manager","المدير المسؤول"))+sign(760,L("Human resources","الموارد البشرية")):""}
 ${path("M102 1074H1298",scheme.accent,1,'opacity=".45"')}${block(nameX,1115,note,{max:19,min:15,width:mainW,w:400,rtl,fill:QUIET,role:"disclaimer"})}
 </g></svg>`;
}
