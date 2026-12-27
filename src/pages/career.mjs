import {esc} from "../core/dom.mjs";
import {catalog,details,skill,stage} from "../core/content.mjs";
import {on,refresh} from "../core/kit.mjs";
import {INTERESTS,skillTargets} from "../core/skills.mjs";
import {T,isDone,myDepartment,myStage,number,persist,state,statuses,teamFacts,tr} from "../core/store.mjs";
import {icon} from "../ui/icons.mjs";
import {alert,button,levelBar,linkButton,pageHead,rows,section,table,tag,ticks,toast} from "../ui/components.mjs";
import {lessonRow} from "../ui/learning.mjs";
import {planTabs} from "./plan.mjs";

export const page={
  details:true,title:()=>T("Career paths","المسارات المهنية"),crumbs:()=>[[T("Development plan","خطة التطوير"),"/plan"],[T("Career paths","المسارات المهنية")]],
  view(){
    const paths=details.careers,path=paths.find(c=>c.id===state.plan.career)||paths[0],now=myStage(),target=path.roles.find(r=>r.id===state.plan.targetRole)||path.roles.find(r=>Number(stage(r.stage)?.rank||0)>Number(now?.rank||0))||path.roles.at(-1),goal=stage(target.stage);
    const wanted=skillTargets({department:{skills:[...new Set([...(myDepartment()?.skills||[]),...path.skills])]},rank:Number(goal?.rank||0),company:teamFacts.companyTargets}),all=statuses(),gap=Object.entries(wanted).map(([id,t])=>({id,target:t.level,now:all[id].working,verified:all[id].verified,gap:Math.max(0,t.level-all[id].working)})).filter(x=>x.gap>0).sort((a,b)=>b.gap-a.gap||b.target-a.target);
    const top=new Set(gap.slice(0,5).map(g=>g.id)),lessons=[...(goal?.lessons||[]),...catalog.lessons.filter(l=>top.has(l.skills[0])&&goal?.levels.includes(l.level)).map(l=>l.id)].filter((x,i,a)=>a.indexOf(x)===i&&!isDone(x)).slice(0,8);
    return `<div class="page">${pageHead(T("Career paths","المسارات المهنية"),T("Look ahead, see which skills the next role needs, and plan them early.","انظر للأمام واعرف المهارات التي يحتاجها الدور التالي وخطط لها مبكرًا."))}<div>${planTabs("/career")}<div class="stack l">
    ${alert("",T("For planning only","للتخطيط فقط"),T("These are common paths in design consultancies, not KAD’s official grades. They do not promise a promotion and must not be used to decide pay, promotion or dismissal.","هذه مسارات شائعة في مكاتب الاستشارات وليست الدرجات الرسمية لكاد. ولا تعد بترقية ولا تُستخدم لقرارات الأجر أو الترقية أو إنهاء العمل."))}
    ${section(T("Choose a direction","اختر اتجاهًا"),`<div class="pick">${paths.map(c=>`<button type="button" data-action="career-path" data-value="${c.id}" aria-pressed="${c.id===path.id}" ${c.id===path.id?'style="border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink)"':""}><b>${esc(tr(c.title))}</b><span class="small soft">${esc(tr(c.summary))}</span></button>`).join("")}</div>`)}
    ${section(T("What would you like to do more of?","ما الذي تود التركيز عليه أكثر؟"),`<div class="chips" role="group" aria-label="${T("Interests","الاهتمامات")}">${INTERESTS.map(i=>`<button type="button" class="chip" data-action="career-interest" data-value="${i.id}" aria-pressed="${state.plan.interests.includes(i.id)}">${tr(i.title)}</button>`).join("")}</div>`,{text:T("Choose as many as you like. Matching lessons move up a little. Your manager sees this only when you share your plan.","اختر ما تشاء. تتقدم الدروس المناسبة قليلًا في الاقتراحات. ولا يراها مديرك إلا إذا شاركت خطتك.")})}
    ${section(esc(tr(path.title)),`<ol class="rows">${path.roles.map((r,i)=>{const mine=now&&r.stage===now.id,chosen=r.id===target.id;return `<li class="row lead"><span class="row-mark ${mine?"done":""}">${mine?icon("user","s"):number(i+1)}</span><div class="row-main"><span class="row-title">${esc(tr(r.title))}</span><span class="row-text">${esc(tr(r.note))} · ${esc(tr(stage(r.stage)?.title))}</span></div><div class="end">${mine?tag(T("You are here","أنت هنا"),"ok"):""}${chosen?tag(T("Your aim","هدفك"),"brand"):button(T("Aim for this","اجعله هدفي"),{action:"career-role",small:true,attrs:`data-value="${r.id}" data-path="${path.id}"`})}</div></li>`;}).join("")}</ol>`)}
    ${section(T(`What “${esc(tr(target.title))}” needs`,`ما يحتاجه دور «${esc(tr(target.title))}»`),gap.length?table({caption:T("Skills for the target role","مهارات الدور المستهدف"),items:gap,columns:[[T("Skill","المهارة"),g=>`<a href="#/skills/${g.id}">${esc(tr(skill(g.id).title))}</a>`],[T("Now and target","الآن والمستهدف"),g=>levelBar(g.now,g.target,tr(skill(g.id).title))],[T("Gap","الفجوة"),g=>number(g.gap),{num:true}],[T("Evidence","الدليل"),g=>g.verified?tag(T("Verified","متحقق منه"),"ok"):tag(T("Estimate","تقديري"),"line")]]}):`<p class="soft">${T("Your current levels already match the proposed targets of this role. Ask your manager for tasks at that level.","مستوياتك الحالية تطابق المستهدف المقترح لهذا الدور. اطلب من مديرك مهام على هذا المستوى.")}</p>`)}
    ${target.experience?.length?section(T("Experience that helps","خبرات تساعدك"),ticks(target.experience),{text:T("Typical for this role in design offices, and a proposal. Collect it on real projects, not in courses.","خبرات معتادة لهذا الدور في مكاتب التصميم، وهي مقترح. اجمعها من مشروعات حقيقية وليس من الدورات.")}):""}
    ${lessons.length?section(T("Lessons that prepare you","دروس تجهزك"),rows(lessons.map(id=>lessonRow(id,{showAcademy:true}))),{actions:button(T("Add all to my plan","أضفها كلها إلى خطتي"),{action:"career-plan",small:true,icon:"plus",attrs:`data-value="${lessons.join(" ")}"`})}):""}
    ${section(T("Talk about it","تحدث عنه"),ticks([{en:"Show your manager this page and ask: which of these skills do you see in my work already?",ar:"اعرض هذه الصفحة على مديرك واسأل: أي هذه المهارات تراها في عملي بالفعل؟"},{en:"Ask for one task in the next month that belongs to the target role, with support.",ar:"اطلب مهمة واحدة في الشهر القادم تنتمي إلى الدور المستهدف مع دعم."},{en:"Find a mentor who already works in that role.",ar:"ابحث عن مرشد يعمل بالفعل في هذا الدور."}]),{actions:linkButton("/mentoring",T("Mentoring","الإرشاد"),{small:true})})}
    </div></div></div>`;
  }
};
on({
  "click career-path":el=>{state.plan.career=el.dataset.value;state.plan.targetRole="";persist();return refresh();},
  "click career-role":el=>{state.plan.career=el.dataset.path;state.plan.targetRole=el.dataset.value;persist();toast(T("Saved as your aim.","حُفظ كهدف لك."));return refresh();},
  "click career-interest":el=>{const v=el.dataset.value,list=state.plan.interests;state.plan.interests=list.includes(v)?list.filter(x=>x!==v):[...list,v];persist();return refresh();},
  "click career-plan":el=>{const add=el.dataset.value.split(" ").filter(x=>!state.plan.pinned.includes(x));state.plan.pinned=[...state.plan.pinned,...add].slice(0,200);persist();toast(T("Added to your plan.","أُضيفت إلى خطتك."));}
});
