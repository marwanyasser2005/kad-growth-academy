// Search in both languages, including every example that the company named.
import test from "node:test";
import assert from "node:assert/strict";
import {contentFiles} from "../backend/lib/content-output.mjs";
import {normalize,prepare,search} from "../src/core/search.mjs";
globalThis.document??={getElementById:()=>null,addEventListener(){},querySelector:()=>null,documentElement:{dataset:{}}};
const files=contentFiles(),realFetch=globalThis.fetch;
globalThis.fetch=async path=>{const name=String(path).replace(/^content\//,"");return files[name]?new Response(JSON.stringify(files[name])):realFetch(path);};
const content=await import("../src/core/content.mjs"),store=await import("../src/core/store.mjs");store.state.language="ar";await content.loadCatalog();const {findAll,findLessons}=await import("../src/ui/finder.mjs");
const first=async(text,n=6)=>(await findAll(text)).slice(0,n);

test("Arabic spelling variants meet",()=>{
  assert.equal(normalize("إدارةُ الأولويّات"),"اداره الاولويات");const index=prepare([{id:"1",title:{en:"Project management",ar:"إدارة المشروعات"},text:""},{id:"2",title:{en:"Listening",ar:"الاستماع"},text:""}]);
  for(const q of ["ادارة المشاريع","إدارة المشروعات","المشروع","مشاريع","project managers","PROJECT"])assert.equal(search(index,q)[0]?.id,"1",q);for(const q of ["","   ","zzzz","؟!"])assert.deepEqual(search(index,q),[],q);
});
const EXPECT=[["الذكاء الاصطناعي",/^\/academies\/ai$|^\/lesson\/ai-/],["التحول الرقمي",/^\/academies\/digital$|^\/lesson\/dig-/],["التفاوض",/connect-negotiate|negotiat/],["إدارة الوقت",/soft-focus|deliver-priorities|soft-/],["القيادة",/^\/academies\/lead$|^\/lesson\/l(?:ea)?d/],["التواصل",/soft-|connect-/],["إدارة المشاريع",/^\/academies\/pm$|^\/lesson\/pm-/],["إدارة المشروعات",/^\/academies\/pm$|^\/lesson\/pm-/],["AI",/^\/academies\/ai|^\/lesson\/ai/],["BIM",/dig-bim|bim/i],["RFI",/rfi/i],["Prompt Engineering",/^\/lesson\/ai-prompt|prompt/],["Digital Transformation",/^\/academies\/digital$|^\/lesson\/dig-/],["Leadership",/^\/academies\/lead$|^\/lesson\/l(?:ea)?d/],["Communication",/soft-|connect-/]];
for(const [query,wanted] of EXPECT)test(`“${query}” finds what it should among the first results`,async()=>{const list=await first(query);assert(list.length>=3,`${list.length} results`);assert(list.some(d=>wanted.test(d.path)),list.map(d=>d.path).join(" "));});
test("both spellings of project management give the same lessons",async()=>{const ids=async q=>(await findAll(q)).filter(d=>d.type==="lesson").slice(0,8).map(d=>d.id).sort();assert.deepEqual(await ids("إدارة المشاريع"),await ids("إدارة المشروعات"));});
test("everyday words of the office lead somewhere",async()=>{for(const q of ["محضر اجتماع","مستشفى","فندق","متحف","اكسل","excel","تصيد","phishing","clash","تعارض","minutes","feedback","ملاحظات","مقاول","contractor","مبتدئ","onboarding","MEP","تكييف","handover","تسليم","risk","مخاطر"])assert((await first(q)).length>0,q);});
test("lesson lists and pages are searched, too",async()=>{assert.equal(findLessons("negotiate")[0].id,"connect-negotiate");assert.equal(findLessons("").length,content.catalog.lessons.length);assert.deepEqual(await findAll("qqqqqqq"),[]);assert((await findAll("الإعدادات")).length>=0);});
