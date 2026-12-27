// Test rules shared by the browser (personal mode) and the server (team mode).
import {stableHash} from "./lesson-schema.mjs";
export const PASS=80,REVEAL_AFTER=3;
// kind: how many questions, and whether a pass mark applies.
export const TESTS={
  lesson:{pass:PASS},module:{count:10,pass:PASS},final:{count:12,pass:PASS},
  base:{count:10,pass:null},review:{count:3,pass:null}
};
export const REVIEW_DAYS=[7,30];

export function random(seed){
  let a=stableHash(String(seed));
  return ()=>{a=(a+0x6d2b79f5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296;};
}
export function shuffled(list,seed){
  const next=random(seed),out=[...list];
  for(let i=out.length-1;i>0;i--){const j=Math.floor(next()*(i+1));[out[i],out[j]]=[out[j],out[i]];}
  return out;
}
// Spreads the questions over the lessons. Questions that were wrong before come first, new ones next.
export function pickQuestions({lessons,count,seed,wrong=[],seen=[]}){
  const bad=new Set(wrong),old=new Set(seen),rank=q=>bad.has(q.id)?0:old.has(q.id)?2:1;
  const queues=shuffled(lessons,`${seed}:lessons`).map(lesson=>shuffled(lesson.check,`${seed}:${lesson.id}`).sort((a,b)=>rank(a)-rank(b)));
  const total=queues.reduce((sum,q)=>sum+q.length,0),out=[];
  while(out.length<Math.min(count??total,total))for(const queue of queues){if(queue.length&&out.length<(count??total))out.push(queue.shift().id);}
  return shuffled(out,`${seed}:order`);
}
export function answered(question,answer){
  if(question.type==="single")return question.options.some(o=>o.id===answer);
  if(question.type==="multi")return Array.isArray(answer)&&answer.length>0&&answer.every(id=>question.options.some(o=>o.id===id));
  if(question.type==="order")return Array.isArray(answer)&&answer.length===question.options.length&&new Set(answer).size===answer.length&&answer.every(id=>question.options.some(o=>o.id===id));
  if(question.type==="match")return Boolean(answer)&&typeof answer==="object"&&question.left.every(l=>question.right.some(r=>r.id===answer[l.id]));
  return false;
}
export function isCorrect(question,key,answer){
  if(!key||!answered(question,answer))return false;
  if(question.type==="single")return answer===key.answer;
  if(question.type==="multi")return answer.length===key.answer.length&&[...answer].sort().join()===[...key.answer].sort().join();
  if(question.type==="order")return answer.join()===key.answer.join();
  return question.left.every(l=>answer[l.id]===key.answer[l.id]);
}
export function grade(questions,keys,answers,pass=PASS){
  const items=questions.map(q=>({id:q.id,correct:isCorrect(q,keys[q.id],answers?.[q.id])})),correct=items.filter(i=>i.correct).length;
  const percent=questions.length?Math.round(correct/questions.length*100):0;
  return {items,correct,total:questions.length,percent,passed:pass===null?null:questions.length>0&&percent>=pass};
}
// What a learner may see afterwards. The right answer appears after a pass or after the third attempt.
export function review(questions,keys,answers,{passed,attempts}){
  const reveal=passed===true||attempts>=REVEAL_AFTER;
  return {revealed:reveal,items:questions.map(q=>({id:q.id,correct:isCorrect(q,keys[q.id],answers?.[q.id]),why:keys[q.id]?.why||null,...(reveal?{answer:keys[q.id]?.answer}:{})}))};
}
export const testId=(kind,ref)=>`${kind}:${ref}`;
// Lessons that a test draws from. ref: lesson id, "academy.module" or academy id.
export function testLessons(catalog,kind,ref){
  if(kind==="lesson")return catalog.lessons.some(l=>l.id===ref)?[ref]:[];
  if(kind==="review"){const [id,days]=ref.split(".");return REVIEW_DAYS.includes(Number(days))&&catalog.lessons.some(l=>l.id===id)?[id]:[];}
  if(kind==="module"){const [academy,module]=ref.split(".");return catalog.academies.find(a=>a.id===academy)?.modules.find(m=>m.id===module)?.lessons||[];}
  if(kind==="base"||kind==="final")return catalog.academies.find(a=>a.id===ref)?.modules.flatMap(m=>m.lessons)||[];
  return [];
}
// Retention checks: which one is open for a lesson that was passed on a certain day.
export function dueReviews(reviews={},now=Date.now()){
  const out=[];
  for(const [lesson,record] of Object.entries(reviews)){
    const passed=Date.parse(record?.at);if(Number.isNaN(passed))continue;
    for(const days of REVIEW_DAYS)if(!record[`d${days}`]&&now-passed>=days*86400000){out.push({lesson,days,since:passed+days*86400000});break;}
  }
  return out.sort((a,b)=>a.since-b.since);
}
