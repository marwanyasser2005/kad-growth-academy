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
// The order depends only on the texts, so opening and saving a lesson in the studio changes nothing.
function mixed(id,texts){const place=texts.map(t=>stableHash(`${id}:${t.en}`));return texts.map((_,i)=>i).sort((x,y)=>place[x]-place[y]||x-y);}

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
// The opposite of splitLesson: gives an editor the authored form with the right answers first.
export function joinLesson(lesson,keys){
  const {check=[],minutes:_,...rest}=lesson;
  return {...rest,questions:check.map(q=>{
    const key=keys[q.id]||{},text=id=>q.options.find(o=>o.id===id)?.text,base={type:q.type,prompt:q.prompt,why:key.why};
    if(q.type==="order")return {...base,items:key.answer.map(text)};
    if(q.type==="match")return {...base,pairs:q.left.map(l=>({left:l.text,right:q.right.find(r=>r.id===key.answer[l.id])?.text}))};
    const right=[].concat(key.answer);return {...base,correct:right.map(text),wrong:q.options.filter(o=>!right.includes(o.id)).map(o=>o.text)};
  })};
}
export function academyProblems(a,{builtIn=[]}={}){
  const out=[];
  if(!/^[a-z][a-z0-9-]{1,30}$/.test(a?.id||""))out.push("id: use small letters, numbers and hyphens");
  if(!/^[A-Z0-9]{2,5}$/.test(a?.code||""))out.push("code: use 2 to 5 capital letters");
  for(const key of ["title","summary","audience"])if(!filled(a?.[key]))out.push(`${key}: English and Arabic are required`);
  if(!(a?.outcomes?.length>=1)||!a.outcomes.every(filled))out.push("outcomes: at least 1 required");
  const modules=a?.modules||[];if(!modules.length)out.push("modules: at least 1 required");
  modules.forEach((m,i)=>{if(!/^[a-z][a-z0-9-]{1,30}$/.test(m?.id||""))out.push(`module ${i+1}: use small letters, numbers and hyphens`);if(!filled(m?.title))out.push(`module ${i+1}: English and Arabic are required`);});
  if(new Set(modules.map(m=>m.id)).size!==modules.length)out.push("modules: a short name repeats");
  for(const id of builtIn)if(!modules.some(m=>m.id===id))out.push(`modules: keep the module ${id}, because people have learned in it`);
  return out;
}
const FIELD_AR={links:"الروابط",video:"الفيديو",id:"الرمز",code:"الكود",title:"العنوان",summary:"الملخص",audience:"الفئة المستهدفة",outcomes:"النتائج",modules:"الوحدات",module:"الوحدة",level:"المستوى",skills:"المهارات",goals:"الأهداف",steps:"الخطوات",mistakes:"الأخطاء الشائعة",tips:"النصائح",take:"الخلاصة",why:"لماذا هو مهم",case:"الموقف",weak:"المثال الضعيف",strong:"المثال الأفضل",diff:"الفرق",apply:"التطبيق",reflect:"التأمل",learn:"الفكرة",activity:"النشاط",questions:"الأسئلة",question:"السؤال",pre:"الدروس السابقة",refs:"المصادر","ai.inputs":"قواعد الأداة: المدخلات","ai.outputs":"قواعد الأداة: المخرجات","ai.use":"قواعد الأداة: الاستخدام","ai.fail":"قواعد الأداة: الأخطاء","ai.check":"قواعد الأداة: المراجعة","ai.privacy":"قواعد الأداة: السرية","ai.approve":"قواعد الأداة: الاعتماد"};
const MESSAGE_AR=[["name the publisher","اكتب اسم الناشر"],["English and Arabic are required","مطلوب بالعربية والإنجليزية"],["use small letters, numbers and hyphens","استخدم حروفًا إنجليزية صغيرة وأرقامًا وشرطات"],["use 2 to 5 capital letters","استخدم من 2 إلى 5 حروف إنجليزية كبيرة"],["choose L1 to L5","اختر من L1 إلى L5"],["link at least one competency","اربط مهارة واحدة على الأقل"],[/^at least (\d+) required$/,"المطلوب $1 على الأقل"],["explain the idea in at least two paragraphs or points","اشرح الفكرة في فقرتين أو نقطتين على الأقل"],["at least three required","المطلوب ثلاثة على الأقل"],["a prompt repeats","سؤال مكرر"],["a short name repeats","رمز مكرر"],["the Arabic text has no Arabic letters","النص العربي لا يحتوي على حروف عربية"],[/^unknown lesson (.+)$/,"درس غير معروف: $1"],[/^unknown competency (.+)$/,"مهارة غير معروفة: $1"],[/^unknown source (.+)$/,"مصدر غير معروف: $1"],[/^keep the module (.+), because people have learned in it$/,"احتفظ بالوحدة $1 لأن موظفين تعلموا فيها"],
  ["an interactive activity is required","النشاط التفاعلي مطلوب"],["unknown activity type","نوع نشاط غير معروف"],["the instruction needs English and Arabic","التعليمات مطلوبة بالعربية والإنجليزية"],["use at least two named groups","استخدم مجموعتين مسميتين على الأقل"],["use at least four items, each in a known group","استخدم أربعة عناصر على الأقل وكل منها في مجموعة"],["use at least three complete pairs","استخدم ثلاثة أزواج مكتملة على الأقل"],["use at least four parts, and explain every weak one","استخدم أربعة أجزاء على الأقل واشرح كل جزء ضعيف"],["mix weak and sound parts","امزج بين أجزاء ضعيفة وأخرى سليمة"],["use at least three steps","استخدم ثلاث خطوات على الأقل"],["give a weak text and an improved one","اكتب نصًا ضعيفًا ونسخة محسّنة"],["give at least two review criteria","اكتب معيارين للمراجعة على الأقل"],
  ["unknown question type","نوع سؤال غير معروف"],["the prompt needs English and Arabic","نص السؤال مطلوب بالعربية والإنجليزية"],["the explanation needs English and Arabic","التفسير مطلوب بالعربية والإنجليزية"],["an ordering question needs 3 to 7 steps","سؤال الترتيب يحتاج من 3 إلى 7 خطوات"],["every step needs English and Arabic","كل خطوة مطلوبة بالعربية والإنجليزية"],["steps repeat","خطوات مكررة"],["a matching question needs 3 to 6 pairs","سؤال المطابقة يحتاج من 3 إلى 6 أزواج"],["every pair needs English and Arabic","كل زوج مطلوب بالعربية والإنجليزية"],["pairs repeat","أزواج مكررة"],["exactly one correct answer is required","مطلوب إجابة صحيحة واحدة"],["at least two correct answers are required","مطلوب إجابتان صحيحتان على الأقل"],["at least one wrong option is required","مطلوب خيار خاطئ واحد على الأقل"],["use 3 to 6 options","استخدم من 3 إلى 6 خيارات"],["every option needs English and Arabic","كل خيار مطلوب بالعربية والإنجليزية"],["options repeat","خيارات مكررة"]];
export function problemText(problem,language){
  if(language!=="ar")return problem;
  const [,field="",number="",message]=/^(?:([a-z.]+)(?: (\d+))?: )?(.*)$/s.exec(problem)||[],name=FIELD_AR[field];
  let text=message;for(const [from,to] of MESSAGE_AR){if(typeof from==="string"?from===message:from.test(message)){text=typeof from==="string"?to:message.replace(from,to);break;}}
  return `${name?`${name}${number?` ${number}`:""}: `:field?`${field}: `:""}${text}`;
}
