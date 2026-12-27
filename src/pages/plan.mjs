import {esc} from "../core/dom.mjs";
import {unitComplete} from "../core/engine.mjs";
import {T,department,getTrack,getUnit,number,persist,plan,plural,state,tr,unitProgressFor} from "../core/store.mjs";
import {team} from "../core/team.mjs";
import {careerStages,departments,getDepartment} from "../data/departments.mjs";
import {sectors} from "../data/sectors.mjs";
import {notice,pageHead,pill,progressBar,routeLink,sectionHead} from "../ui/components.mjs";
import {icon} from "../ui/icons.mjs";

export const planReason=reason=>({skill:T("From your self-check","من تقييمك الذاتي"),department:T("Your department","قسمك"),sector:T("Your sector","قطاعك"),stage:T("Your career stage","مرحلتك المهنية")})[reason]||"";
function setupForm(){
 const p=state.profile,dept=department(),locked=Boolean(team.user);
 return `<form id="plan-form" class="panel plan-setup"><h2>${T("Set up your plan","جهّز خطتك")}</h2><p>${T("Three choices build a learning order for your work. You can change them at any time.","ثلاثة اختيارات تبني ترتيبًا تعليميًا يناسب عملك، ويمكنك تغييرها في أي وقت.")}</p>
 <div class="form-row"><div class="form-field"><label for="plan-department">${T("Department","القسم")}</label><select id="plan-department" name="department" required ${locked&&team.user.department?"disabled":""}><option value="">${T("Choose a department","اختر القسم")}</option>${departments.map(d=>`<option value="${d.id}" ${d.id===dept?"selected":""}>${esc(tr(d.title))}</option>`).join("")}</select></div>
 <div class="form-field"><label for="plan-stage">${T("Career stage","المرحلة المهنية")}</label><select id="plan-stage" name="stage" required ${locked&&team.user.stage?"disabled":""}><option value="">${T("Choose a stage","اختر المرحلة")}</option>${careerStages.map(s=>`<option value="${s.id}" ${s.id===p.role?"selected":""}>${esc(tr(s.title))} (${s.levels.join("–")})</option>`).join("")}</select></div></div>
 <fieldset class="chip-group"><legend>${T("Sectors you work in (optional)","القطاعات التي تعمل بها (اختياري)")}</legend>${sectors.map(s=>`<label class="chip"><input type="checkbox" name="sectors" value="${s.id}" ${(p.sectors||[]).includes(s.id)?"checked":""}><span>${esc(tr(s.title))}</span></label>`).join("")}</fieldset>
 <div class="form-field"><label for="plan-minutes">${T("Minutes per week","دقائق التعلم أسبوعيًا")}</label><input id="plan-minutes" name="weeklyGoal" type="number" min="15" max="600" step="15" value="${p.weeklyGoal||90}"></div>
 <button class="btn btn-red" type="submit">${T("Build my plan","ابنِ خطتي")}${icon("arrow","directional")}</button></form>`;
}
function skillCheck(dept){
 const ratings=state.skillRatings||{},rated=dept.skills.filter(s=>ratings[s.id]).length;
 return `<section class="panel" id="skill-check"><div class="section-heading"><h2>${T("Check your department skills","قيّم مهارات قسمك")}</h2>${pill(`${number(rated)} / ${number(dept.skills.length)}`,rated===dept.skills.length?"complete":"muted")}</div><p>${T("How often is this true for you? Skills you rate 1 or 2 move to the top of your plan. Only you see these ratings.","كم مرة ينطبق هذا عليك؟ المهارات التي تقيّمها 1 أو 2 تنتقل إلى أعلى خطتك. لا يرى هذه التقديرات سواك.")}</p><div class="rating-key"><span>1 · ${T("Rarely","نادرًا")}</span><span>3 · ${T("Sometimes","أحيانًا")}</span><span>5 · ${T("Always","دائمًا")}</span></div>
 ${dept.skills.map((s,i)=>`<fieldset class="assessment-item"><legend><span>${String(i+1).padStart(2,"0")}</span>${esc(tr(s.text))}</legend><div class="rating-options">${[1,2,3,4,5].map(n=>`<label><input type="radio" name="skill-${s.id}" data-skill="${s.id}" value="${n}" ${ratings[s.id]===n?"checked":""}><span>${number(n)}</span></label>`).join("")}</div></fieldset>`).join("")}</section>`;
}
export function planPage(){
 const dept=getDepartment(department()),head=(action="")=>pageHead(T("MY DEVELOPMENT PLAN","خطة تطويري"),dept?tr(dept.title):T("A plan that fits your work.","خطة تناسب عملك."),dept?tr(dept.focus):T("Choose your department and career stage. The academy puts the most useful units first.","اختر قسمك ومرحلتك المهنية، وستضع الأكاديمية الوحدات الأنفع لك أولًا."),action);
 if(!dept)return `${head()}<div class="two-col">${setupForm()}<aside class="sticky-stack"><div class="panel"><h2>${T("What you get","على ماذا تحصل؟")}</h2><div class="check-list"><div>${icon("target")}<span>${T("Units ordered for your discipline","وحدات مرتبة حسب تخصصك")}</span></div><div>${icon("chart")}<span>${T("A short check of five department skills","تقييم قصير لخمس مهارات في قسمك")}</span></div><div>${icon("clock")}<span>${T("A weekly schedule that fits your time","جدول أسبوعي يناسب وقتك")}</span></div></div></div></aside></div>`;
 const current=plan(),units=current.ids.map(getUnit),done=units.filter(u=>unitComplete(unitProgressFor(u.id))),open=units.filter(u=>!done.includes(u)),goal=state.profile.weeklyGoal||90;
 let week=1,left=goal;
 const rows=open.map(unit=>{if(left<unit.estimatedMinutes&&left<goal){week++;left=goal;}left-=unit.estimatedMinutes;return {unit,week};});
 const percent=units.length?Math.round(done.length/units.length*100):0;
 return `${head(open[0]?routeLink(`/unit/${open[0].id}`,T("Continue","تابع"),"btn btn-red"):"")}
 <section class="panel plan-summary"><div><strong>${number(percent)}<small>%</small></strong><span>${number(done.length)} / ${number(units.length)} ${T("units in your plan","وحدة في خطتك")}</span></div><div>${progressBar(percent,T("Plan progress","تقدم الخطة"))}<p class="small">${open.length?T(`About ${week} ${week===1?"week":"weeks"} left at ${goal} minutes a week.`,`يتبقى حوالي ${number(week)} ${plural(week,["",""],["أسبوع","أسبوعان","أسابيع","أسبوعًا"])} بمعدل ${number(goal)} دقيقة أسبوعيًا.`):T("Your plan is complete. Explore other tracks next.","اكتملت خطتك. استكشف مسارات أخرى.")}</p><p class="small muted">${T("Works closely with: ","تعمل عن قرب مع: ")}${esc(tr(dept.interfaces))}</p></div></section>
 <div class="two-col plan-grid"><section><div class="plan-list">${rows.map(({unit,week:w},i)=>`${i===0||rows[i-1].week!==w?`<h2 class="plan-week">${T("Week","الأسبوع")} ${number(w)}</h2>`:""}<a class="plan-item track-${unit.trackId}" href="#/unit/${unit.id}"><span class="plan-code">${getTrack(unit.trackId).code}</span><div><h3>${esc(tr(unit.title))}</h3><small>${planReason(current.reasons[unit.id])} · ${unit.level} · ${number(unit.estimatedMinutes)} ${T("min","دقيقة")}</small></div>${icon("chevron","directional")}</a>`).join("")}</div>
 ${done.length?`<details class="plan-done"><summary>${T("Completed","مكتملة")} (${number(done.length)})</summary>${done.map(unit=>`<a class="plan-item is-done" href="#/unit/${unit.id}">${icon("checkCircle")}<div><h3>${esc(tr(unit.title))}</h3></div></a>`).join("")}</details>`:""}</section>
 <aside>${skillCheck(dept)}<details class="plan-edit"><summary>${icon("settings")}${T("Change my choices","غيّر اختياراتي")}</summary>${setupForm()}</details></aside></div>
 ${sectionHead(T("Other departments","الأقسام الأخرى"))}<p>${T("See what your colleagues work on. It makes coordination easier.","تعرّف على ما يعمل عليه زملاؤك، فهذا يسهل التنسيق.")}</p><div class="department-grid">${departments.filter(d=>d!==dept).map(d=>`<details class="panel department-card"><summary>${icon(d.icon)}<strong>${esc(tr(d.title))}</strong></summary><p>${esc(tr(d.focus))}</p><ul>${d.skills.map(s=>`<li>${esc(tr(s.text))}</li>`).join("")}</ul></details>`).join("")}</div>
 ${notice(T("This plan is a learning guide. It is not a performance rating or a promotion decision.","هذه الخطة دليل للتعلم وليست تقييم أداء أو قرار ترقية."))}`;
}
export function savePlan(data){
 const p=state.profile;
 if(data.get("department"))p.department=String(data.get("department"));if(data.get("stage"))p.role=String(data.get("stage"));
 p.sectors=data.getAll("sectors").map(String).filter(id=>sectors.some(s=>s.id===id));p.weeklyGoal=Math.min(600,Math.max(15,Number(data.get("weeklyGoal"))||90));persist();
}
