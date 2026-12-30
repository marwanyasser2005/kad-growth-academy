import {award,localNumber,markAwards} from "../core/awards.mjs";
import {safeFilename,esc} from "../core/dom.mjs";
import {academy,catalog,lessonCard,track} from "../core/content.mjs";
import {on,refresh} from "../core/kit.mjs";
import {T,isDone,nCourses,nLessons,number,requiredModules,state,testPassed,tr,gen} from "../core/store.mjs";
import {request,signedIn} from "../core/team.mjs";
import {certificateSvg,pageOf} from "../ui/cert.mjs";
import {alert,bar,button,copyText,linkButton,openDialog,pageHead,row,rows,section,toast} from "../ui/components.mjs";
import {specCard,specState} from "../ui/cards.mjs";
import {hueStyle} from "../ui/hues.mjs";
import {icon} from "../ui/icons.mjs";

import {myNames,nameForm,namesMissing} from "../ui/names.mjs";
import {missing} from "./missing.mjs";

const view={lang:"",sign:false};let open=null;
const verifyUrl=code=>`${location.origin}${location.pathname}#/verify/${code}`;
export const KIND=()=>({course:T("Course certificate","شهادة إتمام دورة تدريبية"),track:T("Track certificate","شهادة إتمام مسار تدريبي"),spec:T("Specialization certificate","شهادة إتمام التخصص"),library:T("Certificate","شهادة")});
const languageSwitch=lang=>`<div class="seg" role="radiogroup" aria-label="${T("Language of the certificate","لغة الشهادة")}">${[["ar","عربي"],["en","English"]].map(([v,t])=>`<label><input type="radio" name="cert-lang" value="${v}" data-change="cert-lang"${v===lang?" checked":""}><span>${t}</span></label>`).join("")}</div>`;
const nameNow=(language=view.lang||state.language)=>myNames()[language]||"";
// Everything that the drawing needs, from the record and, in Team mode, from the server.
function options(a,issued,sample=false){
  return {lang:view.lang||state.language,name:sample?"":nameNow(),number:sample?"KAD-••••-••••-••••":issued?.code||localNumber(a),at:issued?.issuedAt||a.at,verified:Boolean(issued?.code),url:issued?.code?verifyUrl(issued.code):"",sign:view.sign&&!sample,sample};
}
const fonts=()=>Promise.all(["400 20px Alexandria","700 20px Alexandria","800 20px Alexandria"].map(f=>document.fonts.load(f,"شهادة")).concat(["400","700","800"].map(w=>document.fonts.load(`${w} 20px "Plus Jakarta Sans"`,"Certificate")))).catch(()=>{});
export const page={
  details:true,title:p=>tr(award(p.id)?.title)||T("Certificate","شهادة"),
  crumbs:p=>{const a=award(p.id);return [[T("Achievements","إنجازاتي"),"/achievements"],[a?tr(a.title):T("Certificate","شهادة")]];},
  // The browser measures the text to fit it, so the fonts must be there first.
  async load({id}){
    const a=award(id);await fonts();if(!a?.ready||!signedIn()||a.kind==="library")return null;
    return request("POST","/certificates",{academy:a.kind==="course"?a.id:a.ref.replace(".",":")}).catch(error=>({error:error.message}));
  },
  view({id},issued){
    const a=award(id);if(!a)return missing();open={a,issued};const lang=view.lang||state.language,kind=KIND()[a.kind];
    if(!a.ready)return `<div class="page cert-page hue" style="${hueStyle(a.hue)}">${pageHead(esc(tr(a.title)),T("This certificate is waiting for you.","هذه الشهادة في انتظارك."),{above:`<span class="tag a">${icon("lock")}${kind}</span>`})}
      <div class="cert-tools no-print">${languageSwitch(lang)}${button(T("Sample PDF","نموذج PDF"),{action:"cert-sample-pdf",icon:"download"})}${button(T("Sample image","نموذج صورة"),{action:"cert-sample-png",icon:"image"})}</div><div class="cert-split"><div class="cert-sheet is-sample">${certificateSvg(a,options(a,null,true))}</div><div class="card stack"><h2>${T("What is left","ما المتبقي")}</h2><div class="progress-line">${bar(a.percent,tr(a.title))}<span>${number(a.percent)}%</span></div>${left(a)}<div class="actions">${linkButton(a.path,a.done||a.percent?T("Continue","أكمل"):T("Start","ابدأ"),{variant:"primary",icon:"play"})}</div></div></div></div>`;
    const name=nameNow(),share=typeof navigator.canShare==="function";
    return `<div class="page cert-page hue" style="${hueStyle(a.hue)}">${pageHead(esc(tr(a.title)),a.kind==="spec"?T(`${nCourses(a.total)}, one specialization. Well earned.`,`${nCourses(a.total)}، تخصص واحد. عن جدارة.`):T("You have met every condition. Well earned.","استوفيت كل الشروط. عن جدارة."),{above:`<span class="tag gold">${icon("award")}${kind}</span>`})}
    ${namesMissing().length?nameForm("cert-name",T("Which name should it show?","ما الاسم الذي تريده على الشهادة؟"),T("The certificate comes in Arabic and in English. Write your name the way you want it printed in each.","تصدر الشهادة بالعربية وبالإنجليزية. اكتب اسمك كما تريده مطبوعًا في كل منهما.")):""}
    <div class="cert-tools no-print">${languageSwitch(lang)}
      ${button("PDF",{action:"cert-pdf",variant:"primary",icon:"download",attrs:`aria-label="${T("Download as PDF","تنزيل بصيغة PDF")}"`})}${button(T("Picture","صورة"),{action:"cert-png",icon:"image",attrs:`aria-label="${T("Download as a picture","تنزيل كصورة")}"`})}${share?button(T("Share","مشاركة"),{action:"cert-share",icon:"share-2"}):""}${button(T("Print","طباعة"),{action:"cert-print",icon:"printer"})}
      <label class="check"><input type="checkbox" data-change="cert-sign"${view.sign?" checked":""}><span>${T("Space for a signature","مكان للتوقيع")}</span></label></div>
    <button type="button" class="cert-sheet" id="certificate" data-action="cert-zoom" aria-label="${T("Open the certificate in full size","افتح الشهادة بالحجم الكامل")}">${certificateSvg(a,options(a,issued))}</button>
    <p class="sr">${esc(name)} · ${esc(tr(a.title))} · ${nLessons(a.lessons)} · ${esc(issued?.code||localNumber(a))}</p>
    ${issued?.code?`<p class="no-print">${button(T("Copy verification link","انسخ رابط التحقق"),{action:"cert-link",icon:"link",attrs:`data-value="${esc(issued.code)}"`})}</p>`:issued?.error?alert("",T("Not issued by the server yet","لم تصدر من الخادم بعد"),`${esc(issued.error)} ${T("What you see is your personal record.","ما تراه هو سجلك الشخصي.")}`):""}
    ${after(a)}</div>`;
  },
  after({id}){const a=award(id);if(a?.ready)markAwards([a]);},
  leave(){open=null;}
};
// What still separates a person from this certificate.
function left(a){
  const list=(items,more)=>`<ul class="left-list">${items.join("")}</ul>${more>0?`<p class="small soft">${T(`and ${number(more)} more`,`و${number(more)} أخرى`)}</p>`:""}`,item=(done,path,title,text="")=>`<li class="${done?"is-done":""}">${icon(done?"circle-check":"circle-dot")}<span><a href="#${path}">${title}</a>${text?`<small>${text}</small>`:""}</span></li>`;
  if(a.kind==="spec")return list(a.courses.map(c=>item(c.ready,`/academies/${c.id}`,esc(tr(c.title)),c.ready?T("Finished","مكتمل"):`${T(`${number(c.done)} of ${nLessons(c.total)}`,`${number(c.done)} من ${gen(nLessons(c.total))}`)}${c.final?"":T(", then the final test","، ثم الاختبار النهائي")}`)),0);
  if(a.kind==="library")return `<p>${T("Pass the quizzes of the 20 video lessons, write the nine cases and submit the leadership challenge.","اجتز اختبارات دروس الفيديو العشرين، واكتب الحالات التسع، وسلّم تحدي القيادة.")}</p>`;
  const ids=a.kind==="track"?track(a.id).lessons:requiredModules(academy(a.id)).flatMap(m=>m.lessons),rest=ids.filter(x=>!isDone(x)),shown=rest.slice(0,5);
  return list([...shown.map(x=>item(false,`/lesson/${x}`,esc(tr(lessonCard(x).title)))),...(a.kind==="course"&&!testPassed("final",a.id)&&rest.length<=5?[item(false,`/test/final/${a.id}`,T("The final test","الاختبار النهائي"))]:[])],rest.length-shown.length);
}
// Where a certificate leads: the specialization that it belongs to.
function after(a){
  if(a.kind==="spec"||a.kind==="library")return "";
  const course=a.kind==="course"?a.id:"",fits=catalog.specializations.filter(s=>course?s.courses.includes(course):s.hue===a.hue).map(s=>[s,specState(s)]).filter(([,x])=>!x.ready).sort((x,y)=>y[1].percent-x[1].percent).slice(0,2);
  if(course)return fits.length?`<div class="no-print">${section(T("This certificate counts towards","هذه الشهادة خطوة في"),`<div class="sgrid">${fits.map(([s])=>specCard(s)).join("")}</div>`)}</div>`:"";
  const near=academy(a.hue);return near?`<div class="no-print">${section(T("What comes next","ما التالي؟"),rows([row({path:`/academies/${near.id}`,title:esc(tr(near.title)),text:T("The full course on this topic","الكورس الكامل في هذا الموضوع"),mark:icon(near.icon,"s"),end:icon("chevron-right","s")})]))}</div>`:"";
}
const drawn=()=>certificateSvg(open.a,options(open.a,open.issued,!open.a.ready)),fileName=()=>safeFilename(`KAD-${open.a.ref}-${(open.a.at||"").slice(0,10)}-${view.lang||state.language}`),title=()=>{const l=view.lang||state.language;return `${l==="ar"?"شهادة إتمام":"Completion certificate"}: ${open.a.title[l]||""}`;};
async function busy(el,run){
  const l=view.lang||state.language;if(!myNames()[l]){toast(l==="ar"?T("Write your name in Arabic first.","اكتب اسمك بالعربية أولًا."):T("Write your name in English first.","اكتب اسمك بالإنجليزية أولًا."));document.querySelector('form[data-form="names"] input:not([readonly])')?.focus();return;}
  el.classList.add("busy");try{await run();}catch(error){console.error(error);toast(T("The file could not be made here. Use Print instead.","تعذر إنشاء الملف هنا. استخدم الطباعة بدلًا منه."));}finally{el.classList.remove("busy");}
}
async function sampleFile(el,format){if(!open||open.a.ready)return;el.classList.add("busy");try{const m=await import("../ui/cert-files.mjs"),svg=certificateSvg(open.a,options(open.a,null,true)),name=safeFilename(`KAD-SAMPLE-${open.a.ref}-${view.lang||state.language}`);m.saveFile(format==="pdf"?await m.pdfFile(svg,pageOf(open.a),name,`${(view.lang||state.language)==="ar"?"نموذج":"SAMPLE"} · ${title()}`):await m.pngFile(svg,pageOf(open.a),name));}catch{toast(T("The sample could not be made.","تعذر إنشاء النموذج."));}finally{el.classList.remove("busy");}}
on({
  "click cert-sample-pdf":el=>sampleFile(el,"pdf"),"click cert-sample-png":el=>sampleFile(el,"png"),
  "change cert-lang":el=>{view.lang=el.value;return refresh();},"change cert-sign":el=>{view.sign=el.checked;return refresh();},
  "click cert-pdf":el=>busy(el,async()=>{const m=await import("../ui/cert-files.mjs");m.saveFile(await m.pdfFile(drawn(),pageOf(open.a),fileName(),title()));toast(T("The PDF is in your downloads.","ملف PDF في التنزيلات."));}),
  "click cert-png":el=>busy(el,async()=>{const m=await import("../ui/cert-files.mjs");m.saveFile(await m.pngFile(drawn(),pageOf(open.a),fileName()));toast(T("The picture is in your downloads.","الصورة في التنزيلات."));}),
  "click cert-share":el=>busy(el,async()=>{const m=await import("../ui/cert-files.mjs"),file=await m.pngFile(drawn(),pageOf(open.a),fileName()),data={files:[file],title:title()};if(!navigator.canShare(data)){m.saveFile(file);return;}await navigator.share(data).catch(error=>{if(error.name!=="AbortError")m.saveFile(file);});}),
  "click cert-print":el=>busy(el,async()=>{const {w,h}=pageOf(open.a);let style=document.getElementById("cert-paper");if(!style){style=document.createElement("style");style.id="cert-paper";document.head.appendChild(style);}style.textContent=`@page{size:${w}mm ${h}mm;margin:0}`;window.print();setTimeout(()=>style.remove(),1000);}),
  "click cert-zoom":()=>openDialog({title:esc(tr(open.a.title)),body:`<div class="cert-zoom">${drawn()}</div>`,wide:true}),
  "click cert-link":el=>copyText(verifyUrl(el.dataset.value))
});
