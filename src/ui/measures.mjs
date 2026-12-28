// Names and definitions of the pilot figures and of the outside quality measures, in one place for pages and guides.
import {T,number,outOf} from "../core/store.mjs";
import {icon} from "./icons.mjs";
import {bar,tag} from "./components.mjs";
export const PILOT=()=>({
  start:[T("Started","بدؤوا"),T("People who opened work on a pilot unit since the start / people in the pilot","من بدؤوا وحدة من وحدات التجربة منذ البداية / كل المشاركين")],
  complete:[T("Finished both units","أكملوا الوحدتين"),T("People who finished both units / people in the pilot","من أكملوا الوحدتين / كل المشاركين")],
  accepted:[T("Accepted evidence","دليل مقبول"),T("People with at least one accepted piece of work / people in the pilot","من لديهم عمل مقبول واحد على الأقل / كل المشاركين")],
  review:[T("Reviewed within seven days","مراجعة خلال سبعة أيام"),T("Shared pieces reviewed within seven days / pieces that were reviewed or are older than seven days","أعمال مشتركة روجعت خلال سبعة أيام / الأعمال التي روجعت أو مر عليها أكثر من سبعة أيام")],
  satisfaction:[T("Satisfaction","الرضا"),T("Average of the answers from 1 to 5, with the number of answers","متوسط الإجابات من 1 إلى 5 مع عدد المجيبين")],
  sustained:[T("Still in use on day 60","ما زال مستخدمًا في اليوم 60"),T("People who still use it / people whose day 60 has come, without those who had no opportunity","من ما زالوا يستخدمونه / من حان يومهم الستون، دون من لم تتح لهم فرصة")]
});
export const QUALITY=()=>({
  qa_repeat:[T("Repeated QA comments","ملاحظات جودة متكررة"),T("repeated comments / checked sheets","ملاحظات متكررة / لوحات مراجعة")],
  rework:[T("Rework from coordination","إعادة عمل بسبب التنسيق"),T("hours of rework / design hours","ساعات إعادة العمل / ساعات التصميم")],
  followup_delay:[T("Late follow-ups","متابعات متأخرة"),T("late actions / actions due","إجراءات متأخرة / إجراءات مستحقة")],
  escalation:[T("Escalations that were not needed","تصعيدات غير ضرورية"),T("unneeded escalations / all escalations","تصعيدات غير ضرورية / كل التصعيدات")],
  info_complete:[T("Complete information at handover","اكتمال المعلومات عند التسليم"),T("complete handovers / checked handovers","تسليمات مكتملة / تسليمات مراجعة")],
  sessions:[T("Knowledge sessions a month","جلسات نقل المعرفة شهريًا"),T("sessions held in the month","الجلسات المنعقدة في الشهر")]
});
const TONE={met:["ok","circle-check"],open:["warn","circle-dot"],none:["line","circle-help"]};
export const metStatus=m=>tag({met:T("At target","عند المستهدف"),open:T("Below target","دون المستهدف"),none:T("No data yet","لا بيانات بعد")}[m.status],...TONE[m.status]);
// Every figure stands with its own numerator, denominator and target.
export function metricCard(m){
  const [name,meaning]=PILOT()[m.id],value=m.id==="satisfaction"?m.value===null?"—":`${number(m.value)} / ${number(5)}`:m.percent===null?"—":`${number(m.percent)}%`;
  return `<article class="card stack s metric"><div class="card-head" style="margin:0"><h3>${name}</h3>${metStatus(m)}</div><p class="metric-value">${value}</p>${m.id==="satisfaction"?"":bar(m.percent||0,name)}<p class="small">${m.id==="satisfaction"?T(`${number(m.done)} answers from ${number(m.total)} people`,`أجاب ${number(m.done)} من ${number(m.total)}`):outOf(m.done,m.total)} · ${T("target","المستهدف")} ${number(m.target)}${m.id==="satisfaction"?"":"%"}</p>${m.id==="review"&&(m.late||m.waiting)?`<p class="small soft">${T(`${number(m.waiting)} waiting, ${number(m.late)} of them late`,`ينتظر ${number(m.waiting)}، منها ${number(m.late)} متأخرة`)}</p>`:""}${m.id==="sustained"&&m.due?`<p class="small soft">${T(`${number(m.due)} people due, ${number(m.answered)} answered, ${number(m.none)} had no opportunity`,`حان الموعد لعدد ${number(m.due)}، أجاب ${number(m.answered)}، ولم تتح فرصة لعدد ${number(m.none)}`)}</p>`:""}<details class="tiny"><summary>${T("Definition","التعريف")}</summary><p>${meaning}</p></details></article>`;
}
export function qualityRow(m){
  const f=v=>v===null||v===undefined?"—":m.kind==="count"?number(v):`${number(Math.round(v*1000)/10)}%`,goal={down:T(`−${number(m.target)}% relative`,`−${number(m.target)}% نسبيًا`),up:T(`+${number(m.target)} points`,`+${number(m.target)} نقطة مئوية`),count:T(`${number(m.target)} a month`,`${number(m.target)} شهريًا`)}[m.kind];
  const text={none:T("No data yet","لا بيانات بعد"),no_comparison:T("One period only, nothing to compare","فترة واحدة، لا مقارنة"),zero_base:T("The baseline is zero, so no percentage can be given","نقطة البداية صفر، فلا يمكن حساب نسبة")}[m.status];
  return {name:QUALITY()[m.id][0],meaning:QUALITY()[m.id][1],base:f(m.base),now:f(m.now),change:text||(m.kind==="count"?"":m.kind==="down"?`${number(m.change)}%`:T(`${number(m.change)} points`,`${number(m.change)} نقطة`)),goal,status:["met","open"].includes(m.status)?metStatus(m):`<span class="muted">${icon("circle-help","s")}</span>`,source:[...new Set((m.points||[]).flatMap(p=>p.sources))].join(", ")};
}
