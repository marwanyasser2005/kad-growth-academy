export const PASS_SCORE = 80;
export const REFLECTION_MIN = 40;
export const UNIT_APPLICATION_MIN = 80;
export const UNIT_APPLICATION_WORDS = 8;
// Asked when a text is saved, so that a row of letters is not taken for an application. Older records stay as they are.
export function applicationProblem(text) {
  if (text.trim().length < UNIT_APPLICATION_MIN) return "short";
  return new Set(text.toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) || []).size < UNIT_APPLICATION_WORDS ? "words" : "";
}
export function lessonComplete(progress) {
  return (progress?.bestScore ?? 0) >= PASS_SCORE &&
    typeof progress?.reflection === "string" && progress.reflection.trim().length >= REFLECTION_MIN;
}
export function unitComplete(progress, pass = PASS_SCORE) {
  return Boolean(progress?.readConfirmed) && (progress?.bestScore ?? 0) >= pass &&
    typeof progress?.application === "string" && progress.application.trim().length >= UNIT_APPLICATION_MIN;
}
// Once complete, always complete: a new rule never takes a finished lesson away.
export const lessonDone = (progress, pass) => Boolean(progress?.completedAt) || unitComplete(progress, pass);
export function canIssueRecord(lessons, cases, state) {
  return lessons.every(l=>lessonComplete(state.progress[l.id])) &&
    cases.every(c=>state.practices[c.id]?.status==="submitted") &&
    state.capstone?.status==="submitted";
}
export function validYoutubeId(id) { return typeof id === "string" && /^[A-Za-z0-9_-]{11}$/.test(id); }
export function validateTextFields(values, fields, minimum = 30) {
  return fields.filter(f=>typeof values[f.id]!=="string" || values[f.id].trim().length<minimum).map(f=>f.id);
}
export function checksumString(input) {
  const text = typeof input==="string" ? input : JSON.stringify(input);
  let hash = 0x811c9dc5;
  for(let i=0;i<text.length;i++){ hash ^= text.charCodeAt(i); hash = Math.imul(hash,0x01000193); }
  return ("0000000"+(hash>>>0).toString(16)).slice(-8);
}
