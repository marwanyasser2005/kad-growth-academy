// One search index over everything a person may open. It is built once, when it is first needed.
import {catalog,details,lessonCard,loadDetails,loadFile} from "../core/content.mjs";
import {prepare,search} from "../core/search.mjs";
import {SHELVES,shelf} from "../core/shelves.mjs";
import {T,tr} from "../core/store.mjs";
import {request,team} from "../core/team.mjs";
import {NAV,allowed} from "./nav.mjs";

let lessonIndex=null,lessonCount=0,fullIndex=null;
const both=pair=>pair?`${pair.en} ${pair.ar}`:"";
function lessonDocs(){
  return catalog.lessons.map(l=>{const a=catalog.academies.find(x=>x.id===l.academy),m=a?.modules.find(x=>x.id===l.module);
    return {type:"lesson",id:l.id,path:`/lesson/${l.id}`,weight:2,title:l.title,note:a?.title,tags:[both(a?.title),both(m?.title),l.keywords,...l.skills.map(s=>both(catalog.skills.find(x=>x.id===s)?.title))].join(" "),text:both(l.summary)};});
}
export function findLessons(text){
  if(!text.trim())return catalog.lessons;
  if(!lessonIndex||lessonCount!==catalog.lessons.length){lessonIndex=prepare(lessonDocs());lessonCount=catalog.lessons.length;}
  return search(lessonIndex,text,{limit:200}).map(d=>catalog.lessons.find(l=>l.id===d.id));
}
const TYPES={page:["Pages","الصفحات","arrow-right"],academy:["Courses","الكورسات","building-2"],spec:["Specializations","التخصصات المهنية","medal"],lesson:["Lessons","الدروس","book-open"],sim:["Simulations","المحاكاة","flask-conical"],study:["Case studies","حالات هندسية","folder-open"],lead:["KAD LEAD","KAD LEAD","compass"],prompt:["Prompts","الأوامر","brain-circuit"],talk:["Rehearsals","تدريب على محادثة","messages-square"],sample:["Samples","العينات","file-pen-line"],template:["Templates","النماذج","clipboard-list"],guide:["Guides","الأدلة","file-text"],article:["Company knowledge","معرفة الشركة","folder"],term:["Glossary","المصطلحات","type"],skill:["Skills","المهارات","target"],sector:["Sectors","القطاعات","building-2"],department:["Departments","الأقسام","users"],video:["Videos","الفيديوهات","clapperboard"],faq:["Help","المساعدة","life-buoy"]};
export const typeInfo=type=>({label:T(TYPES[type][0],TYPES[type][1]),icon:TYPES[type][2]});
export async function buildIndex(){
  if(fullIndex&&lessonCount===catalog.lessons.length)return fullIndex;
  await loadDetails();const knowledge=await loadFile("knowledge.json");lessonCount=catalog.lessons.length;
  const docs=[
    ...catalog.academies.map(a=>({type:"academy",id:a.id,path:`/academies/${a.id}`,title:a.title,note:a.summary,weight:6,tags:a.modules.map(m=>both(m.title)).join(" "),text:both(a.summary)})),
    ...details.journeys.map(j=>({type:"page",id:`journey-${j.id}`,path:"/onboarding",title:j.title,note:j.summary,text:both(j.summary)})),
    ...lessonDocs(),
    ...catalog.studies.map(s=>({type:"study",id:s.id,path:`/cases/${s.id}`,title:s.title,note:s.summary,text:both(s.summary)})),...catalog.lead.map(l=>({type:"lead",id:l.id,path:`/lead/${l.id}`,title:{en:`KAD LEAD: ${l.title.en}`,ar:`KAD LEAD: ${l.title.ar}`},note:l.focus,text:both(l.focus)})),
    ...catalog.simulations.map(s=>({type:"sim",id:s.id,path:`/practice/sim/${s.id}`,title:s.title,note:s.summary,text:both(s.summary)})),
    ...details.prompts.map(p=>({type:"prompt",id:p.id,path:`/ai/prompts/${p.id}`,title:p.title,note:p.purpose,weight:-2,text:`${both(p.purpose)} prompt أمر`})),
    ...details.templates.map(t=>({type:"template",id:t.id,path:`/resources/${t.id}`,title:t.title,note:t.purpose,text:both(t.purpose)})),
    ...details.talks.map(x=>({type:"talk",id:x.id,path:`/mentor/talk/${x.id}`,title:x.title,note:x.scene,text:both(x.scene)})),...details.samples.map(x=>({type:"sample",id:x.id,path:`/knowledge/sample/${x.id}`,title:x.title,note:x.use,text:`${both(x.use)} ${both(shelf(x.section)?.title)}`})),...SHELVES.map(s=>({type:"page",id:`shelf-${s.id}`,path:`/knowledge/shelf/${s.id}`,title:s.title,note:s.text,text:both(s.text)})),
    ...details.articles.map(a=>({type:"guide",id:a.id,path:`/knowledge/guide/${a.id}`,title:a.title,note:a.summary,text:both(a.summary)})),
    ...knowledge.glossary.map(g=>({type:"term",id:g.id,path:`/knowledge/glossary?term=${g.id}`,title:g.title,note:g.meaning,weight:2,text:both(g.meaning)})),
    ...catalog.skills.map(s=>({type:"skill",id:s.id,path:`/skills/${s.id}`,title:s.title,note:s.summary,weight:-1,text:both(s.summary)})),
    ...catalog.sectors.map(s=>({type:"sector",id:s.id,path:`/knowledge/sectors/${s.id}`,title:s.title,note:s.intro,text:`${both(s.intro)} ${s.words||""}`})),
    ...catalog.departments.map(d=>({type:"department",id:d.id,path:`/knowledge/departments/${d.id}`,title:d.title,note:d.focus,text:both(d.focus)})),
    ...details.videos.lessons.map(v=>({type:"video",id:v.id,path:`/knowledge/video/${v.id}`,title:v.title,note:{en:v.source,ar:v.source},weight:-12,text:""})),
    ...details.clips.map(v=>({type:"video",id:v.id,path:`/knowledge/video/${v.id}`,title:v.title,note:v.source,weight:-8,text:both(lessonCard(v.lessons[0])?.title)})),
    ...catalog.specializations.map(x=>({type:"spec",id:x.id,path:`/specializations/${x.id}`,title:x.title,note:x.short,weight:3,text:`${both(x.short)} شهادة certificate تخصص specialization`})),
    ...knowledge.faq.map(f=>({type:"faq",id:f.id,path:`/help?q=${f.id}`,title:f.title,note:f.answer,weight:-1,text:both(f.answer)}))
  ];
  return fullIndex=prepare(docs);
}
// Articles by colleagues live on the server, which also checks who may read them. Without a connection the
// search simply goes on with everything else.
async function companyArticles(text){
  if(!team.user||text.trim().length<2)return [];
  try{return (await request("GET",`/knowledge?q=${encodeURIComponent(text.trim().slice(0,200))}`)).items.slice(0,8).map(a=>({type:"article",id:a.id,path:`/knowledge/article/${a.id}`,title:{en:a.title,ar:a.title},note:{en:a.summary,ar:a.summary}}));}catch{return [];}
}
export async function findAll(text,{limit=60,types=null}={}){
  const [index,articles]=await Promise.all([buildIndex(),types?[]:companyArticles(text)]),pages=NAV().flatMap(([,items])=>items).filter(allowed).map(([path,,label])=>({type:"page",id:path,path,title:{en:label,ar:label},note:null,text:""}));
  const found=search(index,text,{limit,types});
  return [...search(prepare(pages),text,{limit:4,types,strict:true}),...found.slice(0,3),...articles,...found.slice(3)];
}
export const noteText=doc=>{const t=tr(doc.note);return t?t.slice(0,140):"";};
