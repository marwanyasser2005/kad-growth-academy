// Certificates, levels, the word of the day, colours, drawings and the voice: the rules behind the new pages.
import {test} from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {contentFiles} from "../backend/lib/content-output.mjs";
import {loadContent} from "../backend/lib/content-source.mjs";
const content=loadContent(),files=contentFiles();globalThis.fetch=async path=>({ok:true,json:async()=>structuredClone(files[String(path).replace(/^content\//,"")])});
const {loadCatalog,loadDetails,catalog}=await import("../src/core/content.mjs");await loadCatalog();await loadDetails();
const {setState}=await (async()=>{const store=await import("../src/core/store.mjs");return {setState:next=>{store.replaceState({...store.state,language:"en",...next});}};})();
const {state}=await import("../src/core/store.mjs"),{allAwards,award,localNumber,markAwards,newAwards}=await import("../src/core/awards.mjs"),{LEVELS,levelOf}=await import("../src/core/levels.mjs");
const {HUES,hue,hueName,hueStyle}=await import("../src/ui/hues.mjs"),{BUILDINGS,built,buildingSvg,stairsSvg,town}=await import("../src/ui/iso.mjs"),{qr}=await import("../src/ui/qr.mjs"),{dailyWord}=await import("../src/ui/daily.mjs"),{pdfBytes}=await import("../src/ui/cert-files.mjs");
const live=async()=>(await import("../src/core/store.mjs")).state;
const done=(at="2026-12-01T00:00:00.000Z",bestScore=100)=>({readConfirmed:true,bestScore,application:"x".repeat(90),attempts:[],completedAt:at}),required=id=>catalog.academies.find(a=>a.id===id).modules.filter(m=>m.id!=="advanced").flatMap(m=>m.lessons),passed=(best,at="2026-12-05T00:00:00.000Z")=>({attempts:[],best,passedAt:at});
const progress=(ids,...more)=>Object.fromEntries(ids.map(id=>[id,done(...more)]));

test("a course certificate needs every required lesson and the final test, a track every lesson",()=>{
  setState({unitProgress:progress(required("onboarding")),tests:{}});assert.equal(award("onboarding").ready,false,"the final test is open");
  setState({tests:{"final:onboarding":passed(92)}});const a=award("onboarding");assert.equal(a.ready,true);assert.equal(a.score,92);assert.equal(a.at,"2026-12-05T00:00:00.000Z","the day of the last condition");assert.equal(a.lessons,required("onboarding").length);
  const track=catalog.tracks.find(t=>t.id==="solve");setState({unitProgress:progress(track.lessons.slice(1))});assert.equal(award("track.solve").ready,false);assert.equal(award("track.solve").percent,80);setState({unitProgress:progress(track.lessons,"2026-12-09T00:00:00.000Z",90)});const t=award("track.solve");assert.deepEqual([t.ready,t.score,t.at],[true,90,"2026-12-09T00:00:00.000Z"]);
});
test("optional lessons count on the certificate only when they are done",()=>{
  const course=catalog.academies.find(a=>a.modules.some(m=>m.id==="advanced")),extra=course.modules.find(m=>m.id==="advanced").lessons,must=required(course.id);setState({unitProgress:progress(must),tests:{[`final:${course.id}`]:passed(80)}});assert.equal(award(course.id).lessons,must.length);
  setState({unitProgress:progress([...must,extra[0]])});assert.equal(award(course.id).lessons,must.length+1);assert.equal(award(course.id).ready,true);
});
test("a specialization is ready when all its courses are, and never before",()=>{
  for(const spec of catalog.specializations){
    const tests=Object.fromEntries(spec.courses.map((c,i)=>[`final:${c}`,passed(80+i*4)])),ids=spec.courses.flatMap(required);setState({unitProgress:progress(ids.slice(1)),tests});assert.equal(award(`spec.${spec.id}`).ready,false,spec.id);
    setState({unitProgress:progress(ids),tests:{}});assert.equal(award(`spec.${spec.id}`).percent,99,"the last percent waits for the final tests");
    setState({unitProgress:progress(ids),tests});const a=award(`spec.${spec.id}`);assert.equal(a.ready,true,spec.id);assert.equal(a.percent,100,"optional lessons do not hold it back");assert.equal(a.courses.length,spec.courses.length);assert.equal(a.lessons,ids.length);assert.equal(a.score,Math.round(spec.courses.reduce((n,c,i)=>n+80+i*4,0)/spec.courses.length));
  }
  assert.equal(award("spec.nothing"),null);assert.equal(award("track.nothing"),null);assert.equal(award("nothing"),null);
});
test("every course belongs to at least one specialization, and each stage finds one",()=>{
  const used=new Set(catalog.specializations.flatMap(s=>s.courses));assert.deepEqual(catalog.academies.map(a=>a.id).filter(id=>!used.has(id)),[]);assert.deepEqual(catalog.stages.map(s=>s.id).filter(id=>!catalog.specializations.some(x=>x.stages.includes(id))),[]);
});
test("the personal number stays the same for the same certificate and differs between certificates",async()=>{
  setState({unitProgress:progress([...required("onboarding"),...required("security")]),tests:{"final:onboarding":passed(92),"final:security":passed(90)}});const numbers=allAwards().map(localNumber);assert.equal(new Set(numbers).size,numbers.length);assert.equal(localNumber(award("onboarding")),localNumber(award("onboarding")));for(const n of numbers)assert.match(n,/^KAD-[A-Z0-9-]+-\d{4}-[0-9A-F]{4}-[0-9A-F]{4}$/);
});
test("a new certificate is announced once",async()=>{
  setState({unitProgress:progress(required("onboarding")),tests:{"final:onboarding":passed(92)},notices:{read:[],off:[]}});assert.deepEqual(newAwards().map(a=>a.ref),["onboarding"]);markAwards(newAwards());assert.deepEqual(newAwards(),[]);assert((await live()).notices.read.includes("award:onboarding"));
});
test("levels rise with the points and never fall",()=>{
  let before=0;for(let p=0;p<9000;p+=37){const l=levelOf(p);assert(l.number>=before);assert(l.percent>=0&&l.percent<=100,`${p}: ${l.percent}`);before=l.number;}assert.equal(levelOf(0).number,1);assert.equal(levelOf(99999).number,LEVELS.length);assert.equal(levelOf(99999).percent,100);
});
test("the word of the day comes back only after all others, and the right meaning is among the choices",()=>{
  const words=content.glossary,seen=new Set();for(let day=0;day<words.length;day++){const {word,options}=dailyWord(words,day);assert(!seen.has(word.id),word.id);seen.add(word.id);assert.equal(options.length,3);assert.equal(new Set(options.map(o=>o.id)).size,3);assert(options.includes(word));}assert.equal(dailyWord(words,words.length).word.id,dailyWord(words,0).word.id);
});
const light=hex=>{const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b;},contrast=(a,b)=>{const [x,y]=[light(a),light(b)].sort((m,n)=>n-m);return (x+.05)/(y+.05);};
test("every course has its own colour, and text on it stays readable",()=>{
  assert.deepEqual(Object.keys(HUES).sort(),catalog.academies.map(a=>a.id).sort());
  for(const [id,h] of Object.entries(HUES)){assert(contrast(h.a,"#FFFFFF")>=4.5,`${id}: white on the button`);assert(contrast(h.p,h.o)>=4.5,`${id}: text on the panel`);assert(contrast(h.b,"#1A1D49")>=4.5,`${id}: pastel on night blue`);}
  assert.equal(new Set(Object.values(HUES).map(h=>h.a)).size,12);assert.equal(hueName("our-own-course"),hueName("our-own-course"));assert(HUES[hueName("our-own-course")]);assert.equal(hue("lead"),HUES.lead);assert.match(hueStyle("lead"),/^--a:#[0-9A-F]{6};/);
});
test("every course has a building that only grows, and the roof waits for the certificate",()=>{
  assert.deepEqual(Object.keys(BUILDINGS).sort(),catalog.academies.map(a=>a.id).sort());
  for(const id of Object.keys(BUILDINGS)){let before=0;const total=BUILDINGS[id].parts.length;for(let p=0;p<=100;p++){const n=built(id,p/100);assert(n>=before);if(p>0)assert(n>=1,"the first lesson shows");if(p<100)assert(n<total);before=n;}assert.equal(built(id,1),total);
    for(const mode of ["day","night","model"]){const svg=buildingSvg(id,{mode,progress:.5});assert(!/undefined|NaN/.test(svg),`${id} ${mode}`);}}
  assert(!/undefined|NaN/.test(stairsSvg(7,"solve",{done:3})));assert.equal((town(catalog.academies.map(a=>({id:a.id,title:a.id,progress:0,path:`/academies/${a.id}`}))).match(/class="lot"/g)||[]).length,12);assert(!/undefined|NaN/.test(buildingSvg("our-own-course",{progress:.4})),"a course of the company gets a building, too");
});
test("the QR code is the one that an independent reader understood",()=>{
  const hash=text=>createHash("sha256").update(qr(text).map(r=>r.map(Number).join("")).join("\n")).digest("hex").slice(0,16);assert.equal(qr("KAD").length,21);assert.equal(qr("x".repeat(106)).length,41);assert.equal(qr("x".repeat(107)),null);assert.equal(hash("https://academy.example/#/verify/KAD-7F3A-9C2D-HJKM"),"ba1ef55857c512ad");
});
test("the PDF has one page of the paper size and correct positions of its parts",()=>{
  const pdf=Buffer.from(pdfBytes(new Uint8Array([255,216,255,217]),10,7,{w:297,h:210},"شهادة")),text=pdf.toString("latin1");assert(text.startsWith("%PDF-1.4"));assert(text.includes("/MediaBox[0 0 841.89 595.28]"));assert(text.trimEnd().endsWith("%%EOF"));const start=Number(/startxref\n(\d+)/.exec(text)[1]);assert.equal(text.slice(start,start+4),"xref");
  [...text.matchAll(/^(\d{10}) 00000 n /gm)].forEach((m,i)=>assert(text.slice(Number(m[1])).startsWith(`${i+1} 0 obj`),`object ${i+1}`));assert(text.includes("/Title<FEFF0634"));
});
test("the voice reads whole sentences and prefers a natural voice of the language",async()=>{
  const voice=(name,lang,localService=true)=>({name,lang,localService,voiceURI:name,default:false});globalThis.speechSynthesis={getVoices:()=>[voice("Google US English","en-US",false),voice("Hoda","ar-EG"),voice("Microsoft Salma Online (Natural) - Arabic (Egypt)","ar-EG",false),voice("Naayf","ar-SA")],cancel(){},addEventListener(){}};
  const {sentences,voiceFor,voicesFor,seconds}=await import("../src/ui/speech.mjs");assert.deepEqual(sentences("أعد المعنى. ثم اسأل سؤالًا واحدًا فقط؟ أكد كتابةً."),["أعد المعنى. ","ثم اسأل سؤالًا واحدًا فقط؟ أكد كتابةً."]);for(const l of content.lessons.map(x=>x.lesson))for(const t of [l.why,l.case,l.weak,l.strong])for(const language of ["ar","en"])assert.equal(sentences(t[language]).join(""),t[language],"nothing gets lost");
  assert.match(voiceFor("ar").name,/Salma/);assert.equal(voiceFor("ar",{local:true}).name,"Hoda","company lessons stay on the device");assert.equal(voicesFor("en").length,1);assert(seconds("one two three four five six seven")>seconds("one two"));
});

test("points: finished lessons of an old record count, and nothing counts twice",async()=>{
  const store=await import("../src/core/store.mjs"),learning=await import("../src/core/learning.mjs"),ids=required("onboarding").slice(0,3);
  setState({unitProgress:{},tests:{},activity:{}});assert.equal(store.totalPoints(),0);
  setState({unitProgress:progress(ids),tests:{"final:soft":passed(90)},activity:{}});assert.equal(store.totalPoints(),3*store.LESSON_POINTS+store.POINTS.final,"release 3 kept no points");
  setState({unitProgress:progress(ids),tests:{},activity:{"2026-12-01":{minutes:10,points:500}}});assert.equal(store.totalPoints(),500,"the larger number, not the sum");
  setState({unitProgress:{},tests:{},activity:{}});const long=x=>x.repeat(90);learning.confirmRead("soft-email");learning.confirmRead("soft-email",false);learning.confirmRead("soft-email");learning.saveApplication("soft-email",long("y"));learning.saveApplication("soft-email","");learning.saveApplication("soft-email",long("z"));
  assert.equal(store.totalPoints(),store.POINTS.read+store.POINTS.application,"a confirmation or a text earns its points once");
});
test("shares: names, shared lessons once, no 100 before the end, no percentage of nothing",async()=>{
  const {courseCounts,share,specCounts,trackCounts}=await import("../src/ui/measure.mjs");assert.deepEqual([share(0,0),share(0,5),share(199,200),share(200,200),share(1,3)],[null,0,99,100,33]);
  const must=required("onboarding");setState({unitProgress:progress(must),tests:{}});const [lessons,test_]=[courseCounts(catalog.academies.find(a=>a.id==="onboarding"))[0],courseCounts(catalog.academies.find(a=>a.id==="onboarding")).find(x=>x.total===1)];assert.deepEqual([lessons.done,lessons.total,lessons.percent],[must.length,must.length,100]);assert.deepEqual([test_.done,test_.percent],[0,0]);
  const track=catalog.tracks[0];setState({unitProgress:progress(track.lessons.slice(0,2))});assert.deepEqual(trackCounts(track).map(x=>[x.done,x.total]),[[2,track.lessons.length]]);
  const spec=specCounts(catalog.specializations[0].courses.map(id=>catalog.academies.find(a=>a.id===id)));assert.equal(spec[0].done,0);assert.equal(spec.at(-1).percent<100,true);
});
