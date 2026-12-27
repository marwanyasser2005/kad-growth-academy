import {esc} from "../core/dom.mjs";
import {details} from "../core/content.mjs";
import {T} from "../core/store.mjs";
import {alert,external,pageHead,section} from "../ui/components.mjs";
export const page={
  details:true,title:()=>T("Sources","المصادر"),
  view(){
    const groups=new Map();for(const s of details.sources){if(!groups.has(s.publisher))groups.set(s.publisher,[]);groups.get(s.publisher).push(s);}
    return `<div class="page read">${pageHead(T("Sources","المصادر"),T("Official pages behind the lessons, checked on 27 December 2026. Three were opened. The others were found on the publisher’s own site through a web search and still need to be opened once by the content team.","الصفحات الرسمية التي تعتمد عليها الدروس، وتاريخ التحقق 27 ديسمبر 2026. فُتحت ثلاث صفحات، أما البقية فعُثر عليها في موقع الناشر من خلال البحث، ويبقى أن يفتحها فريق المحتوى مرة للتأكد."))}
    ${alert("",T("How sources are used","كيف تُستخدم المصادر"),T("The lessons are written for this academy in its own words. They point to standards but do not copy them. For real work, use the current, licensed edition that your project names.","كُتبت الدروس لهذه الأكاديمية بأسلوبها الخاص. تشير إلى المعايير ولا تنسخها. وفي العمل الفعلي استخدم الإصدار الحالي المرخص الذي يحدده مشروعك."))}
    <div class="stack l">${[...groups].map(([p,list])=>section(`<bdi>${esc(p)}</bdi>`,`<ul class="stack s">${list.map(s=>`<li>${external(s.url,`<bdi>${esc(s.name)}</bdi>`)}<br><span class="tiny muted">${s.checked==="opened"?T("page opened","فُتحت الصفحة"):T("address found by search","عُثر على العنوان بالبحث")}</span></li>`).join("")}</ul>`)).join("")}</div></div>`;
  }
};
