import {esc} from "../core/dom.mjs";
import {details} from "../core/content.mjs";
import {lessonComplete} from "../core/engine.mjs";
import {on,refresh} from "../core/kit.mjs";
import {T,nQuestions,number,state,tr} from "../core/store.mjs";
import {icon} from "../ui/icons.mjs";
import {alert,bar,empty,field,pageHead,row,rows,section,select,tag} from "../ui/components.mjs";
import {markButton} from "../ui/learning.mjs";
import {knowledgeTabs} from "./knowledge.mjs";
const view={language:"",status:""};
export const videoDone=id=>lessonComplete(state.progress[id]);
export const LANG=()=>({ar:T("Arabic video","فيديو عربي"),en:T("English video","فيديو إنجليزي")});
export const page={
  details:true,title:()=>T("Video lessons","دروس الفيديو"),crumbs:()=>[[T("Knowledge hub","مركز المعرفة"),"/knowledge"],[T("Video lessons","دروس الفيديو")]],
  view(){
    const {modules,lessons}=details.videos,done=lessons.filter(l=>videoDone(l.id)).length,shown=lessons.filter(l=>(!view.language||l.language===view.language)&&(!view.status||(view.status==="done")===videoDone(l.id)));
    return `<div class="page">${pageHead(T("Leadership video lessons","دروس القيادة بالفيديو"),T("Twenty public videos, each with notes, a quiz and one step for your work.","عشرون فيديو عامًا، مع كل منها ملاحظات واختبار وخطوة لعملك."))}<div>${knowledgeTabs("/knowledge/videos")}<div class="stack l">
    <div class="split"><div class="card stack"><p><b>${T(`${number(done)} of ${number(lessons.length)} completed`,`أكملت ${number(done)} من ${number(lessons.length)}`)}</b></p>${bar(done/lessons.length*100,T("Video lessons","دروس الفيديو"))}<p class="small soft">${T("A video lesson is complete after a quiz result of 80% and a written next step. Watching is optional.","يكتمل درس الفيديو بعد نتيجة 80% في الاختبار وكتابة خطوتك التالية. والمشاهدة اختيارية.")}</p></div><div class="filters" style="margin:0">${field({id:"v-lang",label:T("Language","اللغة"),control:select({id:"v-lang",value:view.language,options:[["",T("All","الكل")],...Object.entries(LANG())],attrs:'data-change="video-filter" data-key="language"'})})}${field({id:"v-status",label:T("Status","الحالة"),control:select({id:"v-status",value:view.status,options:[["",T("All","الكل")],["open",T("Open","لم يكتمل")],["done",T("Completed","مكتمل")]],attrs:'data-change="video-filter" data-key="status"'})})}</div></div>
    ${modules.map(m=>{const own=shown.filter(l=>l.moduleId===m.id);return own.length?section(`${number(m.number)}. ${esc(tr(m.title))}`,rows([...own.map(l=>row({path:`/knowledge/video/${l.id}`,title:esc(tr(l.title)),text:`${LANG()[l.language]} · <bdi>${esc(l.source)}</bdi> · ${nQuestions(l.questionCount)}`,mark:icon("video","s"),done:videoDone(l.id),end:`${videoDone(l.id)?tag(T("Completed","مكتمل"),"ok"):state.progress[l.id]?.bestScore?tag(`${number(state.progress[l.id].bestScore)}%`,"info"):""}<span class="above">${markButton("video",l.id)}</span>`})),row({path:`/practice/case/${m.practiceId}`,title:T("Apply it in a written case","طبّقه في حالة مكتوبة"),mark:icon("flask-conical","s"),done:state.practices[m.practiceId]?.status==="submitted",end:icon("chevron-right","s")})]),{text:esc(tr(m.description))}):"";}).join("")||empty("video",T("No video fits","لا يوجد فيديو مناسب"),T("Change the filters.","غيّر المرشحات."))}
    ${alert("",T("About these videos","عن هذه الفيديوهات"),T("They belong to their publishers and open from YouTube only after you press Play. Titles and addresses were looked up in September 2026; playback and captions depend on the publisher and were not tested.","هي ملك لناشريها وتُفتح من يوتيوب بعد الضغط على «تشغيل» فقط. تم التحقق من العناوين والروابط في سبتمبر 2026. أما التشغيل والترجمة فيعتمدان على الناشر ولم يُختبرا."))}</div></div></div>`;
  }
};
on({"change video-filter":el=>{view[el.dataset.key]=el.value;return refresh({fields:false});}});
