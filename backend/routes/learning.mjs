import {id,now} from "../db.mjs";
import {TESTS,answered,passFor,pickQuestions,testLessons} from "../../src/core/assess.mjs";
import {clean,isObject,notFound,oneOf,parse,reject,strings,text} from "../lib/http.mjs";
import {userView} from "./auth.mjs";

export default function learning({staff,one,all,run,transaction,audit,library,settings,rolesOf,csrfFor,nameOf,notify,usersWith,completion,assignments,approvals,isReviewer,reviewed,environment}){
  const lessonId=value=>library.has(value)?value:reject(404,"LESSON_NOT_FOUND","Unknown lesson","درس غير معروف");
  const progress=(userId,unit)=>one("SELECT unit_id,read_confirmed,application,best_score,completed_at,updated_at FROM unit_progress WHERE user_id=? AND unit_id=?",userId,unit);
  function testsOf(userId){
    const out={};
    for(const row of all("SELECT * FROM test_sessions WHERE user_id=? AND submitted_at IS NOT NULL ORDER BY submitted_at",userId)){
      const key=`${row.kind}:${row.ref}`,t=out[key]??={best:0,passedAt:null,last:null};t.best=Math.max(t.best,row.percent);if(row.passed&&!t.passedAt)t.passedAt=row.submitted_at;
      t.last={at:row.submitted_at,percent:row.percent,correct:row.correct,total:row.total,ids:parse(row.questions,[]),wrong:parse(row.wrong,[]),seconds:Math.min(1e6,Math.round((Date.parse(row.submitted_at)-Date.parse(row.started_at))/1000))};
    }
    return out;
  }
  const notices=(userId,arabic)=>all("SELECT * FROM notifications WHERE user_id=? ORDER BY read_at IS NOT NULL,created_at DESC LIMIT 80",userId).map(n=>({id:n.id,kind:n.kind,title:arabic?n.title_ar:n.title_en,body:arabic?n.body_ar:n.body_en,link:n.link,created_at:n.created_at,read_at:n.read_at}));
  // What a learner may see after a graded test. "why" is always given; answers only after a pass or the third attempt.
  const present=(grade,{passed,reveal,explain=true})=>({percent:grade.percent,passed,correct:grade.correct,total:grade.total,revealed:reveal,items:grade.items.map(i=>({id:i.id,correct:i.correct,...(explain?{why:i.why}:{}),...(reveal&&explain?{answer:i.answer}:{})}))});
  // The next workshops and the newest company articles, for the home page.
  const CURRENT="(SELECT r.decision FROM reviews r WHERE r.evidence_id=e.id AND r.second=0 AND r.created_at>=e.updated_at ORDER BY r.created_at DESC,r.rowid DESC LIMIT 1)";
  function work(session){
    const own=all(`SELECT ${CURRENT} decision FROM evidence e WHERE e.user_id=? AND e.shared_with_manager=1`,session.userId),ids=new Set(reviewed(session).map(p=>p.id)),open=ids.size?all(`SELECT e.user_id,e.updated_at FROM evidence e WHERE e.shared_with_manager=1 AND ${CURRENT} IS NULL`).filter(e=>ids.has(e.user_id)):[],week=new Date(Date.now()-7*86400000).toISOString();
    return {pending:own.filter(e=>!e.decision).length,revise:own.filter(e=>e.decision==="revise").length,toReview:open.length,lateReviews:open.filter(e=>e.updated_at<week).length,followups:one("SELECT COUNT(*) n FROM followups WHERE user_id=? AND status='open' AND due_on<=?",session.userId,now().slice(0,10)).n};
  }
  const highlights=session=>({work:work(session),
    workshops:settings.feature("workshops")?all("SELECT w.id,w.title,w.at,w.place,EXISTS(SELECT 1 FROM workshop_registrations r WHERE r.workshop_id=w.id AND r.user_id=?) registered FROM workshops w WHERE w.cancelled=0 AND w.at>? ORDER BY w.at LIMIT 3",session.userId,now()).map(w=>({...w,registered:Boolean(w.registered)})):[],
    articles:all("SELECT id,json_extract(live,'$.title') title,published_at at FROM articles WHERE live IS NOT NULL AND (json_array_length(live,'$.audience')=0 OR EXISTS(SELECT 1 FROM json_each(live,'$.audience') a WHERE a.value=?)) ORDER BY published_at DESC LIMIT 3",session.user.department)
  });
  return [
    // Answers calmly when nobody is signed in: asking is not an error.
    ["GET","/api/me",async({session,arabic})=>{
      if(!session)return {body:{user:null}};
      const user=session.user,locked=Boolean(user.must_change_password),uid=session.userId,extra=locked?{academies:[],lessons:[]}:library.additions();
      return {body:{user:{...userView(user,session.roles),...(staff.enabled&&!locked?{pathway:await staff.info(session)}:{})},csrfToken:csrfFor(session.raw),environment:environment==="production"?"":environment||"",permissions:locked?[]:[...session.permissions,...(isReviewer(uid)?["review"]:[])],features:locked?{}:settings.read("features"),company:locked?null:settings.read("company"),departments:locked?null:settings.read("departments"),testRules:settings.read("tests"),
        preferences:one("SELECT language,mail FROM preferences WHERE user_id=?",uid)||null,manager:user.manager_id?nameOf(user.manager_id):null,
        ...(locked?{progress:[],assignments:[],notifications:[],skillRecords:[],tests:{},content:[],academies:[]}:{
          skillTargets:settings.targetsFor(user.stage),agreedTargets:all("SELECT p.skill,p.level,p.reason,p.created_at at,shown_name(u.name,u.name_ar,u.name_en) by FROM plan_targets p JOIN users u ON u.id=p.by_user WHERE p.user_id=? ORDER BY p.created_at,p.rowid",uid),skillRecords:all("SELECT r.skill,r.level,r.source,r.note,r.created_at at,shown_name(u.name,u.name_ar,u.name_en) by FROM skill_records r JOIN users u ON u.id=r.by_user WHERE r.user_id=? ORDER BY r.created_at",uid),
          progress:all("SELECT unit_id,read_confirmed,application,best_score,completed_at,updated_at FROM unit_progress WHERE user_id=?",uid),
          assignments:(assignments.release(),assignments.ofUser(uid)),approvals:approvals.map(),practice:all("SELECT ref,points,max,path,created_at at FROM practice_runs WHERE user_id=? ORDER BY created_at DESC LIMIT 200",uid).map(r=>({...r,path:parse(r.path,[])})),
          notifications:notices(uid,arabic),highlights:highlights(session),tests:testsOf(uid),content:extra.lessons,academies:extra.academies})}};
    },null,{public:true,maybe:true}],
    ["PUT","/api/preferences",({session,data})=>{
      run("INSERT INTO preferences(user_id,updated_at) VALUES(?,?) ON CONFLICT(user_id) DO NOTHING",session.userId,now());
      if("language" in data)run("UPDATE preferences SET language=?,updated_at=? WHERE user_id=?",oneOf(data.language,["ar","en"]),now(),session.userId);
      if("mail" in data)run("UPDATE preferences SET mail=?,updated_at=? WHERE user_id=?",oneOf(data.mail,["off","important","all"]),now(),session.userId);return {body:{ok:true}};
    }],
    ["GET","/api/content/lessons/:id",({session,params})=>{
      if(!library.isTeam(params.id))notFound();const {files=[],...lesson}=library.lesson(params.id);
      // Attached files keep their own access rights: a person sees only those meant for the own department.
      const open=files.map(f=>one("SELECT id,title,file_name name,audience FROM documents WHERE id=? AND status='approved'",f)).filter(d=>d&&(session.can("documents")||(a=>!a.length||a.includes(session.user.department))(parse(d.audience,[]))));
      return {body:{lesson:{...lesson,...(open.length?{files:open.map(({audience:_,...d})=>d)}:{})}}};
    }],
    ["PUT","/api/progress/:id",({session,data,params})=>{
      const unit=lessonId(params.id),uid=session.userId;
      // Only the fields that were sent change, so saving one step cannot erase another.
      transaction(()=>{
        run("INSERT INTO unit_progress(user_id,unit_id,updated_at) VALUES(?,?,?) ON CONFLICT(user_id,unit_id) DO NOTHING",uid,unit,now());
        if(typeof data.readConfirmed==="boolean")run("UPDATE unit_progress SET read_confirmed=?,updated_at=? WHERE user_id=? AND unit_id=?",data.readConfirmed?1:0,now(),uid,unit);
        if(typeof data.application==="string")run("UPDATE unit_progress SET application=?,updated_at=? WHERE user_id=? AND unit_id=?",clean(data.application),now(),uid,unit);
        completion.refresh(uid,unit);audit(uid,"progress_updated","lesson",unit);
      });
      return {body:{progress:progress(uid,unit)}};
    }],
    ["POST","/api/quizzes/:id/attempts",({session,data,params})=>{
      const unit=lessonId(params.id),uid=session.userId,lesson=library.lesson(unit),answers=isObject(data.answers)?data.answers:{},requestId=clean(data.requestId,80)||null;
      if(lesson.check.some(q=>!answered(q,answers[q.id])))reject(400,"INCOMPLETE","Answer every question first","أجب عن كل الأسئلة أولًا");
      const grade=library.grade(lesson.check.map(q=>q.id),answers),passed=grade.percent>=completion.passMark(unit);
      // The same request may arrive twice after a lost connection. It is graded again but counted once.
      const repeated=requestId&&one("SELECT id FROM quiz_attempts WHERE user_id=? AND request_id=?",uid,requestId);
      if(!repeated)transaction(()=>{
        run("INSERT INTO quiz_attempts(id,user_id,unit_id,score,answer_count,created_at,request_id) VALUES(?,?,?,?,?,?,?)",id("attempt"),uid,unit,grade.percent,grade.total,now(),requestId);
        run("INSERT INTO unit_progress(user_id,unit_id,best_score,updated_at) VALUES(?,?,?,?) ON CONFLICT(user_id,unit_id) DO UPDATE SET best_score=MAX(best_score,excluded.best_score),updated_at=excluded.updated_at",uid,unit,grade.percent,now());
        completion.refresh(uid,unit);audit(uid,"quiz_graded","lesson",unit,{score:grade.percent});
      });
      const attempts=one("SELECT COUNT(*) n FROM quiz_attempts WHERE user_id=? AND unit_id=?",uid,unit).n,view=present(grade,{passed,reveal:passed||attempts>=settings.read("tests").reveal});
      return {body:{score:view.percent,passed,correct:view.correct,total:view.total,revealed:view.revealed,results:view.items.map(({why,...i})=>({...i,explanation:why}))}};
    }],
    ["POST","/api/tests",({session,data})=>{
      const kind=oneOf(data.kind,["module","final","base"]),ref=clean(data.ref,140),uid=session.userId,ids=testLessons(library.catalog,kind,ref);if(!ids.length)notFound();staff.guard(session,ids);
      const open=one("SELECT * FROM test_sessions WHERE user_id=? AND kind=? AND ref=? AND submitted_at IS NULL AND started_at>? ORDER BY started_at DESC",uid,kind,ref,new Date(Date.now()-86400000).toISOString());
      if(open&&parse(open.questions,[]).every(q=>library.question(q)))return {body:{id:open.id,questions:parse(open.questions,[]),answers:{},startedAt:open.started_at}};
      // The company can ask for a pause after a failed final test, so that people learn before they try again.
      const wait=kind==="final"?settings.read("tests").wait:0,last=wait&&one("SELECT submitted_at,passed FROM test_sessions WHERE user_id=? AND kind='final' AND ref=? AND submitted_at IS NOT NULL ORDER BY submitted_at DESC",uid,ref),free=last&&!last.passed?Date.parse(last.submitted_at)+wait*3600000:0;
      if(free>Date.now()){const hours=Math.ceil((free-Date.now())/3600000);reject(409,"WAIT",`Hours until the next try: ${hours}. Use the time for the lessons that the result named`,`الساعات المتبقية حتى المحاولة القادمة: ${hours}. استغل الوقت في الدروس التي ذكرتها النتيجة`);}
      const past=all("SELECT questions,wrong FROM test_sessions WHERE user_id=? AND kind=? AND ref=? AND submitted_at IS NOT NULL ORDER BY submitted_at DESC LIMIT 3",uid,kind,ref),testId=id("test"),startedAt=now();
      const questions=pickQuestions({lessons:ids.map(library.lesson).filter(Boolean),count:TESTS[kind].count,seed:testId,wrong:parse(past[0]?.wrong,[]),seen:past.flatMap(p=>parse(p.questions,[]))});
      run("INSERT INTO test_sessions(id,user_id,kind,ref,questions,started_at) VALUES(?,?,?,?,?,?)",testId,uid,kind,ref,JSON.stringify(questions),startedAt);
      return {status:201,body:{id:testId,questions,answers:{},startedAt}};
    }],
    ["POST","/api/tests/review",({session,data})=>{
      const ref=clean(data.ref,140),lesson=library.lesson(testLessons(library.catalog,"review",ref)[0]);if(!lesson)notFound();staff.guard(session,[lesson.id]);
      const own=new Set(lesson.check.map(q=>q.id)),ids=strings(data.ids,3,160).filter(q=>own.has(q));if(!ids.length)reject(400,"INCOMPLETE","No questions were sent","لم تُرسل أسئلة");
      const grade=library.grade(ids,isObject(data.answers)?data.answers:{}),view=present(grade,{passed:null,reveal:true}),at=now();
      run("INSERT INTO test_sessions(id,user_id,kind,ref,questions,started_at,submitted_at,percent,correct,total,passed,wrong) VALUES(?,?,'review',?,?,?,?,?,?,?,0,?)",id("test"),session.userId,ref,JSON.stringify(ids),at,at,grade.percent,grade.correct,grade.total,JSON.stringify(grade.items.filter(i=>!i.correct).map(i=>i.id)));
      return {body:view};
    }],
    ["POST","/api/tests/:id/submit",({session,data,params})=>{
      const row=one("SELECT * FROM test_sessions WHERE id=? AND user_id=?",params.id,session.userId);if(!row)notFound();
      staff.guard(session,testLessons(library.catalog,row.kind,row.ref));if(row.submitted_at)return {body:parse(row.result,{})};
      const ids=parse(row.questions,[]),pass=passFor(row.kind,settings.read("tests").pass),grade=library.grade(ids,isObject(data.answers)?data.answers:{}),passed=pass===null?null:grade.percent>=pass,attempts=one("SELECT COUNT(*) n FROM test_sessions WHERE user_id=? AND kind=? AND ref=? AND submitted_at IS NOT NULL",session.userId,row.kind,row.ref).n+1;
      const view=present(grade,{passed,reveal:row.kind!=="base"&&(passed||attempts>=settings.read("tests").reveal),explain:row.kind!=="base"});
      transaction(()=>{run("UPDATE test_sessions SET submitted_at=?,percent=?,correct=?,total=?,passed=?,wrong=?,result=? WHERE id=?",now(),grade.percent,grade.correct,grade.total,passed?1:0,JSON.stringify(grade.items.filter(i=>!i.correct).map(i=>i.id)),JSON.stringify(view),row.id);audit(session.userId,"test_graded","test",`${row.kind}:${row.ref}`,{score:grade.percent});});
      return {body:view};
    }],
    // Sector guides and video lessons: short self-checks that count for nothing else, so the notes always appear.
    ["POST","/api/checks",({data})=>{const ids=strings(data.ids,20,160).filter(library.isExtra);if(!ids.length)notFound();return {body:present(library.grade(ids,isObject(data.answers)?data.answers:{}),{passed:true,reveal:true})};}],
    ["POST","/api/feedback",({session,data})=>{
      const kind=data.kind==="ai"?"ai":"lesson",lesson=kind==="lesson"?lessonId(data.lesson):"",body=text(data.text,{min:10,max:4000,en:"Your report",ar:"بلاغك"}),key=id("feedback");
      run("INSERT INTO feedback(id,user_id,kind,lesson_id,text,created_at) VALUES(?,?,?,?,?,?)",key,session.userId,kind,lesson,body,now());audit(session.userId,"feedback_sent","feedback",key,{kind});
      const title=lesson?library.title(lesson):{en:"AI answer",ar:"إجابة ذكاء اصطناعي"};for(const person of usersWith(kind==="ai"?"admin":"content.publish").slice(0,20))notify(person,"feedback","New report about content","بلاغ جديد عن المحتوى",{bodyEn:title.en,bodyAr:title.ar,link:"/studio?tab=reports"});
      return {status:201,body:{id:key}};
    }],
    ["GET","/api/notifications",({session,arabic})=>({body:{items:notices(session.userId,arabic)}})],
    ["POST","/api/notifications/read",({session,data})=>{for(const key of strings(data.ids,200,80))run("UPDATE notifications SET read_at=? WHERE id=? AND user_id=? AND read_at IS NULL",now(),key,session.userId);return {body:{ok:true}};}]
  ];
}
