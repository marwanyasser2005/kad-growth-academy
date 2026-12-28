// Moving a record between browsers, and the small part of it that may become an unverified history on the company server.
import {combineRecords} from "./state.mjs";
const done=r=>Object.entries(r.unitProgress||{}).filter(([,p])=>p?.completedAt).map(([id])=>id),size=x=>Object.values(x||{}).filter(Boolean).length;
export const contents=r=>({lessons:done(r).length,notes:(r.notes||[]).length+Object.values(r.unitProgress||{}).filter(p=>p?.note).length,tests:(r.assessments||[]).length,cases:Object.entries(r.simulations||{}).filter(([k,v])=>k.startsWith("case:")&&v?.runs?.length).length,drafts:size(r.drafts),marks:(r.marks||[]).length});
// What a file would add to this record: finished lessons that are new here, and those that both sides have.
export function compare(mine,file){const here=new Set(done(mine)),there=done(file);return {here:contents(mine),file:contents(file),added:there.filter(id=>!here.has(id)).length,shared:there.filter(id=>here.has(id)).length,combined:contents(combineRecords(mine,file))};}
// Lesson and day only. Results, answers, applications, notes, reflections and self-ratings never leave the browser this way.
export const earlierLessons=file=>Object.entries(file.unitProgress||{}).filter(([,p])=>p?.completedAt).map(([lesson,p])=>({lesson,day:String(p.completedAt).slice(0,10)}));
