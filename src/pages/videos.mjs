import {esc} from "../core/dom.mjs";
import {catalog,details} from "../core/content.mjs";
import {on,refresh} from "../core/kit.mjs";
import {T,dateText,number,recommendations,state,tr} from "../core/store.mjs";
import {videoCard} from "../ui/cards.mjs";
import {alert,chips,empty,pageHead,row,rows,section} from "../ui/components.mjs";
import {hueStyle} from "../ui/hues.mjs";
import {icon} from "../ui/icons.mjs";
import {normalize} from "../core/search.mjs";
import {LANG,allVideos,videoPicks} from "../ui/videos.mjs";
const view={language:"",course:"",text:""};
export const page={
  details:true,title:()=>T("Videos","الفيديوهات"),
  view(){
    const all=allVideos(),words=normalize(view.text).split(" ").filter(Boolean),fits=v=>(!view.language||v.language===view.language)&&(!view.course||v.course===view.course)&&words.every(w=>normalize(v.text).includes(w)),shown=all.filter(fits),filtered=view.language||view.course||view.text,courses=catalog.academies.filter(a=>all.some(v=>v.course===a.id)),languages=count=>all.filter(v=>v.language===count).length,last=(details.clips||[]).map(c=>c.checked).sort().at(-1);
    return `<div class="page">${pageHead(T("Videos","الفيديوهات"),T(`${number(all.length)} short videos from known publishers: ${number(languages("ar"))} in Arabic and ${number(languages("en"))} in English.`,`${number(all.length)} فيديو قصيرًا من ناشرين معروفين: ${number(languages("ar"))} بالعربية و${number(languages("en"))} بالإنجليزية.`))}
    <div class="video-filters"><label class="search"><span class="sr">${T("Search the videos","ابحث في الفيديوهات")}</span>${icon("search")}<input class="input" id="v-search" type="search" value="${esc(view.text)}" placeholder="${T("Search the videos","ابحث في الفيديوهات")}" autocomplete="off" data-input="video-search"></label>${chips([["",T("All languages","كل اللغات")],["ar",LANG().ar],["en",LANG().en]],view.language,"video-language")}
      <div class="chips topics" role="group" aria-label="${T("Topic","الموضوع")}"><button type="button" class="chip" data-action="video-course" data-value="" aria-pressed="${!view.course}">${T("All topics","كل المواضيع")}</button>${courses.map(a=>`<button type="button" class="chip hue" style="${hueStyle(a.id)}" data-action="video-course" data-value="${a.id}" aria-pressed="${view.course===a.id}">${icon(a.icon)}${esc(tr(a.title))}</button>`).join("")}</div></div>
    ${filtered?`<p class="sr" role="status">${T(`${number(shown.length)} videos`,`عدد الفيديوهات ${number(shown.length)}`)}</p>${shown.length?`<div class="vgrid">${shown.map(videoCard).join("")}</div>`:empty("clapperboard",T("No video fits","لا يوجد فيديو مناسب"),T("Change the filters.","غيّر المرشحات."))}`
    :`${section(T("Start with these","ابدأ بهذه"),`<div class="shelf videos">${videoPicks(recommendations()).map(videoCard).join("")}</div>`)}${courses.map(a=>{const own=all.filter(v=>v.course===a.id);return section(esc(tr(a.title)),`<div class="shelf videos">${own.map(videoCard).join("")}</div>`,{actions:own.length>4?`<button type="button" class="link" data-action="video-course" data-value="${a.id}">${T(`All ${number(own.length)}`,`الكل ${number(own.length)}`)}</button>`:""});}).join("")}`}
    ${section(T("Leadership by video","القيادة بالفيديو"),rows(details.videos.modules.map(m=>row({path:`/practice/case/${m.practiceId}`,title:`${number(m.number)}. ${esc(tr(m.title))}`,text:T("Written case after the videos of this chapter","حالة مكتوبة بعد فيديوهات هذا الفصل"),mark:icon("flask-conical","s"),done:state.practices[m.practiceId]?.status==="submitted",end:icon("chevron-right","s")}))),{text:T("Twenty video lessons with a quiz, nine cases and a challenge lead to a certificate of their own.","عشرون درس فيديو باختبار، وتسع حالات وتحدٍ واحد تمنحك شهادة خاصة.")})}
    ${alert("",T("About these videos","عن هذه الفيديوهات"),T(`They belong to their publishers and open from YouTube only after you press Play. Titles, publishers and lengths were looked up${last?` until ${dateText(last)}`:""}. Nobody has reviewed all of them in full for KAD yet. Playback and captions depend on the publisher.`,`هي ملك لناشريها وتُفتح من يوتيوب بعد الضغط على «تشغيل» فقط. تم التحقق من العناوين والناشرين والمدد${last?` حتى ${dateText(last)}`:""}، ولم يُراجَع محتواها الكامل داخل الشركة بعد. أما التشغيل والترجمة فيعتمدان على الناشر.`))}</div>`;
  },
  // On a phone the topics stand in one row that scrolls. The chosen one stays in sight.
  after(){const row=document.querySelector(".topics"),on=row?.querySelector('[aria-pressed="true"]');if(on&&row.scrollWidth>row.clientWidth){const a=row.getBoundingClientRect(),b=on.getBoundingClientRect();row.scrollLeft+=b.left+b.width/2-a.left-a.width/2;}},
  leave(){Object.assign(view,{language:"",course:"",text:""});}
};
on({"click video-language":el=>{view.language=el.dataset.value;return refresh();},"click video-course":el=>{view.course=view.course===el.dataset.value?"":el.dataset.value;return Promise.resolve(refresh()).then(()=>{if(view.course)window.scrollTo(0,0);});},"input video-search":el=>{view.text=el.value;return refresh({fields:false});}});
