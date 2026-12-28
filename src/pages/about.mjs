import {catalog,details} from "../core/content.mjs";
import {T,nHours,number,gen} from "../core/store.mjs";
import {team} from "../core/team.mjs";
import {linkButton,pageHead,section,ticks} from "../ui/components.mjs";
/* global __VERSION__ */
export const page={
  details:true,title:()=>T("About","عن المنصة"),
  view(){
    const hours=Math.round(catalog.lessons.reduce((s,l)=>s+l.minutes,0)/60),facts=[[T("Courses","الكورسات"),catalog.academies.length],[T("Lessons","الدروس"),catalog.lessons.length],[T("Questions","الأسئلة"),catalog.lessons.reduce((s,l)=>s+l.checks,0)],[T("Simulations","المحاكاة"),catalog.simulations.length],[T("Prompts","الأوامر"),details.prompts.length],[T("Templates","النماذج"),details.templates.length]];
    return `<div class="page read">${pageHead(T("About KAD ELEVATE","عن KAD ELEVATE"),T("Learn. Apply. Elevate.","تعلّم. طبّق. ارتقِ."))}
    <p class="prose">${T("KAD ELEVATE helps the people of an architecture and engineering consultancy to grow in soft skills, digital work, artificial intelligence, engineering practice and leadership. Every lesson ends with something to try at work.","تساعد KAD ELEVATE العاملين في مكتب استشارات معمارية وهندسية على التطور في المهارات الشخصية والعمل الرقمي والذكاء الاصطناعي والممارسة الهندسية والقيادة. وينتهي كل درس بشيء تجربه في عملك.")}</p>
    <dl class="card facts">${facts.map(([l,n])=>`<div><dt>${l}</dt><dd class="big">${number(n)}</dd></div>`).join("")}</dl>
    ${section(T("What it is not","ما ليست عليه"),ticks([{en:"Not an accredited training provider. Records document learning in this academy.",ar:"ليست جهة تدريب معتمدة. السجلات توثق التعلم في هذه الأكاديمية."},{en:"Not a source of approved engineering decisions. Codes, contracts and responsible engineers decide.",ar:"ليست مصدرًا لقرارات هندسية معتمدة. الأكواد والعقود والمهندسون المسؤولون هم من يقررون."},{en:"Not a tool for ranking people, or for decisions about pay, promotion or dismissal.",ar:"ليست أداة لترتيب الموظفين أو لقرارات الأجر أو الترقية أو إنهاء العمل."}],"minus"))}
    ${section(T("How the content is made","كيف يُعد المحتوى"),`<p class="prose">${T("Texts, examples, questions and simulations were written for this academy with the help of AI and checked by automatic rules and by reading. A KAD specialist has not approved them yet. Lessons with technical or contractual content carry a notice until that review is done.","كُتبت النصوص والأمثلة والأسئلة والمحاكاة لهذه الأكاديمية بمساعدة الذكاء الاصطناعي، وروجعت بقواعد آلية وبالقراءة. ولم يعتمدها متخصص من كاد بعد. وتحمل الدروس الفنية أو التعاقدية تنبيهًا حتى تتم هذه المراجعة.")}</p><div class="actions" style="margin-block-start:var(--s4)">${linkButton("/sources",T("Sources","المصادر"))}${linkButton("/company",T("The company","الشركة"))}${linkButton("/help",T("Help","المساعدة"))}</div>`)}
    <p>${linkButton("/about/brand",T("Brand review sheet for KAD","ورقة مراجعة الهوية لكاد"),{small:true,icon:"clipboard-list"})}</p>
    <p class="tiny muted">${T("Version","الإصدار")} ${typeof __VERSION__==="string"?__VERSION__:""} · ${team.available?T("Team mode","وضع الفريق"):T("Personal mode","الوضع الشخصي")} · ${T("about","نحو")} ${gen(nHours(hours))} ${T("of lessons","من الدروس")}</p></div>`;
  }
};
