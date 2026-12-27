import {esc} from "../core/dom.mjs";
import {details} from "../core/content.mjs";
import {T,nLessons} from "../core/store.mjs";
import {alert,external,pageHead,section} from "../ui/components.mjs";
export const page={
  details:true,title:()=>T("Sources","المصادر"),
  view(){
    const groups=new Map();for(const s of details.sources){if(!groups.has(s.publisher))groups.set(s.publisher,[]);groups.get(s.publisher).push(s);}
    return `<div class="page read">${pageHead(T("Sources","المصادر"),T("Official pages behind the lessons. Every address was opened and checked on 27 December 2026.","الصفحات الرسمية التي تعتمد عليها الدروس. فُتح كل عنوان وتمت مراجعته في 27 ديسمبر 2026."))}
    ${alert("",T("How sources are used","كيف تُستخدم المصادر"),T("The lessons are written for this academy in its own words. They point to standards but do not copy them. For real work, use the current, licensed edition that your project names.","كُتبت الدروس لهذه الأكاديمية بأسلوبها الخاص. تشير إلى المعايير ولا تنسخها. وفي العمل الفعلي استخدم الإصدار الحالي المرخص الذي يحدده مشروعك."))}
    <div class="stack l">${[...groups].map(([p,list])=>section(`<bdi>${esc(p)}</bdi>`,`<ul class="stack s">${list.map(s=>`<li>${external(s.url,`<bdi>${esc(s.name)}</bdi>`)}</li>`).join("")}</ul>`)).join("")}</div></div>`;
  }
};
