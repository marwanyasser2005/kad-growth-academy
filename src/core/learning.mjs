// Everything that changes learning progress, for both modes. Personal mode grades here with the key files.
// Team mode sends answers to the server and never downloads a key.
import {REVIEW_DAYS,TESTS,answered,grade,passFor,pickQuestions,review,testId,testLessons} from "./assess.mjs";
import {catalog,lessonCard,loadFile,loadKeys,loadLesson} from "./content.mjs";
import {uid} from "./dom.mjs";
import {UNIT_APPLICATION_MIN} from "./engine.mjs";
import {addActivity,isDone,passMark,persist,rules,state,upsertProgress} from "./store.mjs";
import {TeamError,enqueue,flushQueue,mark,refreshTeam,request,signedIn} from "./team.mjs";

// Reading and writing count five minutes each when they happen. The rest of the planned time comes with completion.
const PART=5;
function finish(id,before){
  if(!before&&isDone(id)){const p=upsertProgress(id);p.completedAt??=new Date().toISOString();addActivity("lesson",Math.max(0,(lessonCard(id)?.minutes||15)-2*PART));}
}
// A reward is given once, also when somebody takes the confirmation back or deletes a text and writes it again.
function once(p,kind){if(p.counted?.includes(kind))return false;p.counted=[...(p.counted||[]),kind];return true;}
export function confirmRead(id,value=true){
  const before=isDone(id),p=upsertProgress(id);if(value&&!p.readConfirmed&&once(p,"read"))addActivity("read",PART);
  p.readConfirmed=value;finish(id,before);persist();
  if(signedIn()&&enqueue("progress",id,{readConfirmed:value}))flushQueue().catch(()=>{});
}
export function saveApplication(id,text){
  const before=isDone(id),p=upsertProgress(id),first=(p.application||"").trim().length<UNIT_APPLICATION_MIN&&text.trim().length>=UNIT_APPLICATION_MIN;
  p.application=text.slice(0,4000);if(first&&once(p,"application"))addActivity("application",PART);finish(id,before);
  if(state.unitDrafts[id])delete state.unitDrafts[id].application;persist();
  if(signedIn()&&enqueue("progress",id,{application:p.application}))flushQueue().catch(()=>{});
}
function recordPass(id,percent){if(percent>=passMark(id))state.reviews[id]??={at:new Date().toISOString()};}
// Grades the questions of one lesson. Returns {percent, passed, correct, total, revealed, items} or {queued:true}.
export async function submitLessonCheck(lesson,answers){
  const before=isDone(lesson.id);let result;
  if(signedIn()){
    try{
      const r=await request("POST",`/quizzes/${encodeURIComponent(lesson.id)}/attempts`,{answers,requestId:uid("quiz")});
      result={percent:r.score,passed:r.passed,correct:r.correct,total:r.total,revealed:r.revealed,items:r.results.map(x=>({id:x.id,correct:x.correct,why:x.explanation,...(x.answer!==undefined?{answer:x.answer}:{})}))};mark("offline",false);
    }catch(error){
      if(error.code!=="OFFLINE")throw error;
      mark("offline",true);enqueue("quiz",lesson.id,{answers});return {queued:true};
    }
  }else{
    const keys=await loadKeys([lesson.id]),g=grade(lesson.check,keys,answers,passMark(lesson.id)),attempts=(state.unitProgress[lesson.id]?.attempts?.length||0)+1;
    result={...g,...review(lesson.check,keys,answers,{passed:g.passed,attempts,after:rules.reveal})};
  }
  const p=upsertProgress(lesson.id);p.attempts=[...(p.attempts||[]),{percent:result.percent,at:new Date().toISOString()}].slice(-100);
  p.bestScore=Math.max(p.bestScore||0,result.percent);p.last={answers,percent:result.percent};recordPass(lesson.id,result.percent);
  if(result.passed)delete state.unitDrafts[lesson.id]?.answers;finish(lesson.id,before);persist();return result;
}
export const checkReady=(lesson,answers)=>lesson.check.filter(q=>!answered(q,answers?.[q.id]));

// ---- Module, final, baseline and review tests ----
export async function testQuestions(ids){
  const lessons=[...new Set(ids.map(id=>id.replace(/-q\d+$/,"")))],loaded=await Promise.all(lessons.map(loadLesson));
  const all=new Map(loaded.filter(Boolean).flatMap(l=>l.check).map(q=>[q.id,q]));return ids.map(id=>all.get(id)).filter(Boolean);
}
export async function startTest(kind,ref){
  const id=testId(kind,ref),lessons=testLessons(catalog,kind,ref);if(!lessons.length)return null;
  if(signedIn()&&kind!=="review"){
    const r=await request("POST","/tests",{kind,ref});state.testDrafts[id]={ids:r.questions,answers:r.answers||{},startedAt:r.startedAt,seed:r.id};
  }else{
    const past=state.tests[id]?.attempts||[],loaded=(await Promise.all(lessons.map(loadLesson))).filter(Boolean),seed=uid("t");
    const ids=pickQuestions({lessons:loaded,count:TESTS[kind].count,seed,wrong:past.at(-1)?.wrong||[],seen:past.slice(-3).flatMap(a=>a.ids||[])});
    state.testDrafts[id]={ids,answers:{},startedAt:new Date().toISOString(),seed};
  }
  persist();return state.testDrafts[id];
}
export async function submitTest(kind,ref){
  const id=testId(kind,ref),draft=state.testDrafts[id];if(!draft)throw new TeamError("NO_TEST","Start the test first",400);
  const questions=await testQuestions(draft.ids);let result;
  if(signedIn()&&kind!=="review"){
    const r=await request("POST",`/tests/${encodeURIComponent(draft.seed)}/submit`,{answers:draft.answers});
    result={percent:r.percent,passed:r.passed,correct:r.correct,total:r.total,revealed:r.revealed,items:r.items};
  }else{
    // A review check is private practice, so it is graded by the lesson rules in both modes.
    if(signedIn()){const r=await request("POST","/tests/review",{ref,ids:draft.ids,answers:draft.answers});result=r;}
    else{
      const keys=await loadKeys([...new Set(draft.ids.map(q=>q.replace(/-q\d+$/,"")))]),g=grade(questions,keys,draft.answers,passFor(kind,rules.pass)),attempts=(state.tests[id]?.attempts?.length||0)+1;
      const seen=review(questions,keys,draft.answers,{passed:kind==="review"?true:g.passed,attempts,after:rules.reveal});
      result={...g,...seen};if(kind==="base")result.items=result.items.map(({why,answer,...item})=>item);
    }
  }
  const at=new Date().toISOString(),minutes=Math.min(60,Math.max(1,Math.round((Date.now()-Date.parse(draft.startedAt))/60000)||1));
  const record=state.tests[id]??={attempts:[],best:0,passedAt:null};
  record.attempts=[...record.attempts,{at,percent:result.percent,correct:result.correct,total:result.total,ids:draft.ids,wrong:result.items.filter(i=>!i.correct).map(i=>i.id),seconds:minutes*60}].slice(-100);
  const firstPass=result.passed&&!record.passedAt;record.best=Math.max(record.best,result.percent);if(firstPass)record.passedAt=at;
  if(kind==="review"){const [lesson,days]=ref.split("."),entry=state.reviews[lesson]??={at};entry[`d${days}`]={at,percent:result.percent};addActivity("review",minutes);}
  else if(kind==="base")addActivity(record.attempts.length===1?"base":"",minutes);else if(firstPass)addActivity(kind,minutes);else addActivity("",minutes);
  delete state.testDrafts[id];persist();
  if(signedIn()&&kind==="final"&&firstPass)refreshTeam().catch(()=>{});
  return {...result,questions,answers:draft.answers,at};
}
export const weakLessons=(items,questions)=>[...new Set(items.filter(i=>!i.correct).map(i=>i.id.replace(/-q\d+$/,"")))].filter(id=>questions.some(q=>q.id.startsWith(`${id}-q`)));
export {REVIEW_DAYS};
// Short checks outside the academies (sector guides and video lessons). file: the key file of that collection.
export async function gradeCheck(questions,answers,file){
  if(signedIn())return request("POST","/checks",{collection:file.replace(/^keys\/|\.json$/g,""),ids:questions.map(q=>q.id),answers});
  const keys=await loadFile(file),g=grade(questions,keys,answers);
  return {...g,...review(questions,keys,answers,{passed:true,attempts:1})};
}
