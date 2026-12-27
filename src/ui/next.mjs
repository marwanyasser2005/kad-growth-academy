// The one thing to do now: a late duty, a due review, the lesson in progress, then the best recommendation.
import {daysBetween,today} from "../core/dom.mjs";
import {lessonCard} from "../core/content.mjs";
import {T,isDone,isStarted,nDays,recommendations,reviewsDue,state} from "../core/store.mjs";
import {reasonText} from "./learning.mjs";
export function nextAction(list=recommendations()){
  const duty=list.find(i=>i.reasons.some(r=>r.code==="overdue"))||list.find(i=>i.kind==="mandatory"&&i.reasons.some(r=>r.code==="assigned"&&r.due&&daysBetween(today(),r.due)<=7));
  if(duty)return {lesson:duty.lesson,why:reasonText(duty.reasons,1)};
  const due=reviewsDue()[0];if(due)return {review:due,lesson:lessonCard(due.lesson),why:T(`${nDays(due.days)} have passed. Three questions keep it in your memory.`,`مضى على الدرس ${nDays(due.days)}. ثلاثة أسئلة تثبت ما تعلمته.`)};
  const open=state.recent.find(r=>r.type==="lesson"&&lessonCard(r.id)&&isStarted(r.id)&&!isDone(r.id));
  if(open)return {lesson:lessonCard(open.id),why:T("You started this lesson. Finish it while it is fresh.","بدأت هذا الدرس. أكمله وهو ما زال حاضرًا."),resume:true};
  const first=list[0];return first?{lesson:first.lesson,why:reasonText(first.reasons,1)}:null;
}
// Where that step opens.
export const nextPath=act=>!act?.lesson?"/academies":act.review?`/test/review/${act.review.lesson}.${act.review.days}`:`/play/${act.lesson.id}`;
