// The public shape of the content. The browser build and the team server both use it, so an answer key
// can never slip into a public file in one place and not in the other: keys are always written apart.
import {loadContent} from "./content-source.mjs";

// What a list needs to show a lesson. Summaries and search words travel in details.json.
export const lessonCard=lesson=>({id:lesson.id,title:lesson.title,level:lesson.level,minutes:lesson.minutes,academy:lesson.academy,module:lesson.module,skills:lesson.skills,
  ...(lesson.pre?.length?{pre:lesson.pre}:{}),...(lesson.review?{review:lesson.review}:{}),...(lesson.tool?{tool:lesson.tool}:{}),...(lesson.icon?{icon:lesson.icon}:{}),...(lesson.video?{video:1}:{}),...(lesson.pass?{pass:lesson.pass}:{}),...(lesson.stages?.length?{stages:lesson.stages}:{}),...(lesson.depts?.length?{depts:lesson.depts}:{}),checks:lesson.check.length});
// Videos give their length as 11:45. The pages show whole minutes.
const video=({youtube,length,...x})=>({...x,...(youtube?{youtubeId:youtube}:{}),minutes:Math.max(1,Math.round(length.split(":").reduce((sum,n)=>sum*60+Number(n),0)/60))});
const pick=(list,...keys)=>list.map(item=>Object.fromEntries(keys.filter(key=>item[key]!==undefined).map(key=>[key,item[key]])));

export function contentFiles(options){
  const c=loadContent(options),files={},lessons=c.lessons.map(l=>l.lesson);
  const {modules}=c.library,videos=c.library.lessons.map(video);
  // Loaded before the first page. Keep it small.
  files["catalog.json"]={
    release:"5.0",academies:c.academies,tracks:c.tracks,specializations:pick(c.specializations,"id","hue","icon","title","short","courses","stages"),lessons:lessons.map(lessonCard),skills:pick(c.skills,"id","group","title"),
    departments:pick(c.departments,"id","title","icon","family","status","skills","technical","digital","ai"),stages:c.stages,
    sectors:pick(c.sectors,"id","icon","title","lessons"),simulations:pick(c.simulations,"id","title","group","level","skills","next","max"),
    studies:pick(c.studies,"id","number","title","skills","max","minutes","flagship"),lead:c.lead.levels.map(l=>({id:l.id,icon:l.icon,title:l.title,focus:l.focus,stages:l.stages,departments:l.departments})),units:c.lead.units.map(u=>({id:u.id,title:u.title,minutes:u.lesson+u.exercise}))
  };
  // Loaded in the background, or when a page asks for it.
  files["details.json"]={
    lessons:Object.fromEntries(lessons.map(l=>[l.id,{summary:l.summary,...(l.keywords?{keywords:l.keywords}:{})}])),
    skills:Object.fromEntries(c.skills.map(({id,summary,behaviors})=>[id,{summary,behaviors}])),
    departments:Object.fromEntries(c.departments.map(({id,focus,interfaces,habits,lens})=>[id,{focus,interfaces,habits,lens:lens||null}])),
    sectors:Object.fromEntries(c.sectors.map(({id,intro,words})=>[id,{intro,words}])),simulations:Object.fromEntries(c.simulations.map(({id,summary})=>[id,{summary}])),
    specializations:Object.fromEntries(c.specializations.map(({id,summary,outcomes})=>[id,{summary,outcomes}])),careers:c.careers,journeys:c.journeys,prompts:pick(c.prompts,"id","title","purpose","group","level","data","input","format","tool","depts"),templates:pick(c.templates,"id","title","purpose","group"),
    studies:pick(c.studies,"id","summary","discipline","stage"),talks:pick(c.talks,"id","kind","title","scene","lesson"),samples:pick(c.samples,"id","section","title","use","stages","depts","lesson"),
    articles:pick(c.articles,"id","title","summary","group"),videos:{modules,lessons:pick(videos,"id","youtubeId","moduleId","title","language","minutes","difficulty","questionCount","source")},
    clips:c.clips.map(({watch,...x})=>video(x)),cases:pick(c.cases,"id","title","summary","moduleId","minutes"),sources:c.sources
  };
  // One file per module: small enough for a slow phone, and the rest of the module is ready for the next lesson.
  for(const academy of c.academies)for(const module of academy.modules){
    const own=c.lessons.filter(l=>l.lesson.academy===academy.id&&l.lesson.module===module.id),name=`${academy.id}.${module.id}.json`;
    files[`lessons/${name}`]={lessons:own.map(l=>l.lesson)};files[`keys/${name}`]=Object.assign({},...own.map(l=>l.keys));
  }
  files["company.json"]=c.company;files["simulations.json"]=c.simulations;files["prompts.json"]=c.prompts;files["templates.json"]=c.templates;files["samples.json"]=c.samples;files["mentor.json"]=c.talks;
  files["knowledge.json"]={glossary:c.glossary,faq:c.faq,articles:c.articles};
  files["sectors.json"]=c.sectors;files["keys/sectors.json"]=c.sectorKeys;
  files["library.json"]={videos,cases:c.cases,
    questions:Object.fromEntries(Object.entries(c.libraryQuestions).map(([id,list])=>[id,list.map(x=>x.question)]))};
  // Case studies and the leadership program: each case is a file of its own.
  for(const s of c.studies)files[`cases/${s.id}.json`]=s;files["lead.json"]={units:c.lead.units,levels:c.lead.levels};files["keys/lead.json"]=c.lead.keys;
  // What to look for in a video of a course. Only its own page needs it.
  files["clips.json"]=Object.fromEntries(c.clips.map(x=>[x.id,x.watch]));
  files["keys/library.json"]=Object.fromEntries(Object.values(c.libraryQuestions).flat().map(x=>[x.question.id,x.key]));
  return files;
}
