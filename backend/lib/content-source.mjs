// Reads the plain-text content sources. One line holds one bilingual field: "key: English || العربية".
// A mistake stops the build with a file name and a line number.
import {REPLY} from "../../src/core/mentor.mjs";
import {GUIDE_SHELF,SHELF_IDS,TEMPLATE_SHELF} from "../../src/core/shelves.mjs";
import {readFileSync,readdirSync,existsSync} from "node:fs";
import {resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {readCases,readLead,readTalks} from "./content-programs.mjs";
import {AI_FIELDS,buildQuestion,lessonProblems,splitLesson} from "../../src/core/lesson-schema.mjs";

export const contentRoot=resolve(fileURLToPath(new URL("../../content",import.meta.url)));
const LISTS={goal:"goals",learn:"learn",idea:"ideas",step:"steps",mistake:"mistakes",tip:"tips",take:"take",outcome:"outcomes",input:"inputs",check:"checks",improve:"improve",field:"fields",tag:"tags",task:"tasks"};

export function parsePair(text,where,parts=2){
  const list=text.split("||").map(part=>part.trim());
  if(list.length!==parts||list.some(part=>!part))throw new Error(`${where}: expected ${parts} parts separated by "||", found ${list.filter(Boolean).length}`);
  const pairs=[];for(let i=0;i<parts;i+=2)pairs.push({en:list[i],ar:list[i+1]});
  return parts===2?pairs[0]:pairs;
}
// Splits a file into items ("=== id"), keeping line numbers.
export function readItems(file){
  const items=[];let current=null;
  readFileSync(file,"utf8").split(/\r?\n/).forEach((raw,index)=>{
    const line=raw.trimEnd(),where=`${file.slice(contentRoot.length+1)}:${index+1}`;
    if(!line.trim()||line.startsWith("//"))return;
    const start=/^=== ([a-z0-9-]+)(?:\s+(.*))?$/.exec(line);
    if(start){current={id:start[1],extra:start[2]||"",lines:[],where};items.push(current);return;}
    if(!current)throw new Error(`${where}: text before the first "=== id" line`);
    current.lines.push({text:line,where});
  });
  const seen=new Set();for(const item of items){if(seen.has(item.id))throw new Error(`${item.where}: "${item.id}" appears twice`);seen.add(item.id);}
  return items;
}
const listValue=text=>text.split(/[,\s]+/).map(x=>x.trim()).filter(Boolean);

// Reads "key: value" lines plus the marked lines that belong to a question or an activity.
export function parseLesson(item,academy){
  const lesson={id:item.id,academy,questions:[],skills:[],pre:[],refs:[],depts:[],review:"general"};
  let question=null,activity=null;
  const close=()=>{question=null;activity=null;};
  for(const {text,where} of item.lines){
    const mark=/^(\+|-|>|=|\*|\.|\?|#|!|\[[a-z]\]|[a-z]>) (.*)$/.exec(text.trimStart());
    if(mark&&(question||activity)){
      const [,symbol,value]=mark;
      if(question){
        if(symbol==="?"){question.why=parsePair(value,where);continue;}
        if(symbol==="+"&&question.correct){question.correct.push(parsePair(value,where));continue;}
        if(symbol==="-"&&question.wrong){question.wrong.push(parsePair(value,where));continue;}
        if(symbol===">"&&question.items){question.items.push(parsePair(value,where));continue;}
        if(symbol==="="&&question.pairs){const [left,right]=parsePair(value,where,4);question.pairs.push({left,right});continue;}
      }else{
        if(/^\[[a-z]\]$/.test(symbol)&&activity.type==="sort"){activity.buckets.push({id:symbol[1],text:parsePair(value,where)});continue;}
        if(/^[a-z]>$/.test(symbol)&&activity.type==="sort"){activity.items.push({text:parsePair(value,where),bucket:symbol[0]});continue;}
        if(symbol===">"&&activity.type==="order"){activity.items.push({text:parsePair(value,where)});continue;}
        if(symbol==="="&&["match","cards"].includes(activity.type)){const [left,right]=parsePair(value,where,4);activity.items.push({left,right});continue;}
        if(symbol==="*"&&activity.type==="spot"){const [part,reason]=parsePair(value,where,4);activity.items.push({text:part,bad:true,reason});continue;}
        if(symbol==="."&&activity.type==="spot"){activity.items.push({text:parsePair(value,where)});continue;}
        if(symbol==="#"&&activity.type==="rewrite"){activity.items.push({text:parsePair(value,where)});continue;}
        if(symbol==="*"&&activity.type==="rewrite"){activity.text=parsePair(value,where);continue;}
        if(symbol==="!"&&activity.type==="rewrite"){activity.model=parsePair(value,where);continue;}
      }
      throw new Error(`${where}: "${symbol}" does not fit here`);
    }
    const field=/^([a-z][a-z.]*)(?: ([a-z]+))?: (.*)$/.exec(text);
    if(!field)throw new Error(`${where}: cannot read this line`);
    const [,key,kind,value]=field;close();
    if(key==="do"){activity=lesson.activity={type:kind,intro:parsePair(value,where),items:[],...(kind==="sort"?{buckets:[]}:{})};continue;}
    if(["q","m","o","p"].includes(key)){
      question={type:{q:"single",m:"multi",o:"order",p:"match"}[key],prompt:parsePair(value,where),...(key==="o"?{items:[]}:key==="p"?{pairs:[]}:{correct:[],wrong:[]})};
      lesson.questions.push(question);continue;
    }
    if(["skills","pre","refs","depts"].includes(key)){lesson[key]=listValue(value);continue;}
    if(["level","review","tool","icon"].includes(key)){lesson[key]=value.trim();continue;}
    if(key==="keys"){lesson.keywords=value.trim();continue;}
    if(key==="video"){const [youtubeId,...source]=value.trim().split(" ");lesson.video={youtubeId,source:source.join(" ")};continue;}
    if(key.startsWith("ai.")){const name=key.slice(3);if(!AI_FIELDS.includes(name))throw new Error(`${where}: unknown field ${key}`);(lesson.ai??={})[name]=parsePair(value,where);continue;}
    if(LISTS[key]){(lesson[LISTS[key]]??=[]).push(parsePair(value,where));continue;}
    if(["title","summary","why","case","weak","strong","diff","apply","reflect"].includes(key)){lesson[key]=parsePair(value,where);continue;}
    throw new Error(`${where}: unknown field "${key}"`);
  }
  return lesson;
}
// Academies and tracks: header fields, then modules ("-- id") with their lessons.
function parseOutline(item){
  const outline={id:item.id,modules:[]};let module=null;
  for(const {text,where} of item.lines){
    const start=/^-- ([a-z0-9-]+): (.*)$/.exec(text);
    if(start){module={id:start[1],title:parsePair(start[2],where),lessons:[]};outline.modules.push(module);continue;}
    const field=/^([a-z]+): (.*)$/.exec(text);if(!field)throw new Error(`${where}: cannot read this line`);
    const [,key,value]=field;
    if(key==="lessons"){if(module)module.lessons.push(...listValue(value));else outline.lessons=listValue(value);continue;}
    if(["code","icon","department","hue"].includes(key)){outline[key]=value.trim();continue;}
    if(LISTS[key]){(outline[LISTS[key]]??=[]).push(parsePair(value,where));continue;}
    if(["title","summary","audience"].includes(key)){outline[key]=parsePair(value,where);continue;}
    throw new Error(`${where}: unknown field "${key}"`);
  }
  return outline;
}
export function readOutlines(name){const file=resolve(contentRoot,name);return existsSync(file)?readItems(file).map(parseOutline):[];}

// Loads and checks everything. Throws one error that lists every problem.
export function loadLessons({skills,refs}){
  const academies=readOutlines("academies.txt"),tracks=readOutlines("tracks.txt"),problems=[],lessons=new Map();
  const folder=resolve(contentRoot,"lessons"),files=readdirSync(folder).filter(name=>name.endsWith(".txt")).sort();
  for(const name of files){
    const academy=name.replace(/\.txt$/,"");if(!academies.some(a=>a.id===academy))problems.push(`lessons/${name}: no academy with this name`);
    for(const item of readItems(resolve(folder,name))){
      try{const lesson=parseLesson(item,academy);if(lessons.has(lesson.id))problems.push(`${item.where}: lesson ${lesson.id} already exists`);lessons.set(lesson.id,lesson);}
      catch(error){problems.push(error.message);}
    }
  }
  const known={lessons:new Set(lessons.keys()),skills:new Set(skills),refs:new Set(refs)};
  for(const lesson of lessons.values())for(const problem of lessonProblems(lesson,{known}))problems.push(`${lesson.id}: ${problem}`);
  const placed=new Map();
  for(const academy of academies)for(const module of academy.modules)for(const id of module.lessons){
    const lesson=lessons.get(id);
    if(!lesson){if(!process.env.KAD_DRAFT_CONTENT)problems.push(`academies.txt: ${academy.id}/${module.id} lists unknown lesson ${id}`);}
    else if(lesson.academy!==academy.id)problems.push(`academies.txt: ${id} lives in ${lesson.academy}, not in ${academy.id}`);
    if(placed.has(id))problems.push(`academies.txt: ${id} is listed twice`);placed.set(id,module.id);if(lesson)lesson.module=module.id;
  }
  for(const id of lessons.keys())if(!placed.has(id))problems.push(`academies.txt: ${id} is not in any module`);
  for(const track of tracks)for(const id of track.lessons||[])if(!lessons.has(id))problems.push(`tracks.txt: ${track.id} lists unknown lesson ${id}`);
  if(process.env.KAD_DRAFT_CONTENT)for(const academy of academies){for(const module of academy.modules)module.lessons=module.lessons.filter(id=>lessons.has(id));academy.modules=academy.modules.filter(m=>m.lessons.length);}
  const order=academies.flatMap(a=>a.modules.flatMap(m=>m.lessons));
  const sorted=order.map(id=>lessons.get(id)).filter(Boolean);
  if(problems.length)throw new Error(`Content has ${problems.length} problem(s):\n- ${problems.slice(0,60).join("\n- ")}`);
  return {academies,tracks,lessons:sorted.map(lesson=>({...splitLesson(lesson),authored:lesson}))};
}

// ---- Other records: skills, sources, departments, templates, prompts and so on ----
// spec.pairs: one bilingual value. spec.lists: {line: property}. spec.plain: text. spec.ids: list of words.
export function parseRecord(item,spec){
  const record={id:item.id};
  for(const [,name] of Object.entries(spec.lists||{}))record[name]=[];
  for(const name of spec.ids||[])record[name]=[];
  let question=null;
  for(const {text,where} of item.lines){
    const mark=/^([+\-?]) (.*)$/.exec(text);
    if(mark&&question){
      const value=parsePair(mark[2],where);
      if(mark[1]==="?")question.why=value;else question[mark[1]==="+"?"correct":"wrong"].push(value);continue;
    }
    const field=/^([a-z][a-z.]*): (.*)$/.exec(text);if(!field)throw new Error(`${where}: cannot read this line`);
    const [,key,value]=field;question=null;
    if(key==="q"&&spec.questions){question={type:"single",prompt:parsePair(value,where),correct:[],wrong:[]};(record.questions??=[]).push(question);continue;}
    if(spec.special?.[key]){spec.special[key](record,value,where);continue;}
    if(spec.pairs?.includes(key)){record[key]=parsePair(value,where);continue;}
    if(spec.lists?.[key]){record[spec.lists[key]].push(parsePair(value,where));continue;}
    if(spec.plain?.includes(key)){record[key]=value.trim();continue;}
    if(spec.ids?.includes(key)){record[key]=listValue(value);continue;}
    throw new Error(`${where}: unknown field "${key}"`);
  }
  for(const key of [...(spec.required||[])])if(record[key]===undefined||record[key]?.length===0)throw new Error(`${item.where}: ${item.id} needs "${key}"`);
  return record;
}
export function readRecords(name,spec){
  const file=resolve(contentRoot,name);if(!existsSync(file))return [];
  return readItems(file).map(item=>parseRecord(item,spec));
}
const text=value=>value.replace(/\\n/g,"\n").trim();
// The strongest class of data that a prompt is written for, with the warning that is shown next to it.
export const DATA_CLASSES={
  public:{en:"Use general text only. Do not add names, project data or prices.",ar:"استخدم نصًا عامًا فقط، دون أسماء أو بيانات مشروعات أو أسعار."},
  internal:{en:"Use an approved tool. Remove client names, people and prices first.",ar:"استخدم أداة معتمدة، واحذف أولًا أسماء العملاء والأشخاص والأسعار."},
  confidential:{en:"Only in a tool that your company has approved for confidential data. If you are not sure, ask first.",ar:"فقط في أداة اعتمدتها شركتك للبيانات السرية. إذا لم تكن متأكدًا فاسأل أولًا."}
};
const PROMPT_SPEC={
  pairs:["title","purpose","when","output","privacy","mistake","improve"],lists:{check:"checks"},plain:["group","level","tool","data","input","format"],ids:["depts"],
  required:["title","purpose","when","output","mistake","improve","checks","group","level","data","template"],
  special:{
    "prompt.en"(record,value){(record.template??={}).en=text(value);},
    "prompt.ar"(record,value){(record.template??={}).ar=text(value);},
    slot(record,value,where){const [id,...rest]=value.split("|| ");const [label,sample]=parsePair(rest.join("|| "),where,4);(record.slots??=[]).push({id:id.trim(),label,sample});}
  }
};
function readPrompts(problems){
  const folder=resolve(contentRoot,"prompts");if(!existsSync(folder))return [];
  const prompts=[];
  for(const name of readdirSync(folder).filter(n=>n.endsWith(".txt")).sort())for(const item of readItems(resolve(folder,name))){
    try{
      const prompt=parseRecord(item,PROMPT_SPEC);if(!DATA_CLASSES[prompt.data])throw new Error(`${item.where}: ${item.id} needs data: public, internal or confidential`);
      prompt.tool??="chat";if(!["chat","files","sheet","image"].includes(prompt.tool))throw new Error(`${item.where}: ${item.id} needs tool: chat, files, sheet or image`);
      prompt.privacy??=DATA_CLASSES[prompt.data];prompts.push(prompt);const slots=(prompt.slots||[]).map(s=>s.id);
      if(!prompt.template?.en||!prompt.template?.ar)throw new Error(`${item.where}: ${item.id} needs the prompt in both languages`);
      for(const l of ["en","ar"]){
        const used=[...prompt.template[l].matchAll(/\{([a-z_]+)\}/g)].map(m=>m[1]);
        for(const id of slots)if(!used.includes(id))throw new Error(`${item.where}: ${item.id} never uses {${id}} in ${l}`);
        for(const id of used)if(!slots.includes(id))throw new Error(`${item.where}: ${item.id} uses unknown {${id}} in ${l}`);
      }
    }catch(error){problems.push(error.message);}
  }
  return prompts;
}
// Branching simulations. "@ id: situation" opens a step; "> choice || .. || feedback || .. -> next +2" is a decision;
// "@ id!: result" is an ending.
function parseSimulation(item){
  const sim={id:item.id,steps:{},info:[],constraints:[],skills:[]};let step=null;
  for(const {text:line,where} of item.lines){
    const open=/^@ ([a-z0-9-]+)(!)?: (.*)$/.exec(line);
    if(open){step=sim.steps[open[1]]={text:parsePair(open[3],where),...(open[2]?{end:true}:{choices:[]})};sim.first??=open[1];continue;}
    const choice=/^> (.*) -> ([a-z0-9-]+) \+(\d)$/.exec(line);
    if(choice){if(!step?.choices)throw new Error(`${where}: a choice needs a step`);const [label,feedback]=parsePair(choice[1],where,4);step.choices.push({text:label,feedback,next:choice[2],points:Number(choice[3])});continue;}
    const field=/^([a-z]+): (.*)$/.exec(line);if(!field)throw new Error(`${where}: cannot read this line`);
    const [,key,value]=field;step=null;
    if(key==="info")sim.info.push(parsePair(value,where));else if(key==="limit")sim.constraints.push(parsePair(value,where));
    else if(["title","summary","background","objective","best","reflect"].includes(key))sim[key]=parsePair(value,where);
    else if(["group","level","next"].includes(key))sim[key]=value.trim();else if(key==="skills")sim.skills=listValue(value);
    else throw new Error(`${where}: unknown field "${key}"`);
  }
  for(const key of ["title","summary","background","objective","best","reflect","next","group"])if(!sim[key])throw new Error(`${item.where}: ${item.id} needs "${key}"`);
  // Every path must reach an ending, and the best score is the score of the strongest path.
  const best=(id,seen=[])=>{
    const current=sim.steps[id];if(!current)throw new Error(`${item.where}: ${item.id} points to missing step "${id}"`);
    if(seen.includes(id))throw new Error(`${item.where}: ${item.id} loops at "${id}"`);
    if(current.end)return 0;if(current.choices.length<2)throw new Error(`${item.where}: ${item.id} step "${id}" needs at least two choices`);
    return Math.max(...current.choices.map(c=>c.points+best(c.next,[...seen,id])));
  };
  sim.max=best(sim.first);
  const reached=new Set();const walk=id=>{if(reached.has(id))return;reached.add(id);sim.steps[id].choices?.forEach(c=>walk(c.next));};walk(sim.first);
  for(const id of Object.keys(sim.steps))if(!reached.has(id))throw new Error(`${item.where}: ${item.id} never reaches step "${id}"`);
  return sim;
}
const json=name=>JSON.parse(readFileSync(resolve(contentRoot,name),"utf8"));

let cache=null;
// Everything the application teaches, checked and split into public parts and answer keys.
export function loadContent({fresh=false}={}){
  if(cache&&!fresh)return cache;
  const problems=[],guard=(run,fallback=[])=>{try{return run();}catch(error){problems.push(error.message);return fallback;}};
  const skills=guard(()=>readRecords("skills.txt",{pairs:["title","summary"],lists:{behave:"behaviors"},plain:["group"],required:["title","summary","behaviors","group"]}));
  const sources=guard(()=>readRecords("sources.txt",{plain:["publisher","name","url","checked"],required:["publisher","name","url","checked"]}));
  const lessons=loadLessons({skills:skills.map(s=>s.id),refs:sources.map(s=>s.id)});
  const ids=new Set(lessons.lessons.map(l=>l.lesson.id)),skillIds=new Set(skills.map(s=>s.id));
  const departments=guard(()=>readRecords("departments.txt",{pairs:["title","focus","interfaces"],plain:["icon","status","family"],ids:["technical","digital","ai","skills"],lists:{habit:"habits"},
    special:Object.fromEntries(["lead","connect","solve","deliver","adapt","craft"].map(track=>[`lens.${track}`,(record,value,where)=>{(record.lens??={})[track]=parsePair(value,where);}])),required:["title","focus","status","family","technical"]}));
  const specializations=guard(()=>readRecords("specializations.txt",{pairs:["title","short","summary"],lists:{outcome:"outcomes"},plain:["hue","icon"],ids:["courses","stages"],required:["title","short","summary","outcomes","hue","icon","courses"]}));
  const clips=guard(()=>readRecords("videos.txt",{pairs:["title","source"],lists:{watch:"watch"},plain:["youtube","language","length","checked","captions"],ids:["lessons"],required:["title","watch","youtube","source","language","length","checked","lessons"]}));
  const stages=guard(()=>readRecords("stages.txt",{pairs:["title","summary"],plain:["old","rank"],ids:["levels","lessons"],required:["title","rank","levels"]}));
  const sectors=guard(()=>readRecords("sectors.txt",{pairs:["title","intro"],plain:["icon","projects","words"],lists:{driver:"drivers",risk:"risks",ask:"asks"},ids:["lessons"],questions:true,required:["title","intro","drivers","risks","asks","questions"]}));
  const templates=guard(()=>readRecords("templates.txt",{pairs:["title","purpose"],plain:["group"],lists:{field:"fields",tip:"tips"},required:["title","purpose","group","fields"]}));
  const glossary=guard(()=>readRecords("glossary.txt",{pairs:["title","meaning"],plain:["group"],ids:["lessons"],required:["title","meaning","group"]}));
  const faq=guard(()=>readRecords("faq.txt",{pairs:["title","answer"],plain:["group"],required:["title","answer"]}));
  const articles=guard(()=>readRecords("articles.txt",{pairs:["title","summary"],plain:["group"],lists:{body:"body"},ids:["lessons","refs"],required:["title","summary","body","group"]}));
  const journeys=guard(()=>readRecords("journeys.txt",{pairs:["title","summary"],plain:[],lists:{},special:{
    phase(record,value,where){(record.phases??=[]).push({id:`p${(record.phases?.length||0)+1}`,title:parsePair(value,where),tasks:[]});},
    task(record,value,where){const phase=record.phases?.at(-1);if(!phase)throw new Error(`${where}: a task needs a phase`);const [kind,rest]=[value.split(" ")[0],value.slice(value.indexOf(" ")+1)];if(!["self","mentor","manager","company"].includes(kind))throw new Error(`${where}: start with self, mentor, manager or company`);const link=/^(.*?)(?: => (\S+))?$/.exec(rest);phase.tasks.push({id:`${phase.id}-t${phase.tasks.length+1}`,kind,text:parsePair(link[1],where),...(link[2]?{lesson:link[2]}:{})});}
  },required:["title","summary","phases"]}));
  const careers=guard(()=>readRecords("careers.txt",{pairs:["title","summary"],plain:["kind"],special:{role(record,value,where){const [stage,...rest]=value.split(" ");const [title,note]=parsePair(rest.join(" "),where,4);(record.roles??=[]).push({id:`${record.id}-${stage}`,stage,title,note,experience:[]});},exp(record,value,where){if(!record.roles?.length)throw new Error(`${where}: "exp" belongs to a role`);record.roles.at(-1).experience.push(parsePair(value,where));}},ids:["skills"],required:["title","summary","roles","skills"]}));
  const prompts=readPrompts(problems);
  const simulations=existsSync(resolve(contentRoot,"simulations.txt"))?readItems(resolve(contentRoot,"simulations.txt")).map(item=>guard(()=>parseSimulation(item),null)).filter(Boolean):[];
  // Links between records must point to something real.
  const check=(owner,list,set,what)=>{for(const id of list||[])if(!set.has(id))problems.push(`${owner}: unknown ${what} ${id}`);};
  for(const d of departments){for(const key of ["technical","digital","ai"])check(`departments ${d.id}`,d[key],ids,"lesson");check(`departments ${d.id}`,d.skills,skillIds,"competency");}
  const courseIds=new Set(lessons.academies.map(a=>a.id));for(const x of specializations){check(`specializations ${x.id}`,x.courses,courseIds,"course");check(`specializations ${x.id}`,x.stages,new Set(stages.map(s=>s.id)),"stage");check(`specializations ${x.id}`,[x.hue],courseIds,"hue");if(x.courses.length<2||x.courses.length>5)problems.push(`specializations ${x.id}: use two to five courses`);}
  const LENGTH=/^(\d+:)?\d{1,2}:\d{2}$/,seenVideos=new Set();for(const x of clips){check(`videos ${x.id}`,x.lessons,ids,"lesson");x.course=lessons.lessons.find(l=>l.lesson.id===x.lessons[0])?.lesson.academy;if(!/^[A-Za-z0-9_-]{11}$/.test(x.youtube))problems.push(`videos ${x.id}: the YouTube address is not valid`);if(!["ar","en"].includes(x.language))problems.push(`videos ${x.id}: language is ar or en`);if(x.captions&&!["yes","auto","no"].includes(x.captions))problems.push(`videos ${x.id}: captions is yes, auto or no, and only after somebody looked`);if(!LENGTH.test(x.length))problems.push(`videos ${x.id}: write the length as 11:45`);if(!/^\d{4}-\d{2}-\d{2}$/.test(x.checked))problems.push(`videos ${x.id}: write the day of the check as 2026-12-27`);if(seenVideos.has(x.youtube))problems.push(`videos ${x.id}: the same video is listed twice`);seenVideos.add(x.youtube);}
  for(const x of stages)check(`stages ${x.id}`,x.lessons,ids,"lesson");for(const x of sectors)check(`sectors ${x.id}`,x.lessons,ids,"lesson");
  for(const x of glossary)check(`glossary ${x.id}`,x.lessons,ids,"lesson");for(const x of articles)check(`articles ${x.id}`,x.lessons,ids,"lesson");
  for(const j of journeys)for(const p of j.phases)check(`journeys ${j.id}`,p.tasks.map(t=>t.lesson).filter(Boolean),ids,"lesson");
  for(const s of simulations){check(`simulations ${s.id}`,[s.next],ids,"lesson");check(`simulations ${s.id}`,s.skills,skillIds,"competency");}
  for(const c of careers)check(`careers ${c.id}`,c.skills,skillIds,"competency");
  const samples=guard(()=>readRecords("samples.txt",{pairs:["title","use"],plain:["section","lesson"],lists:{line:"lines"},ids:["stages","depts"],required:["title","use","section","lesson","lines","stages"]}));
  for(const x of samples)if(!SHELF_IDS.includes(x.section))problems.push(`samples ${x.id}: unknown section ${x.section}`);
  for(const [list,map,name] of [[templates,TEMPLATE_SHELF,"templates"],[articles,GUIDE_SHELF,"articles"]])for(const x of list)if(!SHELF_IDS.includes(map[x.id]))problems.push(`${name} ${x.id}: give it a place in src/core/shelves.mjs`);
  const tools={readItems,parsePair},studies=guard(()=>readCases(contentRoot,tools)),lead=guard(()=>readLead(contentRoot,tools),{units:[],levels:[],keys:{}}),stageIds=new Set(stages.map(s=>s.id)),departmentIds=new Set(departments.map(d=>d.id)),templateIds=new Set(templates.map(t=>t.id));
  for(const x of samples){check(`samples ${x.id}`,[x.lesson],ids,"lesson");check(`samples ${x.id}`,x.stages.filter(s=>s!=="support"),stageIds,"stage");check(`samples ${x.id}`,x.depts,departmentIds,"department");}
  const talks=guard(()=>readTalks(contentRoot,tools,REPLY));for(const x of talks)check(`mentor ${x.id}`,[x.lesson],ids,"lesson");
  for(const x of studies){check(`cases ${x.id}`,[x.next],ids,"lesson");check(`cases ${x.id}`,x.skills,skillIds,"competency");check(`cases ${x.id}`,x.discipline,departmentIds,"department");check(`cases ${x.id}`,x.stage.filter(s=>s!=="pm"),stageIds,"stage");check(`cases ${x.id}`,[x.template],templateIds,"template");}
  for(const x of lead.levels){check(`lead ${x.id}`,x.lessons,ids,"lesson");check(`lead ${x.id}`,x.stages,stageIds,"stage");check(`lead ${x.id}`,x.departments,departmentIds,"department");}
  const library=json("library/videos.json");for(const v of library.lessons){if(seenVideos.has(v.youtubeId))problems.push(`videos.txt: ${v.youtubeId} is already in library/videos.json`);if(!LENGTH.test(v.length))problems.push(`library/videos.json ${v.id}: write the length as 11:45`);}
  const cases=json("library/cases.json"),company=json("company.json");
  for(const x of company.services)check(`company ${x.title.en}`,x.departments,new Set(departments.map(d=>d.id)),"department");for(const x of company.projects)check(`company ${x.title}`,[x.sector],new Set(sectors.map(s=>s.id)),"sector");
  if(problems.length)throw new Error(`Content has ${problems.length} problem(s):\n- ${problems.slice(0,60).join("\n- ")}`);
  const sectorBuilt=sectors.map(({questions,projects,...rest})=>{const built=questions.map((q,i)=>buildQuestion(`sector-${rest.id}-q${i+1}`,q));return {sector:{...rest,projects:(projects||"").split("|").map(x=>x.trim()).filter(Boolean),check:built.map(b=>b.question)},keys:Object.fromEntries(built.map(b=>[b.question.id,b.key]))};});
  // The file keeps the right answer first. Rebuilding gives neutral positions and option IDs, as in the lessons.
  const libraryQuestions=Object.fromEntries(Object.entries(json("library/video-questions.json")).map(([id,list])=>[id,list.map(q=>{
    const right=q.options.find(o=>o.id===q.correctId),built=buildQuestion(q.id,{type:"single",prompt:q.prompt,correct:[right.text],wrong:q.options.filter(o=>o!==right).map(o=>o.text),why:q.explanation});
    return {question:built.question,key:built.key};
  })]));
  cache={...lessons,specializations,clips,skills,sources,departments,stages,sectors:sectorBuilt.map(s=>s.sector),sectorKeys:Object.assign({},...sectorBuilt.map(s=>s.keys)),templates,glossary,faq,articles,journeys,careers,prompts,simulations,library,libraryQuestions,cases,studies,lead,samples,talks,company};
  return cache;
}
