import {esc} from "../core/dom.mjs";
import {catalog,skill} from "../core/content.mjs";
import {SCALE} from "../core/skills.mjs";
import {T,count,dateText,isDone,nLessons,number,state,statuses,teamFacts,tr,gen} from "../core/store.mjs";
import {lines} from "../ui/charts.mjs";
import {icon} from "../ui/icons.mjs";
import {helpLink,levelBar,pageHead,row,rows,section,segments,table,tag,ticks} from "../ui/components.mjs";
import {lessonRow} from "../ui/learning.mjs";
import {missing} from "./missing.mjs";
import {GROUPS,confidenceText,sourceName} from "./skills.mjs";
export const page={
  details:true,title:p=>tr(skill(p.id)?.title)||T("Not found","غير موجود"),crumbs:p=>[[T("Skills","المهارات"),"/skills"],[tr(skill(p.id)?.title)||"—"]],
  view({id}){
    const s=skill(id);if(!s)return missing();const st=statuses()[id],lessons=catalog.lessons.filter(l=>l.skills.includes(id)).sort((a,b)=>isDone(a.id)-isDone(b.id)||a.level.localeCompare(b.level)),sims=catalog.simulations.filter(x=>x.skills.includes(id)),history=[...state.skillHistory.filter(h=>h.id===id),...teamFacts.records.filter(r=>r.skill===id).map(r=>({level:r.level,at:r.at,source:r.source,by:r.by,note:r.note}))].sort((a,b)=>a.at.localeCompare(b.at));
    const days=[...new Set(history.map(h=>h.at.slice(0,10)))],self=days.map(d=>history.filter(h=>h.source==="self"&&h.at.slice(0,10)<=d).at(-1)?.level??null),verified=days.map(d=>history.filter(h=>h.source!=="self"&&h.at.slice(0,10)<=d).at(-1)?.level??null);
    const lastSign=[history.at(-1)?.at,...lessons.map(l=>state.unitProgress[l.id]?.attempts?.at(-1)?.at),...sims.map(x=>state.simulations[x.id]?.runs?.at(-1)?.at)].filter(Boolean).sort().at(-1);
    return `<div class="page">${pageHead(esc(tr(s.title)),esc(tr(s.summary)),{above:`<div><span class="tag">${GROUPS()[s.group]}</span></div>`})}
    <div class="split"><div class="stack l">
    ${section(T("What it looks like at work","كيف تظهر في العمل"),ticks(s.behaviors||[]))}
    ${section(T("Lessons for this skill","دروس هذه المهارة"),rows(lessons.map(l=>lessonRow(l.id,{showAcademy:true}))))}
    ${sims.length?section(T("Practice","تدرّب"),rows(sims.map(x=>row({path:`/practice/sim/${x.id}`,title:esc(tr(x.title)),text:esc(tr(x.summary)),mark:icon("flask-conical","s"),done:Boolean(state.simulations[x.id]?.runs?.length),end:icon("chevron-right","s")})))):""}
    ${days.length>1?section(T("Development over time","التطور عبر الزمن"),`<div class="card">${lines({title:T("Level over time","المستوى عبر الزمن"),labels:days.map(d=>dateText(d,{day:"numeric",month:"short"})),max:5,series:[...(self.some(v=>v!==null)?[{label:T("Self-rating","تقييم ذاتي"),color:"--c1",values:self}]:[]),...(verified.some(v=>v!==null)?[{label:T("Verified","متحقق منه"),color:"--c2",values:verified}]:[])]})}</div>`):""}
    </div><aside class="stack l"><section class="card stack"><h2 style="font-size:var(--t-card)">${T("Your status","وضعك الحالي")}</h2><dl class="stack">
    <div><dt class="hint">${T("Verified level","المستوى المتحقق منه")}</dt><dd>${st.verified?`${levelBar(st.verified.level,st.target,tr(s.title))}<span class="tiny muted">${esc(tr(SCALE[st.verified.level-1].title))} · ${sourceName(st.verified.source)}, ${dateText(st.verified.at)}</span>`:T("Not verified yet","لم يتم التحقق بعد")}</dd></div>
    <div><dt class="hint">${T("Target","المستهدف")}</dt><dd>${st.target?`${number(st.target)} · ${esc(tr(SCALE[st.target-1].title))} ${tag(st.basis==="company"?T("Company","الشركة"):T("Proposed","مقترح"),st.basis==="company"?"info":"line")}`:T("No target for your role","لا يوجد مستهدف لدورك")}</dd></div>
    <div><dt class="hint">${T("Tests","الاختبارات")}</dt><dd>${T(`${number(st.passed)} of ${number(st.total)} lessons passed`,`اجتزت ${number(st.passed)} من ${gen(nLessons(st.total))}`)}</dd></div><div><dt class="hint">${T("Practice","التطبيق")}</dt><dd>${T(`Applications and simulations: ${number(st.practice)}`,`التطبيقات والمحاكاة: ${number(st.practice)}`)}</dd></div><div><dt class="hint">${T("Confidence","درجة التأكد")}</dt><dd>${confidenceText(st.confidence)}</dd></div><div><dt class="hint">${T("How it can be shown","كيف يمكن إثباتها")}</dt><dd>${[T(`checks of ${nLessons(st.total)}`,`اختبارات ${nLessons(st.total)}`),sims.length?count(sims.length,["simulation","simulations"],["محاكاة واحدة","محاكاتان","محاكاة","محاكاة"]):"",T("reviewed evidence from your work","دليل من عملك تتم مراجعته"),T("a talk with your manager","حديث مع مديرك"),T("a confirmed certificate","شهادة مؤكدة")].filter(Boolean).join(T(", ","، "))}</dd></div><div><dt class="hint">${T("Last sign","آخر مؤشر")}</dt><dd>${lastSign?dateText(lastSign):T("Nothing recorded yet","لا شيء مسجل بعد")}</dd></div></dl>${helpLink("skill-levels",T("What the levels mean","ماذا تعني المستويات؟"))}</section>
    <section class="card stack"><h2 style="font-size:var(--t-card)">${T("My own view","رأيي أنا")}</h2><p class="hint">${icon("lock")} ${T("Private to you","خاص بك")}${st.self?` · ${dateText(st.self.at)}`:""}</p>${segments({name:`rate-${id}`,label:tr(s.title),value:st.self?.level||"",options:SCALE.map(x=>[x.level,number(x.level)]),attrs:`data-change="rate-skill" data-id="${id}"`})}<ul class="tiny soft stack s">${SCALE.map(x=>`<li><b>${number(x.level)} ${esc(tr(x.title))}:</b> ${esc(tr(x.text))}</li>`).join("")}</ul></section></aside></div>
    ${history.length?section(T("History","السجل"),table({caption:T("History","السجل"),items:[...history].reverse(),columns:[[T("Date","التاريخ"),h=>dateText(h.at)],[T("Source","المصدر"),h=>sourceName(h.source)],[T("Level","المستوى"),h=>number(h.level),{num:true}],[T("Note","ملاحظة"),h=>esc(h.note||"")]]})):""}</div>`;
  }
};
