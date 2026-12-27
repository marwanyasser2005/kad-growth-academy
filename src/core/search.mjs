// Search that works for Arabic and English, with synonyms and abbreviations. Used by the browser and the server.
const MARKS=/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g;
export function normalize(text=""){
  return String(text).toLowerCase().normalize("NFKC").replace(MARKS,"").replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه").replace(/ؤ/g,"و").replace(/ئ/g,"ي").replace(/گ/g,"ك")
    .replace(/[^\p{L}\p{N}+#]+/gu," ").trim();
}
// Light Arabic stemming: article and joined prefixes, then common endings. English: plural "s" only.
export function stem(word){
  if(/[\u0600-\u06ff]/.test(word)){
    let w=word;
    for(const prefix of ["وبال","وال","بال","كال","فال","لل","ال"])if(w.startsWith(prefix)&&w.length-prefix.length>=3){w=w.slice(prefix.length);break;}
    for(const suffix of ["اتنا","اتهم","اتي","اتك","يات","ات","ين","ون","يه","ها","هم","ه","ي"])if(w.endsWith(suffix)&&w.length-suffix.length>=3){w=w.slice(0,-suffix.length);break;}
    return w;
  }
  return word.length>4&&word.endsWith("ies")?`${word.slice(0,-3)}y`:word.length>3&&word.endsWith("s")&&!word.endsWith("ss")?word.slice(0,-1):word;
}
// Words that people use for the same thing. A phrase counts as one word.
const GROUPS=[
  ["ai","artificial intelligence","ذكاء اصطناعي","الذكاء الاصطناعي","chatgpt","copilot"],["project","projects","مشروع","مشاريع","مشروعات","المشاريع","المشروعات"],
  ["management","manage","manager","اداره","مدير"],["leadership","lead","leader","قياده","قائد","قاده"],["communication","communicate","تواصل","اتصال"],
  ["negotiation","negotiate","تفاوض","مفاوضات","مفاوضه"],["time","وقت","زمن"],["time management","اداره الوقت","تنظيم الوقت","priorities","prioritization","اولويات","focus","تركيز"],["digital transformation","digitalization","تحول رقمي","التحول الرقمي","رقمنه"],
  ["prompt engineering","prompt","prompting","هندسه الاوامر","اوامر","امر","برومبت"],["bim","نمذجه معلومات البناء","revit","ريفيت"],["rfi","استفسار","استفسارات","request for information"],
  ["boq","bill of quantities","جدول الكميات","كميات","حصر"],["submittal","submittals","اعتماد","اعتمادات"],["ncr","عدم مطابقه"],["email","mail","بريد","ايميل","رساله"],["meeting","meetings","اجتماع","اجتماعات"],
  ["feedback","ملاحظه","ملاحظات","تغذيه راجعه"],["delegation","delegate","تفويض"],["risk","risks","خطر","مخاطر","مخاطره"],["schedule","programme","برنامج زمني","جدول زمني","جدوله"],["critical path","مسار حرج","المسار الحرج"],
  ["change","تغيير","تغييرات"],["quality","جوده","qa","qc"],["security","cybersecurity","امن","الامن السيبراني","سيبراني"],["phishing","تصيد"],["password","passwords","كلمه مرور","كلمات المرور","باسورد"],
  ["data","بيانات"],["excel","اكسل","spreadsheet","جداول"],["dashboard","لوحه متابعه","power bi","باور بي اي"],["automation","automate","اتمته","power automate","n8n"],["report","reports","تقرير","تقارير"],
  ["client","customer","عميل","عملاء"],["presentation","present","عرض","عروض"],["proposal","proposals","عرض فني","عطاء","مناقصه"],["tender","طرح","مناقصات"],["cost","تكلفه","تكاليف"],["drawing","drawings","رسم","رسومات","لوحه","لوحات"],
  ["site","موقع"],["design","تصميم"],["conflict","خلاف","نزاع","صراع"],["problem","مشكله","مشكلات","مشاكل"],["decision","قرار","قرارات"],["learning","تعلم","تعليم"],["summary","summarize","تلخيص","ملخص"],["translation","translate","ترجمه"],
  ["junior","beginner","intern","trainee","مبتدئ","متدرب","حديث التخرج"],["remote","hybrid","عن بعد","هجين"],["mentor","mentoring","مرشد","ارشاد"],["onboarding","تاهيل","موظف جديد"],["innovation","ابتكار"],["sustainability","استدامه"],["ethics","اخلاقيات"],["coordination","تنسيق"],["handover","تسليم"],["organize","ترتيب","تنظيم","ارتب","انظم","رتب"],["file","files","folder","ملف","ملفات","فولدر"],["angry","غاضب","زعلان","متضايق"],["cloud","سحابه","سحابي","onedrive","sharepoint"],["statistics","احصاء","متوسط"],["stress","pressure","ضغط","ضغوط","توتر"],["trust","ثقه"],["contract","عقد","عقود"]
].map(group=>[...new Set(group.map(normalize))]);
const WORDS=new Map(),PHRASES=[];
GROUPS.forEach((group,i)=>group.forEach(term=>{const parts=term.split(" ").map(stem);if(parts.length===1)WORDS.set(parts[0],[...(WORDS.get(parts[0])||[]),i]);else PHRASES.push([parts.join(" "),i]);}));
// Turns text into words plus one marker (#12) for every synonym group it touches.
export function terms(text){
  const words=normalize(text).split(" ").filter(Boolean).map(stem),line=` ${words.join(" ")} `,marks=new Set();
  for(const word of words)for(const i of WORDS.get(word)||[])marks.add(`#${i}`);
  for(const [phrase,i] of PHRASES)if(line.includes(` ${phrase} `))marks.add(`#${i}`);
  return {words,marks};
}
// docs: {type, id, title{en,ar}, tags?, text?, weight?}. "tags" are the words of the place where something belongs,
// for example the module and the skills of a lesson. They count more than the text and less than the title.
export function prepare(docs){
  return docs.map(doc=>{
    const names=[doc.title.en,doc.title.ar].map(normalize),body=terms(doc.text||"");
    return {doc,title:terms(names.join(" ")),tags:terms(doc.tags||""),body,plain:names,names:names.map(n=>n.split(" ").filter(Boolean).map(stem)),line:` ${body.words.join(" ")} `};
  });
}
const near=(a,b)=>{ // one typing error in words of five letters or more
  if(Math.abs(a.length-b.length)>1||a.length<5)return false;let i=0,j=0,miss=0;
  while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue;}if(++miss>1)return false;if(a.length>b.length)i++;else if(a.length<b.length)j++;else{i++;j++;}}
  return miss+(a.length-i)+(b.length-j)<=1;
};
// People ask in sentences: "what is an RFI" or «إزاي أكتب محضر اجتماع». These words carry no topic.
const EMPTY=new Set("ما ماذا كيف لماذا ليه متي امتي اين فين هل هو هي ده دي ايه يعني ازاي عايز عاوز عايزه اعرف اريد ممكن لو ان في من علي عن الي مع او هذا هذه التي الذي اللي بين معني يعني تعريف اشرح what whats meaning mean means define explain how why when where which who is are was the a an to of for in on and or do does did i we you my our can should could with about me it this that please".split(" "));
export function essence(query){const words=normalize(query).split(" ").filter(Boolean),rest=words.filter(w=>!EMPTY.has(w));return (rest.length?rest:words).join(" ");}
// strict: every word must be found as it is written. Used for the names of pages.
export function search(index,query,{limit=50,types=null,strict=false}={}){
  const text=strict?normalize(query):essence(query),wanted=terms(text),line=` ${wanted.words.join(" ")} `;if(!text)return [];
  // Each need is one word of the query, or one phrase that stands for a synonym group.
  const covered=new Set(),needs=[];
  for(const [phrase,i] of PHRASES)if(wanted.marks.has(`#${i}`)&&line.includes(` ${phrase} `)){phrase.split(" ").forEach(w=>covered.add(w));if(!needs.some(n=>n.mark===`#${i}`))needs.push({mark:`#${i}`,word:""});}
  for(const word of wanted.words)if(!covered.has(word))needs.push({word,marks:(WORDS.get(word)||[]).map(i=>`#${i}`)});
  const hit=(side,need,loose)=>{
    if(need.mark)return side.marks.has(need.mark)?1:0;
    if(side.words.includes(need.word))return 1;if(need.marks.some(m=>side.marks.has(m)))return .9;
    if(need.word.length>=2&&side.words.some(w=>w.startsWith(need.word)))return .7;
    return loose&&side.words.some(w=>near(w,need.word))?.5:0;
  };
  const asked=new Set(wanted.words),run=(loose,all)=>{
    const out=[];
    for(const entry of index){
      if(types&&!types.includes(entry.doc.type))continue;let score=0,found=0;
      for(const need of needs){const t=hit(entry.title,need,loose),g=t?0:hit(entry.tags,need,loose),b=t||g?0:hit(entry.body,need,loose);if(t||g||b)found++;score+=t*10+g*7+b*3;}
      if(!found||(all&&found<needs.length)||(!all&&found<Math.ceil(needs.length/2)))continue;
      if(entry.plain.some(t=>t.includes(text)))score+=8;if(entry.plain.includes(text))score+=6;
      // A short title that is mostly about the query says more than a long one that mentions it.
      score+=6*Math.max(...entry.names.map(words=>words.length?words.filter(w=>asked.has(w)||(WORDS.get(w)||[]).some(i=>wanted.marks.has(`#${i}`))).length/words.length:0));
      if(needs.length>1&&entry.line.includes(line))score+=9;
      out.push({doc:entry.doc,score:score+(entry.doc.weight||0)});
    }
    return out.sort((a,b)=>b.score-a.score);
  };
  let results=run(false,true);if(!results.length&&!strict)results=run(true,true);if(!results.length&&!strict&&needs.length>1)results=run(true,false);
  return results.slice(0,limit).map(r=>r.doc);
}
