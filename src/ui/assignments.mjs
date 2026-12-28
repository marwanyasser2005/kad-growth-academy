// One way to show assigned and suggested work: lessons, cases and leadership units.
import {esc,today} from "../core/dom.mjs";
import {T,dateText,tr} from "../core/store.mjs";
import {icon} from "./icons.mjs";
import {row,tag} from "./components.mjs";
import {lessonRow} from "./learning.mjs";
export const isLate=a=>a.status==="assigned"&&a.kind!=="suggested"&&!a.hold&&Boolean(a.due)&&a.due<today();
const kind=a=>a.status==="completed"?tag(T("Completed","مكتمل"),"ok"):a.hold?tag(T("On hold: approval missing","معلق: الاعتماد غير موجود"),"line","circle-pause"):isLate(a)?tag(T("Late","متأخر"),"danger"):a.kind==="suggested"?tag(T("Suggested, not official","مقترح وغير رسمي"),"info"):tag(T("Required","مطلوب"),"a");
export function assignmentRow(a){
  const reason=`${isLate(a)?`<b style="color:var(--danger)">${T("Late since","متأخر منذ")} ${dateText(a.due)}</b>`:a.due?`${T("Due","الموعد")} ${dateText(a.due)}`:T("No due date","دون موعد")}${a.by?` · ${T("from","من")} ${esc(a.by)}`:""}${a.reason?`<br>${esc(a.reason)}`:""}`;
  if(a.lesson)return lessonRow(a.lesson,{reason,end:kind(a)});
  return a.title?row({path:a.path,title:esc(tr(a.title)),text:reason,mark:icon(a.path.startsWith("/cases")?"folder-open":"compass","s"),done:a.status==="completed",end:kind(a)}):"";
}
