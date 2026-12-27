// Rules for one lesson. The build, the server and the content studio all use this file, so a lesson
// that is accepted in one place is accepted everywhere.
export const LEVELS=["L1","L2","L3","L4","L5"];
export const QUESTION_TYPES=["single","multi","order","match"];
export const ACTIVITY_TYPES=["sort","order","match","spot","cards","rewrite"];
export const AI_FIELDS=["inputs","outputs","use","fail","check","privacy","approve"];

// Stable text hash: gives every question its own fixed option order, so the correct answer is not
// tied to one position or one option ID.
export function stableHash(text){
  let hash=0x811c9dc5;
  for(let i=0;i<text.length;i++){hash^=text.charCodeAt(i);hash=Math.imul(hash,0x01000193);}
  hash^=hash>>>15;hash=Math.imul(hash,0x2c1b3c6d);hash^=hash>>>12;
  return hash>>>0;
}
function mixed(id,texts){return texts.map((_,i)=>i).sort((x,y)=>stableHash(`${id}:${x}:${texts[x].en}`)-stableHash(`${id}:${y}:${texts[y].en}`));}

// Turns an authored question (right answers first) into a public question and its private key.
export function buildQuestion(id,item){
  const base={id,type:item.type,prompt:item.prompt};
  if(item.type==="order"){
    const order=mixed(id,item.items);
    return {question:{...base,options:order.map((source,i)=>({id:`o${i}`,text:item.items[source]}))},key:{answer:item.items.map((_,i)=>`o${order.indexOf(i)}`),why:item.why}};
  }
  if(item.type==="match"){
    const order=mixed(id,item.pairs.map(p=>p.right));
    return {question:{...base,left:item.pairs.map((p,i)=>({id:`l${i}`,text:p.left})),right:order.map((source,i)=>({id:`r${i}`,text:item.pairs[source].right}))},
      key:{answer:Object.fromEntries(item.pairs.map((_,i)=>[`l${i}`,`r${order.indexOf(i)}`])),why:item.why}};
  }
  const texts=[...item.correct,...item.wrong],order=mixed(id,texts),position=i=>`o${order.indexOf(i)}`;
  const answer=item.correct.map((_,i)=>position(i)).sort();
  return {question:{...base,options:order.map((source,i)=>({id:`o${i}`,text:texts[source]}))},key:{answer:item.type==="multi"?answer:answer[0],why:item.why}};
}

const filled=pair=>Boolean(pair&&typeof pair.en==="string"&&pair.en.trim()&&typeof pair.ar==="string"&&pair.ar.trim());
const hasArabic=text=>/[\u0600-\u06ff]/.test(text);
const same=(a,b)=>a.trim().toLowerCase()===b.trim().toLowerCase();

export function questionProblems(item,label){
  const out=[],add=text=>out.push(`${label}: ${text}`);
  if(!QUESTION_TYPES.includes(item?.type)){add("unknown question type");return out;}
  if(!filled(item.prompt))add("the prompt needs English and Arabic");
  if(!filled(item.why))add("the explanation needs English and Arabic");
  const unique=list=>["en","ar"].every(l=>new Set(list.map(x=>x[l]?.trim().toLowerCase())).size===list.length);
  if(item.type==="order"){
    if(!Array.isArray(item.items)||item.items.length<3||item.items.length>7)add("an ordering question needs 3 to 7 steps");
    else if(!item.items.every(filled))add("every step needs English and Arabic");else if(!unique(item.items))add("steps repeat");
  }else if(item.type==="match"){
    if(!Array.isArray(item.pairs)||item.pairs.length<3||item.pairs.length>6)add("a matching question needs 3 to 6 pairs");
    else if(!item.pairs.every(p=>filled(p.left)&&filled(p.right)))add("every pair needs English and Arabic");
    else if(!unique(item.pairs.map(p=>p.left))||!unique(item.pairs.map(p=>p.right)))add("pairs repeat");
  }else{
    const correct=item.correct||[],wrong=item.wrong||[],all=[...correct,...wrong];
    if(item.type==="single"&&correct.length!==1)add("exactly one correct answer is required");
    if(item.type==="multi"&&correct.length<2)add("at least two correct answers are required");
    if(!wrong.length)add("at least one wrong option is required");
    if(all.length<3||all.length>6)add("use 3 to 6 options");
    if(!all.every(filled))add("every option needs English and Arabic");else if(!unique(all))add("options repeat");
  }
  return out;
}
export function activityProblems(activity){
  const out=[];if(!activity)return ["an interactive activity is required"];
  if(!ACTIVITY_TYPES.includes(activity.type))return ["unknown activity type"];
  if(!filled(activity.intro))out.push("activity: the instruction needs English and Arabic");
  const list=activity.items||[];
  if(activity.type==="sort"){
    const ids=new Set((activity.buckets||[]).map(b=>b.id));
    if(ids.size<2||!activity.buckets.every(b=>filled(b.text)))out.push("activity: use at least two named groups");
    if(list.length<4||!list.every(i=>filled(i.text)&&ids.has(i.bucket)))out.push("activity: use at least four items, each in a known group");
  }else if(activity.type==="match"||activity.type==="cards"){
    if(list.length<3||!list.every(i=>filled(i.left)&&filled(i.right)))out.push("activity: use at least three complete pairs");
  }else if(activity.type==="spot"){
    if(list.length<4||!list.every(i=>filled(i.text)&&(!i.bad||filled(i.reason))))out.push("activity: use at least four parts, and explain every weak one");
    if(!list.some(i=>i.bad)||!list.some(i=>!i.bad))out.push("activity: mix weak and sound parts");
  }else if(activity.type==="order"){
    if(list.length<3||!list.every(i=>filled(i.text)))out.push("activity: use at least three steps");
  }else{
    if(!filled(activity.text)||!filled(activity.model))out.push("activity: give a weak text and an improved one");
    if(list.length<2||!list.every(i=>filled(i.text)))out.push("activity: give at least two review criteria");
  }
  return out;
}
// Returns a list of problems. An empty list means that the lesson may be published.
export function lessonProblems(lesson,{known=null}={}){
  const out=[],need=(value,name)=>{if(!filled(value))out.push(`${name}: English and Arabic are required`);};
  if(!/^[a-z][a-z0-9-]{2,60}$/.test(lesson?.id||""))out.push("id: use small letters, numbers and hyphens");
  need(lesson.title,"title");need(lesson.summary,"summary");
  if(!LEVELS.includes(lesson.level))out.push("level: choose L1 to L5");
  if(!lesson.skills?.length)out.push("skills: link at least one competency");
  for(const [name,min] of [["goals",2],["steps",3],["mistakes",1],["tips",1],["take",2]]){
    const list=lesson[name]||[];if(list.length<min)out.push(`${name}: at least ${min} required`);
    list.forEach((item,i)=>need(item,`${name} ${i+1}`));
  }
  for(const name of ["why","case","weak","strong","diff","apply","reflect"])need(lesson[name],name);
  const body=[...(lesson.learn||[]),...(lesson.ideas||[])];
  if(body.length<2)out.push("learn: explain the idea in at least two paragraphs or points");
  body.forEach((item,i)=>need(item,`learn ${i+1}`));
  if(lesson.ai)for(const field of AI_FIELDS)need(lesson.ai[field],`ai.${field}`);
  out.push(...activityProblems(lesson.activity));
  const questions=lesson.questions||[];
  if(questions.length<3)out.push("questions: at least three required");
  questions.forEach((q,i)=>out.push(...questionProblems(q,`question ${i+1}`)));
  const prompts=questions.map(q=>q.prompt?.en||"");
  if(prompts.some((p,i)=>prompts.findIndex(x=>same(x,p))!==i))out.push("questions: a prompt repeats");
  for(const [key,value] of Object.entries({title:lesson.title,summary:lesson.summary,why:lesson.why}))if(value?.ar&&!hasArabic(value.ar))out.push(`${key}: the Arabic text has no Arabic letters`);
  if(known){
    for(const id of lesson.pre||[])if(!known.lessons.has(id))out.push(`pre: unknown lesson ${id}`);
    for(const id of lesson.skills||[])if(!known.skills.has(id))out.push(`skills: unknown competency ${id}`);
    for(const id of lesson.refs||[])if(!known.refs.has(id))out.push(`refs: unknown source ${id}`);
  }
  return out;
}
const words=(list,l)=>list.filter(Boolean).reduce((sum,item)=>sum+String(item[l]||"").split(/\s+/).filter(Boolean).length,0);
// Reading at about 150 words a minute, four for the activity, five for the check and four to write.
export function lessonMinutes(lesson){
  const text=[lesson.summary,lesson.why,lesson.case,...(lesson.learn||[]),...(lesson.ideas||[]),...(lesson.steps||[]),lesson.weak,lesson.strong,lesson.diff,...(lesson.mistakes||[]),...(lesson.tips||[]),...(lesson.take||[]),...Object.values(lesson.ai||{})];
  return Math.ceil(Math.max(words(text,"en"),words(text,"ar"))/150)+13;
}
// Splits an authored lesson into what a learner may see and what only a grader may see.
export function splitLesson(lesson){
  const {questions,...rest}=lesson,built=questions.map((q,i)=>buildQuestion(`${lesson.id}-q${i+1}`,q));
  return {lesson:{...rest,minutes:lesson.minutes||lessonMinutes(lesson),check:built.map(b=>b.question)},keys:Object.fromEntries(built.map(b=>[b.question.id,b.key]))};
}
