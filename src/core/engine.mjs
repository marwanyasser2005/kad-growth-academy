export const PASS_SCORE = 80;
export const REFLECTION_MIN = 40;
export const UNIT_APPLICATION_MIN = 80;
export function lessonComplete(progress) {
  return (progress?.bestScore ?? 0) >= PASS_SCORE &&
    typeof progress?.reflection === "string" && progress.reflection.trim().length >= REFLECTION_MIN;
}
export function unitComplete(progress) {
  return Boolean(progress?.readConfirmed) && (progress?.bestScore ?? 0) >= PASS_SCORE &&
    typeof progress?.application === "string" && progress.application.trim().length >= UNIT_APPLICATION_MIN;
}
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
