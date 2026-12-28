import {catalog} from "../core/content.mjs";
import {T,myStage,number,recommendations} from "../core/store.mjs";
import {pageHead,section} from "../ui/components.mjs";
import {bestSpecialization,specCard,specState} from "../ui/cards.mjs";
import {icon} from "../ui/icons.mjs";
export const page={
  details:true,title:()=>T("Professional specializations","التخصصات المهنية"),
  view(){
    const best=bestSpecialization(myStage()?.id,recommendations().slice(0,20).map(i=>i.lesson.id)),rest=catalog.specializations.filter(s=>s.id!==best?.id).sort((a,b)=>specState(b).percent-specState(a).percent);
    return `<div class="page">${pageHead(T("Professional specializations","التخصصات المهنية"),T("A few courses that belong together. Finish them all and receive a specialization certificate that names every course.","كورسات قليلة تكمل بعضها. أنهها كلها واحصل على شهادة إتمام التخصص التي تذكر كل كورس أكملته."))}
    <ol class="how">${[["book-open",T("Finish the lessons","أكمل الدروس"),T("Each lesson adds a floor","كل درس يضيف دورًا")],["building-2",T("Pass the final test","اجتز الاختبار النهائي"),T("The building is done and you get its certificate","يكتمل المبنى وتحصل على شهادته")],["medal",T("Complete the set","أكمل المجموعة"),T("The whole district earns the specialization certificate","الحي كله يمنحك شهادة إتمام التخصص")]].map(([i,t,x],n)=>`<li><span class="how-mark">${icon(i)}</span><span><b>${number(n+1)}. ${t}</b><small>${x}</small></span></li>`).join("")}</ol>
    ${best?`<section><h2 class="sr">${T("Fits you best","الأنسب لك")}</h2>${specCard(best,{big:true,badge:T("Fits you best","الأنسب لك")})}</section>`:""}
    ${section(T("All specializations","كل التخصصات"),`<div class="sgrid">${rest.map(s=>specCard(s)).join("")}</div>`)}
    <p class="small soft">${T("A specialization is an internal learning path of this academy. It is not a professional license or an external accreditation.","التخصص مسار تعلم داخلي في هذه الأكاديمية، وليس ترخيصًا مهنيًا أو اعتمادًا خارجيًا.")}</p></div>`;
  }
};
