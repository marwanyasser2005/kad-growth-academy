// The learning record: loading, saving, backups and records of every earlier release.
import test from "node:test";
import assert from "node:assert/strict";
import {applicationProblem,canIssueRecord,checksumString,lessonComplete,unitComplete,validateTextFields,validYoutubeId} from "../src/core/engine.mjs";
import {recordFromLegacy} from "../src/core/idb.mjs";
import {OLDER_KEY,SCHEMA_VERSION,STORAGE_KEY,accountKey,backupPayload,freshState,loadState,mergeOlder,olderKey,recoverStorage,saveState,validateImport} from "../src/core/state.mjs";
const copy=x=>JSON.parse(JSON.stringify(x)),TEXT="A specific workplace action with observed evidence and a clear adjustment for the next attempt.";
const memory=()=>{const entries=new Map();return {entries,getItem:k=>entries.get(k)||null,setItem:(k,v)=>entries.set(k,v),removeItem:k=>entries.delete(k)};};

test("reading, knowledge and application stay separate steps of a lesson",()=>{
  assert(unitComplete({readConfirmed:true,bestScore:80,application:TEXT}));
  for(const change of [{readConfirmed:false},{bestScore:79},{application:"short"},{application:" ".repeat(200)}])assert(!unitComplete({readConfirmed:true,bestScore:100,application:TEXT,...change}),JSON.stringify(change));
  assert(!unitComplete());
});
test("video lessons need a passed check and a reflection, never playback data",()=>{
  const p={bestScore:80,reflection:"A specific application reflection with more than forty characters."};assert(lessonComplete(p));assert(!lessonComplete({...p,bestScore:79}));assert(!lessonComplete({...p,reflection:" ".repeat(90)}));
  assert(validYoutubeId("ieYl_Uht-_k"));for(const bad of ["https://youtube.com/watch?v=ieYl_Uht-_k",'"><script>',"short",null])assert(!validYoutubeId(bad));
});
test("the record of the video library stays locked without practice and capstone",()=>{
  const s=freshState(),lessons=[{id:"a"},{id:"b"}],cases=[{id:"c"}];for(const l of lessons)s.progress[l.id]={bestScore:100,reflection:TEXT};assert(!canIssueRecord(lessons,cases,s));s.practices.c={status:"submitted",fields:{}};assert(!canIssueRecord(lessons,cases,s));s.capstone.status="submitted";assert(canIssueRecord(lessons,cases,s));
  assert.deepEqual(validateTextFields({a:"short",b:"z".repeat(35)},[{id:"a"},{id:"b"}],30),["a"]);
});
test("a new record is empty, asks for a language and invents nothing",()=>{
  const s=freshState();assert.equal(s.schemaVersion,SCHEMA_VERSION);assert.equal(s.language,null);assert(s.deviceProfileId.length>0);assert.deepEqual([s.unitProgress,s.tests,s.activity,s.selfSkills],[{},{},{},{}]);assert.deepEqual(validateImport(copy(s)),s);
});
test("storage keeps data, never deletes a damaged record and survives a blocked browser",()=>{
  const storage=memory(),s=freshState();recoverStorage(storage);s.profile.name="Local";assert(saveState(s,storage));assert.equal(loadState(storage).profile.name,"Local");
  storage.entries.set(STORAGE_KEY,"{broken");assert.equal(loadState(storage).profile.name,"");assert.equal(storage.entries.get(STORAGE_KEY),"{broken");assert.equal(saveState(s,storage),false,"a damaged record is not overwritten");recoverStorage(storage);
  const blocked={getItem:()=>{throw new Error("denied");},setItem:()=>{throw new Error("quota");},removeItem:()=>{}};assert.doesNotThrow(()=>loadState(blocked));assert.equal(saveState(freshState(),blocked),false);recoverStorage(blocked);assert.notEqual(accountKey("a"),accountKey("b"));
});
test("a backup keeps every part and shows tampering",()=>{
  const s=freshState();s.language="ar";s.profile.sectors=["sports"];s.unitProgress["lead-trust"]={readConfirmed:true,bestScore:80,application:TEXT,attempts:[{percent:80,at:"2026-12-27"}]};s.unitDrafts["lead-coach"]={answers:{"lead-coach-q1":"oabc","lead-coach-q2":["o1","o2"],"lead-coach-q3":{l1:"r2"}},application:"draft"};
  s.tests["module:soft.communicate"]={attempts:[{percent:90,at:"2026-12-27",ids:["a-q1"],wrong:[]}],best:90,passedAt:"2026-12-27"};s.simulations.x={runs:[{at:"2026-12-27",points:4,end:"good",path:[0,1]}],draft:[],reflection:"note"};s.selfSkills.listening={level:3,at:"2026-12-27"};
  s.plan.goals=[{id:"g",text:"One goal",skill:"listening",due:"2027-01-31",done:false,evidence:""}];s.prompts.own=[{id:"p",title:"Mine",text:"Write a list",at:"2026-12-27"}];s.marks=[{type:"lesson",id:"lead-trust",at:"2026-12-27"}];s.drafts["studio:lesson:x"]="x".repeat(60000);s.teamQueue=[{kind:"quiz",unitId:"lead-trust",payload:{}}];
  const file=copy(backupPayload(s)),back=validateImport(file);for(const key of Object.keys(s))if(!["teamQueue","updatedAt"].includes(key))assert.deepEqual(back[key],s[key],key);assert.deepEqual(back.teamQueue,[],"waiting team work never travels in a backup");
  file.unitProgress["lead-trust"].bestScore=100;assert.throws(()=>validateImport(file));assert.equal(checksumString({x:1}),checksumString({x:1}));assert.notEqual(checksumString({x:1}),checksumString({x:2}));
});
test("foreign, polluted and malformed files are refused",()=>{
  for(const bad of [null,[],{},{schemaVersion:99},JSON.parse('{"schemaVersion":1,"__proto__":{"admin":true}}'),{...freshState(),unknown:1},{...freshState(),drafts:{a:"x".repeat(7000000)}}])assert.throws(()=>validateImport(bad));
  for(const bad of [{progress:[]},{profile:{name:42}},{progress:{x:{bestScore:200}}},{quizDrafts:{x:{order:"no"}}},{skillRatings:{a:9}},{unitProgress:{a:{last:{answers:{q:5},percent:10}}}},{sectorChecks:{a:{}}},{profile:{sectors:[1]}},{selfSkills:{a:{level:7}}},{tests:{a:{best:900}}},{plan:{horizon:"5"}},{theme:"<b>"},{language:"fr"}])assert.throws(()=>validateImport({...freshState(),...bad}),JSON.stringify(bad));
});
test("records of releases 1, 2 and 3 arrive complete",()=>{
  const v1={schemaVersion:1,language:"ar",progress:{l1:{duration:100,watched:[5],selfConfirmed:true,bestScore:100,reflection:"Kept reflection text.",attempts:[{percent:100,at:"2026-01-01"}]}}},one=validateImport(copy(v1));
  assert.equal(one.schemaVersion,SCHEMA_VERSION);assert.equal(one.migratedFrom,"kad-growth.open.v1");assert.deepEqual([one.progress.l1.selfConfirmed,one.progress.l1.watched,one.progress.l1.reflection],[false,[5],"Kept reflection text."]);assert.equal(one.migrationAudit[0].grandfatheredSelfConfirmations,1);
  const three={schemaVersion:2,updatedAt:"2026-12-01T00:00:00.000Z",language:"en",theme:"dark",profile:{name:"A",department:"MEP",role:"leader",weeklyGoal:90,sectors:["culture"]},unitProgress:{"lead-trust":{readConfirmed:true,bestScore:100,application:TEXT,completedAt:"2026-11-20T00:00:00.000Z",attempts:[{percent:100,at:"2026-11-20"}]}},unitDrafts:{"lead-coach":{answers:{"lead-coach-q1":"o2"},order:{},application:"half a sentence"}},saved:["what-is-leadership"],toolValues:{manual:{f1:"mine"}},skillRatings:{"mep-s1":2},notes:[{id:"n",text:"kept"}]};
  const s=validateImport(copy(three));assert.deepEqual(s.unitProgress,three.unitProgress);assert.deepEqual([s.profile.department,s.profile.role,s.profile.weeklyGoal,s.theme],["mep","team-leader",90,"dark"]);assert.equal(s.unitDrafts["lead-coach"].application,"half a sentence");assert.equal(s.unitDrafts["lead-coach"].answers,undefined,"old answer numbers mean something else now");
  assert.equal(s.reviews["lead-trust"].at,"2026-11-20T00:00:00.000Z","passed lessons enter the review rhythm");assert.deepEqual(s.marks.map(m=>[m.type,m.id]),[["video","what-is-leadership"]]);assert.equal(s.toolValues.manual.f1,"mine");assert.equal(s.notes[0].text,"kept");assert.equal(s.prefs.setup,true);assert.deepEqual(validateImport(copy(s)),s,"a second import changes nothing");
});
test("changes from a tab of an earlier release come over, and nothing newer gets lost",()=>{
  assert.notEqual(STORAGE_KEY,OLDER_KEY);assert.equal(olderKey(accountKey("a")),`${OLDER_KEY}.account.a`);
  const old=extra=>validateImport({schemaVersion:2,language:"ar",theme:"light",profile:{name:"Mona",department:"",role:"",weeklyGoal:60,sectors:[]},notes:[{id:"n1",text:"one"},{id:"n2",text:"two"}],saved:["v1"],unitProgress:{u1:{readConfirmed:true,bestScore:60,application:"short",attempts:[{percent:60,at:"2026-01-01"}]}},practices:{c1:{fields:{a:"x"},status:"draft"}},toolValues:{},...extra}),base=old({});
  const mine=copy(base);mine.plan.goals=[{id:"g",text:"New goal",skill:"",due:"",done:false,evidence:""}];mine.notes=[{id:"n2",text:"two, longer here"}];mine.theme="dark";mine.unitProgress.u1.application="a much longer text here";mine.unitProgress.u2={readConfirmed:true,bestScore:100,application:"",attempts:[]};mine.marks=[];
  assert.deepEqual(mergeOlder(mine,copy(base),base),mine,"without a change there nothing happens here");
  const theirs=old({theme:"light",language:"en",notes:[{id:"n1",text:"one"},{id:"n2",text:"two"},{id:"n3",text:"three"}],saved:["v1","v2"],unitProgress:{u1:{readConfirmed:true,bestScore:100,application:"short",attempts:[{percent:60,at:"2026-01-01"},{percent:100,at:"2026-01-02"}],completedAt:"2026-01-02"}},practices:{c1:{fields:{a:"x",b:"y"},status:"submitted"}}}),both=mergeOlder(mine,theirs,base);
  assert.deepEqual(both.notes.map(n=>[n.id,n.text]),[["n2","two, longer here"],["n3","three"]],"a note deleted here stays deleted");assert.deepEqual([both.unitProgress.u1.bestScore,both.unitProgress.u1.application,both.unitProgress.u1.attempts.length,both.unitProgress.u2.bestScore],[100,"a much longer text here",2,100]);
  assert.deepEqual([both.plan.goals.length,both.theme,both.language,both.practices.c1.status,both.practices.c1.fields.b],[1,"dark","en","submitted","y"]);assert.deepEqual(both.marks.map(m=>m.id),["v2"]);assert.equal(both.reviews.u1.at,"2026-01-02");assert.deepEqual(validateImport(copy(both)).plan,both.plan,"the result is a valid record");
  const lost=mergeOlder(mine,theirs,null);assert.equal(lost.plan.goals.length,1);assert(lost.notes.length>=2,"without the earlier copy everything is kept");
});
test("backup files written by releases 2.1 and 3.0 still open",()=>{
  const old={schemaVersion:2,language:"en",progress:{},notes:[],saved:[],practices:{},capstone:{fields:{},status:"draft"},deviceProfileId:"d",unitProgress:{"lead-trust":{readConfirmed:true}}},part=Object.fromEntries(["schemaVersion","progress","notes","saved","practices","capstone","deviceProfileId"].map(k=>[k,old[k]]));
  assert.equal(validateImport(copy({...old,exportedAt:"2026-09-17",checksum:checksumString(part)})).unitProgress["lead-trust"].readConfirmed,true);assert.throws(()=>validateImport(copy({...old,notes:[{id:"x",text:"y"}],exportedAt:"2026-09-17",checksum:checksumString(part)})));
  assert.equal(validateImport(copy({...old,exportedAt:"2026-12-01",checksumVersion:2,checksum:checksumString(old)})).language,"en");
});
test("the split browser database of release 2.1 is rebuilt",()=>{
  const record=recordFromLegacy({metadata:{updatedAt:"t",deviceProfileId:"d",issues:[]},preferences:{language:"ar",reducedMotion:false,highContrast:false,theme:"dark"},profile:{name:"A"},lessonProgress:{},unitProgress:{"lead-trust":{readConfirmed:true}},notes:[{id:"n",text:"kept"}]}),s=validateImport(record);assert.equal(s.theme,"dark");assert.equal(s.unitProgress["lead-trust"].readConfirmed,true);assert.equal(s.notes[0].text,"kept");assert.equal(recordFromLegacy({}),null);
});
test("an application needs length and different words",()=>{
  assert.equal(applicationProblem("too short"),"short");assert.equal(applicationProblem("a".repeat(120)),"words");assert.equal(applicationProblem("done done done ".repeat(10)),"words");
  assert.equal(applicationProblem("I sent the door schedule on Sunday with one question for the contractor, and the answer came on the same day."),"");
  assert.equal(applicationProblem("كتبت ثلاثة معايير للمدخل واتفقت عليها مع قائد الفريق قبل إصدار الرسومات يوم الثلاثاء، فلم نحتج إلى مراجعة ثانية."),"");
});
