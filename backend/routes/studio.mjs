// Content studio: lessons and academies move from draft to review, approval and publication. A published
// version stays online while the next one is prepared, and learning history is never touched.
import {id,now} from "../db.mjs";
import {academyProblems,joinLesson,lessonProblems,problemText} from "../../src/core/lesson-schema.mjs";
import {clean,httpsLink,integer,isObject,notFound,oneOf,parse,reject,text} from "../lib/http.mjs";
const STEPS={draft:{review:"content.write"},review:{approved:"content.review",draft:"content.review"},approved:{published:"content.publish",draft:"content.review"},published:{archived:"content.publish"},archived:{draft:"content.publish"}};

export default function studio({one,all,run,transaction,audit,library,settings,delivery,notify,usersWith,nameOf,approvals}){
  const base=library.base,known=()=>({lessons:new Set(library.catalog.lessons.map(l=>l.id)),skills:new Set(base.skills.map(s=>s.id)),refs:new Set(base.sources.map(s=>s.id))}),builtInLesson=new Map(base.lessons.map(l=>[l.lesson.id,l])),builtInAcademy=new Map(base.academies.map(a=>[a.id,a]));
  // Only known fields are stored, with limits, so that a file from elsewhere cannot bring anything unexpected.
  const two=(v,max=4000)=>({en:clean(v?.en,max),ar:clean(v?.ar,max)}),many=(v,n,max)=>(Array.isArray(v)?v:[]).slice(0,n).map(x=>two(x,max)).filter(x=>x.en||x.ar),ids=(v,n)=>[...new Set((Array.isArray(v)?v:[]).map(x=>clean(x,80)).filter(Boolean))].slice(0,n);
  // Optional facts about a lesson: a fixed time, an own pass mark, links, approved company files, and for whom it is meant.
  function extras(d){
    const number=(v,min,max)=>v===undefined||v===null||String(v).trim()===""?null:integer(v,min,max),out={minutes:number(d.minutes,5,180),pass:number(d.pass,50,100)},links=(Array.isArray(d.links)?d.links:[]).slice(0,8).map(l=>({title:two(l?.title,200),url:httpsLink(l?.url)})).filter(l=>l.url||l.title.en||l.title.ar);
    const departments=settings.departmentIds(),lists={links,files:ids(d.files,8).filter(f=>one("SELECT 1 ok FROM documents WHERE id=? AND status<>'archived'",f)),depts:ids(d.depts,40).filter(x=>departments.has(x)),stages:ids(d.stages,8).filter(x=>settings.stageIds.has(x))};
    return Object.fromEntries([...Object.entries(out).filter(([,v])=>v!==null),...Object.entries(lists).filter(([,v])=>v.length)]);
  }
  function shapeLesson(d){
    const activity=isObject(d.activity)?{type:clean(d.activity.type,20),intro:two(d.activity.intro),items:(Array.isArray(d.activity.items)?d.activity.items:[]).slice(0,20).map(i=>({...(i?.text?{text:two(i.text)}:{}),...(i?.left?{left:two(i.left)}:{}),...(i?.right?{right:two(i.right)}:{}),...(i?.bucket?{bucket:clean(i.bucket,4)}:{}),...(i?.bad===true?{bad:true}:{}),...(i?.reason?{reason:two(i.reason)}:{})})),...(Array.isArray(d.activity.buckets)?{buckets:d.activity.buckets.slice(0,5).map(b=>({id:clean(b?.id,4),text:two(b?.text)}))}:{}),...(d.activity.text?{text:two(d.activity.text)}:{}),...(d.activity.model?{model:two(d.activity.model)}:{})}:null;
    return {id:clean(d.id,60),academy:clean(d.academy,40),module:clean(d.module,40),title:two(d.title,160),summary:two(d.summary,400),level:clean(d.level,2),skills:ids(d.skills,5),pre:ids(d.pre,6),refs:ids(d.refs,8),keywords:clean(d.keywords,400),review:["general","specialist"].includes(d.review)?d.review:"general",...(clean(d.tool,200)?{tool:clean(d.tool,200)}:{}),...(/^[a-z][a-z0-9-]{1,40}$/.test(d.icon||"")?{icon:d.icon}:{}),...(isObject(d.video)&&/^[A-Za-z0-9_-]{11}$/.test(d.video.youtubeId||"")?{video:{youtubeId:d.video.youtubeId,source:clean(d.video.source,120)}}:{}),...extras(d),
      goals:many(d.goals,6),why:two(d.why),case:two(d.case),learn:many(d.learn,6),ideas:many(d.ideas,8),steps:many(d.steps,10),weak:two(d.weak),strong:two(d.strong),diff:two(d.diff),mistakes:many(d.mistakes,6),tips:many(d.tips,6),activity,apply:two(d.apply),reflect:two(d.reflect),take:many(d.take,6),...(isObject(d.ai)?{ai:Object.fromEntries(["inputs","outputs","use","fail","check","privacy","approve"].map(k=>[k,two(d.ai[k])]))}:{}),
      questions:(Array.isArray(d.questions)?d.questions:[]).slice(0,15).map(q=>({type:clean(q?.type,10),prompt:two(q?.prompt),why:two(q?.why),...(q?.type==="order"?{items:many(q.items,7)}:q?.type==="match"?{pairs:(Array.isArray(q.pairs)?q.pairs:[]).slice(0,6).map(p=>({left:two(p?.left),right:two(p?.right)}))}:{correct:many(q?.correct,5),wrong:many(q?.wrong,5)})}))};
  }
  const shapeAcademy=d=>({id:clean(d.id,31),code:clean(d.code,5).toUpperCase(),icon:clean(d.icon,40)||"book-open",title:two(d.title,120),summary:two(d.summary,300),audience:two(d.audience,200),outcomes:many(d.outcomes,6,200),modules:(Array.isArray(d.modules)?d.modules:[]).slice(0,12).map(m=>({id:clean(m?.id,31),title:two(m?.title,120)}))});
  const shape=(kind,d)=>kind==="lesson"?shapeLesson(d):shapeAcademy(d);
  function problems(kind,d){
    if(kind==="academy")return academyProblems(d,{builtIn:builtInAcademy.get(d.id)?.modules.map(m=>m.id)||[]});
    const out=lessonProblems(d,{known:known()});if(!library.academy(d.academy)?.modules.some(m=>m.id===d.module))out.push("module: at least 1 required");
    if(d.video&&!d.video.source)out.push("video: name the publisher");(d.links||[]).forEach((l,i)=>{if(!l.url||!l.title.en||!l.title.ar)out.push(`links ${i+1}: English and Arabic are required`);});return out;
  }
  const localized=(list,arabic)=>list.map(p=>problemText(p,arabic?"ar":"en"));
  const find=(kind,ref)=>one("SELECT * FROM content_items WHERE kind=? AND ref=?",kind,ref),kindOf=v=>oneOf(v,["lesson","academy"]);
  const original=(kind,ref)=>{if(kind==="lesson"){const l=builtInLesson.get(ref);return l?joinLesson(l.lesson,l.keys):null;}const a=builtInAcademy.get(ref);return a?shapeAcademy(a):null;};
  const next=(session,row)=>Object.entries(STEPS[row.status]).filter(([to,p])=>session.can(p)&&!(to==="approved"&&row.author_id===session.userId)).map(([to])=>to);
  const store=(row,version,data,by)=>run("INSERT INTO content_versions(item_id,version,data,by_user,created_at) VALUES(?,?,?,?,?)",row,version,JSON.stringify(data),by,now());
  function save(kind,data,session,version){
    const d=shape(kind,data);if(!/^[a-z][a-z0-9-]{1,60}$/.test(d.id))reject(400,"INVALID_ID","Use small letters, numbers and hyphens for the short name","استخدم حروفًا إنجليزية صغيرة وأرقامًا وشرطات للرمز");
    const row=find(kind,d.id);
    return transaction(()=>{
      if(!row){const key=id("content"),at=now();run("INSERT INTO content_items(id,kind,ref,data,author_id,created_at,updated_at) VALUES(?,?,?,?,?,?,?)",key,kind,d.id,JSON.stringify(d),session.userId,at,at);store(key,1,d,session.userId);audit(session.userId,"content_created",kind,d.id);return {ref:d.id,version:1};}
      if(version!==undefined&&Number(version)!==row.version)reject(409,"CONFLICT","Somebody changed this in the meantime. Copy your changes and reload the page","عدّل شخص آخر هذا في هذه الأثناء. انسخ تعديلاتك وأعد تحميل الصفحة");
      if(row.status==="review"&&!session.can("content.review"))reject(403,"IN_REVIEW","This is being reviewed. Wait for the reviewer","هذا قيد المراجعة. انتظر المراجع");
      const v=row.version+1;run("UPDATE content_items SET data=?,version=?,status='draft',author_id=?,updated_at=? WHERE id=?",JSON.stringify(d),v,session.userId,now(),row.id);store(row.id,v,d,session.userId);audit(session.userId,"content_updated",kind,d.id,{version:v});return {ref:d.id,version:v};
    });
  }
  return [
    ["GET","/api/studio",({session})=>({body:{can:{write:session.can("content.write"),review:session.can("content.review"),publish:session.can("content.publish")},
      items:all("SELECT * FROM content_items ORDER BY updated_at DESC").map(r=>{const d=parse(r.data,{});return {kind:r.kind,ref:r.ref,title:d.title,academy:d.academy||"",status:r.status,version:r.version,live:r.published_version,author:nameOf(r.author_id),updatedAt:r.updated_at,builtIn:r.kind==="lesson"?builtInLesson.has(r.ref):builtInAcademy.has(r.ref)};}),
      reports:all("SELECT f.*,shown_name(u.name,u.name_ar,u.name_en) name FROM feedback f JOIN users u ON u.id=f.user_id WHERE f.kind='lesson' ORDER BY f.status='open' DESC,f.created_at DESC LIMIT 200").map(f=>({id:f.id,lesson:f.lesson_id,text:f.text,status:f.status,reply:f.reply,by:f.name,at:f.created_at}))}}),"content"],
    ["GET","/api/studio/export",({session})=>{audit(session.userId,"content_exported","content");return {file:`kad-elevate-content-${now().slice(0,10)}.json`,type:"application/json; charset=utf-8",raw:Buffer.from(JSON.stringify({format:"kad-elevate-content",version:1,exportedAt:now(),items:all("SELECT kind,data FROM content_items ORDER BY kind,ref").map(r=>({kind:r.kind,data:parse(r.data,{})}))},null,1))};},"content"],
    ["POST","/api/studio/import",({session,data,arabic})=>{
      if(data.format!=="kad-elevate-content"||!Array.isArray(data.items)||data.items.length>300)reject(400,"INVALID_FILE","This is not a content file of the academy","هذا ليس ملف محتوى من الأكاديمية");const done=[],errors=[];
      for(const [i,item] of data.items.entries()){try{const kind=kindOf(item?.kind);if(!isObject(item.data))reject(400,"INVALID_FILE","Empty item","عنصر فارغ");const r=save(kind,item.data,session);done.push({...r,kind,problems:localized(problems(kind,shape(kind,item.data)),arabic).length});}catch(error){if(!error.status)throw error;errors.push({item:i+1,message:arabic?error.ar:error.message});}}
      return {status:201,body:{done,errors}};
    },"content.write",{limit:8*1048576}],
    ["POST","/api/studio/validate",({data,arabic})=>{const kind=kindOf(data.kind);return {body:{problems:localized(problems(kind,shape(kind,data.data||{})),arabic)}};},"content",{limit:1048576}],
    ["GET","/api/studio/:kind/:ref",({session,params,arabic})=>{
      const kind=kindOf(params.kind),row=find(kind,params.ref),source=row?parse(row.data,null):original(kind,params.ref);if(!source)notFound();
      return {body:{kind,ref:params.ref,data:source,status:row?.status||"original",version:row?.version||0,live:row?.published_version||null,builtIn:Boolean(original(kind,params.ref)),author:row?nameOf(row.author_id):"",problems:localized(problems(kind,source),arabic),can:{edit:session.can("content.write")&&row?.status!=="review"||session.can("content.review"),next:row?next(session,row):[]},
        history:row?[...all("SELECT version,by_user,created_at FROM content_versions WHERE item_id=?",row.id).map(v=>({version:v.version,by:nameOf(v.by_user),at:v.created_at})),...all("SELECT status,note,by_user,created_at FROM content_events WHERE item_id=?",row.id).map(e=>({status:e.status,note:e.note,by:nameOf(e.by_user),at:e.created_at}))].sort((a,b)=>b.at.localeCompare(a.at)):[]}};
    },"content"],
    ["PUT","/api/studio/:kind/:ref",({session,params,data})=>{const kind=kindOf(params.kind);if(!isObject(data.data)||clean(data.data.id,61)!==params.ref)reject(400,"INVALID_ID","The short name cannot be changed","لا يمكن تغيير الرمز");return {body:save(kind,data.data,session,find(kind,params.ref)?data.version:undefined)};},["content.write","content.review"],{limit:1048576}],
    ["POST","/api/studio/:kind/:ref/status",({session,params,data,arabic})=>{
      const kind=kindOf(params.kind),row=find(kind,params.ref);if(!row)notFound();const to=oneOf(data.status,Object.keys(STEPS)),note=clean(data.note,1000);
      if(!next(session,row).includes(to))reject(403,"INVALID_STATUS",to==="approved"&&row.author_id===session.userId?"Somebody else has to approve your work":"This change is not possible for you now",to==="approved"&&row.author_id===session.userId?"يجب أن يعتمد عملك شخص آخر":"هذا التغيير غير ممكن لك الآن");
      const d=parse(row.data,{}),list=["review","approved","published"].includes(to)?problems(kind,d):[];if(list.length)reject(400,"NOT_COMPLETE",`${list.length} things are missing before this step`,`ينقص هذه الخطوة ${list.length} من العناصر`,{problems:localized(list,arabic)});
      if(to==="archived"&&kind==="academy"&&!builtInAcademy.has(row.ref)&&library.academy(row.ref)?.modules.some(m=>m.lessons.length))reject(409,"IN_USE","Move or archive the lessons of this course first","انقل دروس هذا الكورس أو أرشفها أولًا");
      transaction(()=>{
        run("UPDATE content_items SET status=?,updated_at=? WHERE id=?",to,now(),row.id);if(to==="approved")run("UPDATE content_items SET reviewer_id=? WHERE id=?",session.userId,row.id);
        if(to==="published")run("UPDATE content_items SET published=data,published_version=version WHERE id=?",row.id);if(to==="archived")run("UPDATE content_items SET published=NULL,published_version=NULL WHERE id=?",row.id);
        run("INSERT INTO content_events(item_id,status,note,by_user,created_at) VALUES(?,?,?,?,?)",row.id,to,note,session.userId,now());audit(session.userId,"content_status",kind,row.ref,{status:to,version:row.version});
      });library.refresh();if(to==="published"&&kind==="lesson")approvals.published(row.ref,{author:row.author_id,reviewer:one("SELECT reviewer_id FROM content_items WHERE id=?",row.id).reviewer_id});
      const link=`/studio/${kind}/${row.ref}`,body={bodyEn:d.title?.en||"",bodyAr:d.title?.ar||"",link};if(to==="review"||to==="approved")for(const p of usersWith(to==="review"?"content.review":"content.publish").filter(p=>p!==session.userId).slice(0,20))notify(p,"content",to==="review"?"Content waits for review":"Content is ready to publish",to==="review"?"محتوى ينتظر المراجعة":"محتوى جاهز للنشر",body);
      if(row.author_id&&row.author_id!==session.userId&&["draft","published"].includes(to))notify(row.author_id,"content",to==="draft"?"Your content came back with a note":"Your content was published",to==="draft"?"عاد محتواك مع ملاحظة":"نُشر محتواك",body);
      // Learners hear about a new lesson when it was written for their department or career stage.
      if(to==="published"&&!row.published_version&&kind==="lesson"){
        const link=`/lesson/${row.ref}`,news={bodyEn:d.title.en,bodyAr:d.title.ar,link};if(d.depts?.length||d.stages?.length)for(const p of all("SELECT id,department,stage FROM users WHERE active=1 AND id<>? AND id<>?",session.userId,row.author_id||""))if((!d.depts?.length||d.depts.includes(p.department))&&(!d.stages?.length||d.stages.includes(p.stage)))notify(p.id,"content","A new lesson for you","درس جديد لك",news);
        delivery.announce(`New lesson: ${d.title.en}`,`درس جديد: ${d.title.ar}`,link);
      }
      return {body:{ok:true}};
    },"content"],
    ["POST","/api/studio/:kind/:ref/restore",({session,params,data})=>{const kind=kindOf(params.kind),row=find(kind,params.ref),old=row&&one("SELECT data FROM content_versions WHERE item_id=? AND version=?",row.id,Number(data.version)||0);if(!old)notFound();return {body:save(kind,parse(old.data,{}),session)};},["content.write","content.review"]],
    ["POST","/api/studio/reports/:id/close",({session,params,data})=>{const f=one("SELECT * FROM feedback WHERE id=? AND status='open'",params.id);if(!f)notFound();const reply=text(data.reply,{min:5,max:1000,en:"The answer",ar:"الرد"});run("UPDATE feedback SET status='closed',reply=?,closed_by=?,closed_at=? WHERE id=?",reply,session.userId,now(),f.id);notify(f.user_id,"content","Your report was answered","وصل رد على بلاغك",{bodyEn:reply,bodyAr:reply,link:f.lesson_id?`/lesson/${f.lesson_id}`:"/"});audit(session.userId,"feedback_closed","feedback",f.id);return {body:{ok:true}};},["content.review","content.publish"]]
  ];
}
