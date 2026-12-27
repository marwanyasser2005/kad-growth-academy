import {esc} from "../core/dom.mjs";
import {loadFile} from "../core/content.mjs";
import {T,tr} from "../core/store.mjs";
import {team} from "../core/team.mjs";
import {icon} from "../ui/icons.mjs";
import {alert,linkButton,pageHead,section} from "../ui/components.mjs";
const GROUPS=()=>({start:T("Getting started","البداية"),learning:T("Learning and tests","التعلم والاختبارات"),skills:T("Skills","المهارات"),privacy:T("Privacy and saving","الخصوصية والحفظ"),ai:T("Artificial intelligence","الذكاء الاصطناعي"),help:T("More help","مساعدة إضافية")});
export const page={
  title:()=>T("Help","المساعدة"),async load(){return (await loadFile("knowledge.json")).faq;},
  view(p,faq,query){
    const open=query.get("q"),contacts=tr(team.company?.onboarding?.contacts);
    return `<div class="page read">${pageHead(T("Help","المساعدة"),T("Short answers to common questions.","إجابات قصيرة عن الأسئلة الشائعة."))}
    ${Object.entries(GROUPS()).map(([g,title])=>{const list=faq.filter(f=>f.group===g);return list.length?section(title,list.map(f=>`<details class="disclosure" id="faq-${f.id}"${open===f.id?" open":""}><summary>${esc(tr(f.title))}${icon("chevron-down")}</summary><div><p class="prose">${esc(tr(f.answer))}</p></div></details>`).join("")):"";}).join("")}
    ${section(T("Personal mode and Team mode","الوضع الشخصي ووضع الفريق"),`<div class="grid two"><div class="card"><h3>${T("Personal mode","الوضع الشخصي")}</h3><p class="small soft">${T("Works at once, without an account. Everything stays in this browser. All lessons, tests, simulations, prompts and templates are included.","يعمل فورًا دون حساب. يبقى كل شيء في هذا المتصفح، ويشمل كل الدروس والاختبارات والمحاكاة والأوامر والنماذج.")}</p></div><div class="card"><h3>${T("Team mode","وضع الفريق")}</h3><p class="small soft">${T("Runs on your company’s own server with accounts. It adds assignments, manager feedback, verified skills, company articles, workshops, ideas, reports and, if approved, an AI service.","يعمل على خادم شركتك بحسابات. ويضيف التكليفات وملاحظات المدير والمهارات المتحقق منها ومقالات الشركة والورش والأفكار والتقارير، وخدمة ذكاء اصطناعي إذا اعتُمدت.")}</p></div></div><p class="small" style="margin-block-start:var(--s4)">${team.available?T("This is a Team server.","هذا خادم فريق."):T("You are using Personal mode now.","أنت تستخدم الوضع الشخصي الآن.")}</p>`)}
    ${contacts?alert("",T("Contact in your company","جهة الاتصال في شركتك"),`<span class="pre">${esc(contacts)}</span>`):""}<div class="actions">${linkButton("/settings",T("Settings","الإعدادات"))}${linkButton("/privacy",T("Privacy","الخصوصية"))}</div></div>`;
  },after(){document.querySelector("details[open].disclosure")?.scrollIntoView({block:"center"});}
};
