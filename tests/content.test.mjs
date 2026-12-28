// Quality rules for everything that learners read. The build enforces the structure; these tests look at the whole.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {contentFiles} from "../backend/lib/content-output.mjs";
import {loadContent} from "../backend/lib/content-source.mjs";
import {joinLesson,lessonProblems,splitLesson} from "../src/core/lesson-schema.mjs";
import {wrongCounts} from "./helpers/arabic.mjs";
const c=loadContent(),files=contentFiles(),lessons=c.lessons.map(l=>l.lesson),keys=Object.assign({},...c.lessons.map(l=>l.keys)),questions=lessons.flatMap(l=>l.check),single=questions.filter(q=>q.type==="single");
const library=JSON.parse(readFileSync(new URL("../content/library/videos.json",import.meta.url),"utf8")),drafts=JSON.parse(readFileSync(new URL("../content/library/video-candidates.json",import.meta.url),"utf8"));
const pairs=(value,path="",out=[])=>{if(value&&typeof value==="object"){if("en" in value&&"ar" in value&&Object.keys(value).length===2)out.push([path,value]);else for(const [k,v] of Object.entries(value))pairs(v,`${path}.${k}`,out);}return out;};

test("twelve academies hold between 120 and 180 lessons, and no module is empty",()=>{
  assert.equal(c.academies.length,12);assert(lessons.length>=120&&lessons.length<=180,String(lessons.length));assert.equal(new Set(lessons.map(l=>l.id)).size,lessons.length);
  for(const a of c.academies)for(const m of a.modules)assert(m.lessons.length>=2,`${a.id}.${m.id}`);const placed=c.academies.flatMap(a=>a.modules.flatMap(m=>m.lessons));assert.equal(placed.length,lessons.length,"each lesson has one place");
  assert.deepEqual(c.tracks.map(t=>t.id),["lead","connect","solve","deliver","adapt","craft"]);for(const t of c.tracks)assert(t.lessons.length>=5,t.id);
});
test("every text exists in Arabic and English, in the right language and without placeholders",()=>{
  for(const [name,data] of Object.entries(files))for(const [path,{en,ar}] of pairs(data)){
    if(!en&&!ar)continue;assert(en.trim()&&ar.trim(),`${name}${path}`);assert(!/lorem|\bTODO\b|\bTBD\b|xxx|undefined|\[object/i.test(`${en} ${ar}`),`${name}${path}`);
    assert(!/[\u0600-\u06ff]{12,}/.test(en),`${name}${path}: English`);if(ar.length>40&&ar!==en)assert(/[\u0600-\u06ff]/.test(ar),`${name}${path}: Arabic`);
  }
});
test("numbers and nouns agree in Arabic",()=>{
  assert.deepEqual(wrongCounts("7 يومًا، 30 أيام، 2 دروس، 7 أيام، 15 يومًا، 100 شخصًا، من 5 إلى 180"),["7 يومًا","30 أيام","2 دروس"]);
  for(const [name,data] of Object.entries(files))for(const [path,{ar}] of pairs(data))assert.deepEqual(wrongCounts(String(ar)),[],`${name}${path}`);
});
test("Arabic texts are written in standard Arabic, not in dialect",()=>{
  const dialect=/(?<!\p{L})(?:عشان|علشان|دلوقتي|مش|ايه|إيه|عايز|عاوز|ازاي|إزاي|كده|بتاع|بتاعت|اللي|لسه|مفيش|برضه|أوي|ليه)(?!\p{L})/u;for(const [name,data] of Object.entries(files))for(const [path,{ar}] of pairs(data))assert(!dialect.test(ar),`${name}${path}: ${dialect.exec(ar)?.[0]}`);
});
test("no emojis, and no straight quotation marks around Arabic",()=>{for(const [name,data] of Object.entries(files))for(const [path,{en,ar}] of pairs(data))assert(!/\p{Extended_Pictographic}/u.test(`${en}${ar}`.replace(/[©®™↔✓]/g,"")),`${name}${path}`);});
test("every question has one clear key, different options and an explanation",()=>{
  for(const q of [...questions,...c.sectors.flatMap(s=>s.check)]){const key=keys[q.id]||c.sectorKeys[q.id];assert(key?.why.en&&key.why.ar,q.id);assert(q.prompt.en&&q.prompt.ar,q.id);if(["single","multi"].includes(q.type)){assert.equal(q.options.length>=4,true,q.id);for(const l of ["en","ar"])assert.equal(new Set(q.options.map(o=>o.text[l])).size,q.options.length,`${q.id} ${l}`);for(const id of [].concat(key.answer))assert(q.options.some(o=>o.id===id),q.id);}}
  assert(questions.length>=450,String(questions.length));for(const l of ["en","ar"])assert.equal(new Set(questions.map(q=>q.prompt[l])).size,questions.length,`no question appears twice (${l})`);for(const l of lessons)assert(l.check.length>=3,l.id);
});
test("answers cannot be guessed from position or length",()=>{
  for(let i=0;i<4;i++){const share=single.filter(q=>q.options.findIndex(o=>o.id===keys[q.id].answer)===i).length/single.length;assert(share>.18&&share<.32,`position ${i}: ${share.toFixed(2)}`);}
  for(const l of ["en","ar"])for(const [name,choose] of [["longest",Math.max],["shortest",Math.min]]){const hit=single.filter(q=>{const n=q.options.map(o=>o.text[l].length);return q.options[n.indexOf(choose(...n))].id===keys[q.id].answer;}).length/single.length;assert(hit<.33,`${name} ${l}: ${hit.toFixed(2)}`);}
});
test("answer keys are only in key files",()=>{for(const [name,data] of Object.entries(files)){const text=JSON.stringify(data);if(name.startsWith("keys/")||name==="simulations.json")continue;for(const q of single.slice(0,200))assert(!text.includes(JSON.stringify(keys[q.id].why.en)),`${name} contains the explanation of ${q.id}`);if(/^(academy\/|catalog|details|sectors|library)/.test(name))assert(!/"answer":|"correctId"/.test(text),name);}});
test("option names stay the same when a lesson is saved again, so saved answers keep their meaning",()=>{
  for(const {lesson,keys:own} of c.lessons){const again=splitLesson(joinLesson(lesson,own));assert.deepEqual(again.keys,own,lesson.id);assert.deepEqual(again.lesson.check.map(q=>q.options?.map(o=>o.id)),lesson.check.map(q=>q.options?.map(o=>o.id)),lesson.id);}
});
test("every use of AI in engineering names inputs, outputs, failures, checks, confidentiality and who approves",()=>{const own=lessons.filter(l=>l.academy==="aieng");assert(own.length>=10);for(const l of own)for(const part of ["inputs","outputs","use","fail","check","privacy","approve"])assert(l.ai?.[part]?.en&&l.ai[part].ar,`${l.id} ${part}`);});
test("engineering content that needs a specialist says so",()=>{for(const id of ["aie-requirements","aie-boq","craft-coordination","craft-cost","craft-tender","craft-site","craft-sustainability","epp-boq","epp-change","epp-submittals","epp-ncr","epp-handover","epp-procurement"])assert.equal(lessons.find(l=>l.id===id).review,"specialist",id);});
test("sources are official pages, and each says how its address was checked",()=>{for(const s of c.sources){assert(/^https:\/\//.test(s.url),s.id);assert(["opened","search"].includes(s.checked),s.id);}const used=new Set(lessons.flatMap(l=>l.refs||[]));assert(used.size>=15);for(const id of used)assert(c.sources.some(s=>s.id===id),id);});
test("departments, stages, sectors and journeys point to real lessons and skills",()=>{
  for(const path of c.careers)for(const role of path.roles)assert(role.experience.length>=2&&role.experience.every(x=>x.en&&x.ar),`${role.id}: experience`);
  const ids=new Set(lessons.map(l=>l.id)),skills=new Set(c.skills.map(s=>s.id));assert(c.departments.length>=25);assert.equal(c.stages.length,8);assert.equal(c.sectors.length,8);
  for(const d of c.departments){assert(d.technical.length>=4&&d.digital.length>=2&&d.ai.length>=2,d.id);for(const l of [...d.technical,...d.digital,...d.ai])assert(ids.has(l),`${d.id} ${l}`);for(const s of d.skills)assert(skills.has(s),`${d.id} ${s}`);}
  for(const s of c.stages)for(const l of s.lessons)assert(ids.has(l),`${s.id} ${l}`);for(const s of c.sectors){for(const l of s.lessons)assert(ids.has(l),`${s.id} ${l}`);assert.equal(s.check.length,3);}for(const j of c.journeys)for(const t of j.phases.flatMap(p=>p.tasks))if(t.lesson)assert(ids.has(t.lesson),`${j.id} ${t.lesson}`);
  for(const s of c.skills)assert(lessons.some(l=>l.skills.includes(s.id)),`no lesson teaches ${s.id}`);
});
test("no department claims to be confirmed by the company, and nothing pretends to be a policy",()=>{assert(c.departments.every(d=>["published","proposed"].includes(d.status)),[...new Set(c.departments.map(d=>d.status))].join());const text=JSON.stringify(files["knowledge.json"])+JSON.stringify(files["templates.json"]);assert(!/KAD(?:esigns)? policy (?:requires|says)|سياسة كاد تنص/i.test(text));});
test("at least 75 prompts, each with fields, a check and a data class",()=>{assert(c.prompts.length>=75);for(const p of c.prompts){assert(p.checks.length&&["public","internal","confidential"].includes(p.data),p.id);const names=new Set([...p.template.en.matchAll(/\{([a-z0-9_]+)\}/gi)].map(m=>m[1]));for(const s of p.slots)assert(names.has(s.id),`${p.id} ${s.id}`);}});
test("simulations always lead to an end, and every choice has feedback",()=>{
  assert(c.simulations.length>=15);for(const s of c.simulations){const seen=new Set(),ends=new Set(),walk=id=>{if(seen.has(id))return;const step=s.steps[id];assert(step,`${s.id}: ${id}`);seen.add(id);if(!step.choices?.length){ends.add(id);return;}assert(step.choices.length>=2,`${s.id}: ${id}`);for(const o of step.choices){assert(o.feedback.en&&o.feedback.ar&&Number.isInteger(o.points),`${s.id}: ${id}`);walk(o.next);}};walk(s.first);assert.equal(seen.size,Object.keys(s.steps).length,`${s.id}: every step can be reached`);assert(ends.size>=2,`${s.id}: different ends`);assert(s.max>0,s.id);}
});
test("video lessons keep their honest notes, and unchecked videos stay drafts",()=>{
  assert.equal(library.lessons.length,20);assert.equal(new Set(library.lessons.map(l=>l.youtubeId)).size,20);for(const l of library.lessons)assert(l.source&&/^\d{4}-\d{2}-\d{2}$/.test(l.checkedAt)&&/^\d{1,2}:\d{2}$/.test(l.length)&&!("durationSeconds" in l)&&!("captions" in l),`${l.id}: the length was looked up, and nothing is claimed about captions`);
  assert.equal(Object.values(files["library.json"].questions).flat().length,119);const text=JSON.stringify(files);for(const l of ["ar","en"])for(const d of drafts[l]){assert.equal(d.status,"draft");assert(!text.includes(d.youtubeId),`${d.youtubeId} must not be published`);}
});
test("every course has videos, each belongs to a lesson and comes from a named publisher, and none appears twice",()=>{
  const known=new Set(lessons.map(l=>l.id)),all=[...c.clips.map(x=>[x.id,x.youtube]),...library.lessons.map(l=>[l.id,l.youtubeId])];for(const i of [0,1])assert.equal(new Set(all.map(x=>x[i])).size,all.length,"one address, one video");
  for(const a of c.academies)assert(c.clips.some(x=>x.course===a.id),a.id);assert(c.clips.length>=100);assert(c.clips.filter(x=>x.language==="ar").length>=25,"enough of them are in Arabic");assert(new Set(c.clips.flatMap(x=>x.lessons)).size>=100,"most lessons have one");
  for(const x of c.clips){assert(x.lessons.every(l=>known.has(l))&&x.source.en&&x.source.ar&&x.watch.length,x.id);assert.equal(/[\u0600-\u06ff]/.test(x.title.en),false,x.id);for(const w of x.watch)assert(!/\b(?:he|she|his|her|him)\b/i.test(w.en),`${x.id}: a hint speaks about the content, not about a person`);}
  const shown=files["details.json"].clips;assert.equal(shown.length,c.clips.length);assert(shown.every(x=>/^[\w-]{11}$/.test(x.youtubeId)&&x.minutes>=1&&x.minutes<=40&&files["clips.json"][x.id].length));
});
test("the rules of the build find mistakes",()=>{const {lesson,keys:own}=c.lessons[0],known={lessons:new Set(lessons.map(l=>l.id)),skills:new Set(c.skills.map(s=>s.id)),refs:new Set(c.sources.map(s=>s.id))},good=joinLesson(lesson,own);assert.deepEqual(lessonProblems(good,{known}),[]);for(const change of [{title:{en:"x",ar:""}},{questions:good.questions.slice(0,2)},{skills:["flying"]},{pre:["nothing"]},{steps:[]},{level:"L9"}])assert(lessonProblems({...good,...change},{known}).length>0,JSON.stringify(change).slice(0,60));});
