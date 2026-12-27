// Test rules shared by the browser (personal mode) and the server (team mode).
import {stableHash} from "./lesson-schema.mjs";
export const PASS=80,REVEAL_AFTER=3;
// Rules that a company can change in Administration: pass mark, attempts before the answers appear, and hours to wait
// after a failed final test. Personal mode uses these values.
export const RULES={pass:PASS,reveal:REVEAL_AFTER,wait:0};
export const passFor=(kind,pass=PASS)=>TESTS[kind].pass===null?null:pass;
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
// Up to half of a test repeats questions that were wrong last time. The rest is spread evenly over the lessons,
// and questions that nobody has seen in the last tests come first.
export function pickQuestions({lessons,count,seed,wrong=[],seen=[]}){
  const all=lessons.flatMap(l=>l.check.map(q=>({id:q.id,lesson:l.id}))),target=Math.min(count??all.length,all.length),bad=new Set(wrong),old=new Set(seen),used=new Map();
  const out=shuffled(all.filter(q=>bad.has(q.id)),`${seed}:again`).slice(0,Math.ceil(target/2)),taken=new Set(out.map(q=>q.id)),note=id=>used.set(id,(used.get(id)||0)+1);
  for(const q of out)note(q.lesson);
  const queues=new Map(shuffled(lessons,`${seed}:lessons`).map(l=>[l.id,shuffled(l.check,`${seed}:${l.id}`).filter(q=>!taken.has(q.id)).sort((x,y)=>old.has(x.id)-old.has(y.id))]));
  while(out.length<target){
    let next=null;for(const [id,queue] of queues)if(queue.length&&(next===null||(used.get(id)||0)<(used.get(next)||0)))next=id;
    out.push({id:queues.get(next).shift().id,lesson:next});note(next);
  }
  return shuffled(out.map(q=>q.id),`${seed}:order`);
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
export function review(questions,keys,answers,{passed,attempts,after=REVEAL_AFTER}){
  const reveal=passed===true||attempts>=after;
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
