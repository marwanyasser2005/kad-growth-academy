// Opening the record of a person: what wins when the copies on one device differ.
import test from "node:test";
import assert from "node:assert/strict";
const NEW="kad-growth.open.v4",OLD="kad-growth.open.v1",SEEN=`${OLD}.seen`,local=new Map(),database=new Map();
globalThis.localStorage={getItem:k=>local.has(k)?local.get(k):null,setItem:(k,v)=>{local.set(k,String(v));},removeItem:k=>{local.delete(k);}};
// The smallest stand-in for IndexedDB that the snapshot code needs.
globalThis.indexedDB={open(){
  const request={};
  queueMicrotask(()=>{request.result={close(){},transaction(){
    const tx={},done=result=>{const r={result};queueMicrotask(()=>tx.oncomplete?.());return r;};
    tx.objectStore=()=>({get:k=>done(database.get(k)),put:(v,k)=>{database.set(k,v);return done();},delete:k=>{database.delete(k);return done();}});return tx;
  }};request.onsuccess();});
  return request;
}};
const store=await import("../src/core/store.mjs"),{freshState}=await import("../src/core/state.mjs");
const older=(...notes)=>JSON.stringify({schemaVersion:2,language:"en",notes:notes.map(text=>({id:text,text}))}),goal={id:"g",text:"Made in release 4",skill:"",due:"",done:false,evidence:""};
const current=(...notes)=>({...freshState(),language:"en",notes:notes.map(text=>({id:text,text})),plan:{...freshState().plan,goals:[goal]}});
// What still waits to be written belongs to the case before, so it goes first.
const start=async(entries,snapshots={})=>{store.flushSnapshot();await new Promise(r=>setTimeout(r,5));local.clear();database.clear();for(const [k,v] of Object.entries(entries))local.set(k,v);for(const [k,v] of Object.entries(snapshots))database.set(k,v);return store.openRecord();};
const now=()=>[store.state.plan.goals.length,store.state.notes.map(n=>n.id).sort()];
test.after(()=>store.flushSnapshot());

test("the record of an earlier release comes over once and stays untouched",async()=>{
  assert.deepEqual(await start({[OLD]:older("a")}),{restored:false});assert.deepEqual(now(),[0,["a"]]);assert.equal(local.get(OLD),older("a"));
  store.state.notes=[];store.persist();await store.openRecord();assert.deepEqual(now(),[0,[]],"a deleted note does not come back");
});
test("a missing or damaged record comes from its own copy first, then takes over what the old tab added",async()=>{
  for(const damage of [{},{[NEW]:"{broken"}]){
    assert.deepEqual(await start({...damage,[OLD]:older("a","b"),[SEEN]:older("a")},{[NEW]:current("a")}),{restored:true});assert.deepEqual(now(),[1,["a","b"]]);
    assert.equal(JSON.parse(local.get(NEW)).plan.goals.length,1);assert.equal(local.get(`${NEW}.damaged`),damage[NEW],"the damaged text is kept");
  }
});
test("when only the earlier record is left, it opens although it was taken over before",async()=>{
  for(const damage of [{},{[NEW]:"{broken"}]){assert.deepEqual(await start({...damage,[OLD]:older("a"),[SEEN]:older("a")}),{restored:true});assert.deepEqual(now(),[0,["a"]]);assert.equal(JSON.parse(local.get(NEW)).notes.length,1);}
});
test("the copy of an earlier release opens when the browser storage was cleared",async()=>{
  assert.deepEqual(await start({},{[OLD]:JSON.parse(older("a"))}),{restored:true});assert.deepEqual(now(),[0,["a"]]);
});
test("an old tab adds its work and never replaces the record, however this visit began",async()=>{
  const write=text=>{local.set(OLD,text);assert(store.adoptExternalChange({key:OLD,newValue:text}));};
  await start({});store.state.language="en";store.state.plan.goals=[goal];store.persist();write(older("a"));assert.deepEqual(now(),[1,["a"]],"after a first visit");
  await start({},{[NEW]:current()});write(older("a"));assert.deepEqual(now(),[1,["a"]],"after a restore");
  await store.resetRecord();store.state.plan.goals=[goal];store.persist();write(older("b"));assert.deepEqual(now(),[1,["b"]],"after a reset");
});

test("Arabic counts follow the grammar of the sentence around them",()=>{
  const {acc,gen,nCourses,nDays,nHours,nLessons,nMinutes,nTime,state}=store;state.language="ar";
  assert.equal(`أنهيت ${acc(nLessons(1))}`,"أنهيت درسًا واحدًا");assert.equal(`أنهيت ${acc(nLessons(2))}`,"أنهيت درسين");assert.equal(`أنهيت ${acc(nLessons(3))}`,"أنهيت 3 دروس");assert.equal(`أنهيت ${acc(nLessons(11))}`,"أنهيت 11 درسًا");
  assert.equal(nTime(120),"نحو ساعتين");assert.equal(nTime(95),"نحو ساعتين");assert.equal(nTime(300),"نحو 5 ساعات");assert.equal(gen(nMinutes(2)),"دقيقتين");assert.equal(gen(nDays(2)),"يومين");assert.equal(gen(nCourses(1)),"كورس واحد");assert.equal(gen(nHours(1)),"ساعة واحدة");
  state.language="en";assert.equal(acc(nLessons(1)),"1 lesson");assert.equal(nTime(120),"about 2 hours");
});
