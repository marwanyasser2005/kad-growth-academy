// What a percentage is made of. Every number stands with its name, how many are done and out of how many.
import {catalog} from "../core/content.mjs";
import {LESSON_POINTS,POINTS,T,academyRecordReady,gen,groupPercent,isDone,nPoints,number,passMark,requiredModules,testPassed} from "../core/store.mjs";
import {icon} from "./icons.mjs";
import {openDialog,table} from "./components.mjs";

// A share never shows 100 before everything is done, and 0 of 0 is "nothing yet", not a percentage.
export const share=(done,total)=>total?done>=total?100:Math.min(99,Math.round(done/total*100)):null;
const line=(name,done,total,percent=share(done,total))=>({name,done,total,percent});
export function courseCounts(a){
  const must=requiredModules(a).flatMap(m=>m.lessons),all=a.modules.flatMap(m=>m.lessons),extra=all.length-must.length;
  return [line(T("Required lessons","الدروس المطلوبة"),must.filter(isDone).length,must.length),...(extra?[line(T("Optional lessons","الدروس الاختيارية"),all.filter(id=>!must.includes(id)&&isDone(id)).length,extra)]:[]),line(T("Final test passed","اجتياز الاختبار النهائي"),testPassed("final",a.id)?1:0,1),line(T("Module tests passed (optional)","اختبارات الوحدات المجتازة (اختيارية)"),a.modules.filter(m=>testPassed("module",`${a.id}.${m.id}`)).length,a.modules.length)];
}
export const trackCounts=t=>[line(T("Lessons of the track","دروس المسار"),t.lessons.filter(isDone).length,t.lessons.length)];
export function specCounts(courses){
  const must=[...new Set(courses.flatMap(requiredModules).flatMap(m=>m.lessons))];
  return [line(T("Courses finished","الكورسات المكتملة"),courses.filter(academyRecordReady).length,courses.length),line(T("Required lessons in these courses","الدروس المطلوبة في هذه الكورسات"),must.filter(isDone).length,must.length),line(T("Final tests passed","الاختبارات النهائية المجتازة"),courses.filter(a=>testPassed("final",a.id)).length,courses.length),{name:T("Way to the certificate","الطريق إلى الشهادة"),done:null,total:null,percent:groupPercent(courses)}];
}
export function overallCounts(statuses=null){
  const list=[line(T("Lessons of the whole academy","دروس الأكاديمية كلها"),catalog.lessons.filter(l=>isDone(l.id)).length,catalog.lessons.length),line(T("Courses finished","الكورسات المكتملة"),catalog.academies.filter(academyRecordReady).length,catalog.academies.length)];
  if(statuses){const wanted=Object.values(statuses).filter(s=>s.target>0);list.push(line(T("Skills with a verified level at your target","مهارات بمستوى متحقق منه عند هدفك"),wanted.filter(s=>s.verified&&s.verified.level>=s.target).length,wanted.length));}
  return list;
}
export const countTable=(items,caption)=>table({caption,items,columns:[[T("What is counted","ما يُحسب"),r=>r.name],[T("Done","المكتمل"),r=>r.done===null?"":number(r.done),{num:true}],[T("Of","من"),r=>r.total===null?"":number(r.total),{num:true}],[T("Percent","النسبة"),r=>r.percent===null?"—":`${number(r.percent)}%`,{num:true}]]});
export const countBox=(items,note="")=>`<details class="disclosure count-box"><summary>${T("How is this counted?","كيف يُحسب التقدم؟")}${icon("chevron-down")}</summary><div class="stack">${countTable(items,T("How is this counted?","كيف يُحسب التقدم؟"))}<p class="small soft">${note} ${T(`A lesson counts when you have read it, reached ${number(passMark())}% in the check and written how you used it. A lesson that belongs to a track and a course counts in both, and earns its points once.`,`يُحسب الدرس عندما تقرؤه وتصل إلى ${number(passMark())}% في الاختبار وتكتب كيف استخدمته. والدرس الموجود في مسار وكورس يُحسب في الاثنين، ونقاطه تُمنح مرة واحدة.`)}</p></div></details>`;
export const pointsDialog=()=>openDialog({title:T("How points work","كيف تُحسب النقاط؟"),body:`<div class="stack"><p>${T(`Points show how much you have worked with the academy. They are private, compare nobody and decide nothing about your job.`,`توضح النقاط حجم عملك في الأكاديمية. وهي خاصة بك، ولا تقارنك بأحد، ولا تقرر شيئًا يخص وظيفتك.`)}</p>${table({caption:T("Points","النقاط"),items:[[T("One finished lesson: read, applied, check passed","درس مكتمل: قراءة وتطبيق واجتياز الاختبار"),LESSON_POINTS],[T("Module test passed, once","اجتياز اختبار وحدة، مرة واحدة"),POINTS.module],[T("Final test passed, once","اجتياز اختبار نهائي، مرة واحدة"),POINTS.final],[T("Case or simulation, first run","حالة أو محاكاة، أول مرة"),POINTS.simulation],[T("Review after days or weeks","مراجعة بعد أيام أو أسابيع"),POINTS.review],[T("Starting check of a course","اختبار البداية لكورس"),POINTS.base],[T("Idea sent","فكرة مُرسلة"),POINTS.idea],[T("Exercise inside a lesson","تمرين داخل الدرس"),POINTS.activity]],columns:[[T("What you did","ما فعلته"),r=>r[0]],[T("Points","النقاط"),r=>number(r[1]),{num:true}]]})}<p class="small soft">${T(`Repeating a test does not add points. Lessons from an older release or a restored backup count with ${nPoints(LESSON_POINTS)} each.`,`إعادة الاختبار لا تضيف نقاطًا. والدروس القادمة من إصدار أقدم أو نسخة مستعادة تُحسب كل منها بـ${gen(nPoints(LESSON_POINTS))}.`)}</p></div>`});
