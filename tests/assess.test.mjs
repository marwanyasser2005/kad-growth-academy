// Test rules that the browser and the server share.
import test from "node:test";
import assert from "node:assert/strict";
import {loadContent} from "../backend/lib/content-source.mjs";
import {PASS,REVEAL_AFTER,answered,dueReviews,grade,isCorrect,pickQuestions,review,shuffled,testLessons} from "../src/core/assess.mjs";
import {answerAll,answerFor} from "./helpers/answers.mjs";
const content=loadContent(),lessons=content.lessons.map(l=>l.lesson),keys=Object.assign({},...content.lessons.map(l=>l.keys)),all=lessons.flatMap(l=>l.check),catalog={academies:content.academies,lessons};

test("every question of every type can be answered right and wrong",()=>{
  for(const q of all){assert(answered(q,answerFor(q,keys[q.id])),q.id);assert(isCorrect(q,keys[q.id],answerFor(q,keys[q.id])),q.id);assert(answered(q,answerFor(q,keys[q.id],false)),q.id);assert(!isCorrect(q,keys[q.id],answerFor(q,keys[q.id],false)),q.id);}
  assert.deepEqual([...new Set(all.map(q=>q.type))].sort(),["match","multi","order","single"]);
});
test("broken answers never count and never crash",()=>{for(const q of all.slice(0,60))for(const bad of [undefined,null,"",42,"nothing",[],["nothing"],{},{a:"b"},[null]]){assert.equal(isCorrect(q,keys[q.id],bad),false);assert.equal(isCorrect(q,undefined,bad),false);}});
test("the pass mark is 80 percent; an empty test is never passed",()=>{
  const lesson=lessons.find(l=>l.check.length===5),score=n=>grade(lesson.check,keys,answerAll(lesson.check,keys,n));assert.equal(PASS,80);assert.deepEqual([score(4).percent,score(4).passed,score(3).passed],[80,true,false]);assert.deepEqual([grade(lesson.check,keys,{}).percent,grade([],{},{}).passed],[0,false]);assert.equal(grade(lesson.check,keys,{},null).passed,null);
});
test("the right answer stays hidden until a pass or the third attempt",()=>{
  const lesson=lessons[0],wrong=answerAll(lesson.check,keys,0),seen=(passed,attempts)=>review(lesson.check,keys,wrong,{passed,attempts});assert.equal(REVEAL_AFTER,3);assert(!seen(false,2).revealed&&!seen(false,2).items.some(i=>"answer" in i));assert(seen(false,3).items.every(i=>i.answer));assert(seen(true,1).revealed);assert(seen(false,1).items.every(i=>i.why.en&&i.why.ar));
});
test("mixing keeps every item, repeats with the same seed and leaves the input alone",()=>{const list=["a","b","c","d","e"],out=shuffled(list,"seed");assert.deepEqual(list,["a","b","c","d","e"]);assert.deepEqual([...out].sort(),list);assert.deepEqual(shuffled(list,"seed"),out);assert.notDeepEqual(shuffled(list,"other"),out);});
test("tests spread over the lessons, bring back mistakes and prefer unseen questions",()=>{
  const own=content.academies.find(a=>a.id==="soft").modules[0].lessons.map(id=>lessons.find(l=>l.id===id)),ids=pickQuestions({lessons:own,count:10,seed:"1"});assert.equal(new Set(ids).size,10);const per=own.map(l=>ids.filter(id=>id.startsWith(`${l.id}-q`)).length);assert(Math.max(...per)-Math.min(...per)<=1,per.join());
  const wrong=ids.slice(0,3),next=pickQuestions({lessons:own,count:10,seed:"2",wrong,seen:ids});assert(wrong.every(id=>next.includes(id)));assert(next.filter(id=>ids.includes(id)&&!wrong.includes(id)).length<7,"most other questions are new");assert.equal(pickQuestions({lessons:own.slice(0,1),count:50,seed:"3"}).length,own[0].check.length);
  for(let i=0;i<200;i++){const all=pickQuestions({lessons:own,count:10,seed:`w${i}`,wrong:ids.slice(0,5),seen:ids});assert(ids.slice(0,5).every(id=>all.includes(id)),"five mistakes always return");assert.equal(new Set(all).size,10);const many=pickQuestions({lessons:own,count:10,seed:`m${i}`,wrong:ids,seen:ids});assert(many.filter(id=>ids.includes(id)).length<=6,"a repeated test is not the same test");}
});
test("each test knows its lessons",()=>{assert.deepEqual(testLessons(catalog,"review","connect-listen.7"),["connect-listen"]);for(const [kind,ref] of [["review","connect-listen.9"],["review","nothing.7"],["module","soft.nothing"],["final","nothing"],["other","soft"]])assert.deepEqual(testLessons(catalog,kind,ref),[]);assert(testLessons(catalog,"final","soft").length>20);});
test("review checks open after 7 and 30 days, one at a time",()=>{
  const now=Date.parse("2026-12-27T12:00:00Z"),at=d=>new Date(now-d*86400000).toISOString(),due=dueReviews({a:{at:at(6)},b:{at:at(8)},c:{at:at(40)},d:{at:at(40),d7:{at:at(30),percent:100}},e:{at:at(40),d7:{at:at(30),percent:100},d30:{at:at(2),percent:67}},f:{at:"broken"}},now);assert.deepEqual(due.map(r=>`${r.lesson}${r.days}`).sort(),["b7","c7","d30"]);
});
