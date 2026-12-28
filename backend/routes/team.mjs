import {id,now} from "../db.mjs";
import {clean,dateOnly,httpsLink,integer,notFound,oneOf,parse,reject,strings,text} from "../lib/http.mjs";

export default function team({one,all,run,transaction,audit,library,settings,gaps,notify,scoped,requirePerson,personView,nameOf}){
  const today=()=>now().slice(0,10),lesson=value=>library.has(value)?value:reject(404,"LESSON_NOT_FOUND","Unknown lesson","درس غير معروف"),skill=value=>oneOf(value,[...settings.skillIds],{en:"Choose a skill",ar:"اختر مهارة"});
  const evidenceView=rows=>rows.map(e=>({id:e.id,userId:e.user_id,name:e.name,lesson:e.unit_id,summary:e.summary,result:e.result,nextStep:e.next_step,link:e.link,shared:Boolean(e.shared_with_manager),createdAt:e.created_at,updatedAt:e.updated_at,
    reviews:all("SELECT r.decision,r.comment,r.created_at at,shown_name(u.name,u.name_ar,u.name_en) reviewer FROM reviews r JOIN users u ON u.id=r.reviewer_id WHERE r.evidence_id=? ORDER BY r.created_at DESC,r.rowid DESC",e.id)}));
  function evidenceFields(data,old={}){
    const part=(value,before,en,ar)=>text(value??before??"",{min:30,max:4000,en,ar});
    return [part(data.summary,old.summary,"What you did","ما فعلته"),part(data.result,old.result,"The result","النتيجة"),part(data.nextStep,old.next_step,"The next step","الخطوة التالية"),httpsLink(data.link??old.link)];
  }
  function record(person,skillId,level,source,note,by,ref=null){run("INSERT INTO skill_records(id,user_id,skill,level,source,note,ref,by_user,created_at) VALUES(?,?,?,?,?,?,?,?,?)",id("skill"),person,skillId,level,source,note,ref,by,now());}
  const managerNotice=(session,kind,en,ar,extra)=>{if(session.user.manager_id)notify(session.user.manager_id,kind,en,ar,extra);};
  return [
    // ---- Own evidence and own plan ----
    ["GET","/api/evidence",({session})=>({body:{items:evidenceView(all("SELECT e.*,shown_name(u.name,u.name_ar,u.name_en) name FROM evidence e JOIN users u ON u.id=e.user_id WHERE e.user_id=? ORDER BY e.updated_at DESC",session.userId))}})],
    ["POST","/api/evidence",({session,data})=>{
      const unit=lesson(data.unitId),fields=evidenceFields(data),key=id("evidence"),at=now(),shared=data.shared===true;
      run("INSERT INTO evidence(id,user_id,unit_id,summary,result,next_step,link,shared_with_manager,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)",key,session.userId,unit,...fields,shared?1:0,at,at);
      audit(session.userId,"evidence_created","evidence",key,{shared});if(shared)managerNotice(session,"feedback",`${session.names.en} shared evidence`,`دليل جديد من ${session.names.ar}`,{bodyEn:library.title(unit).en,bodyAr:library.title(unit).ar,link:"/team/evidence"});
      return {status:201,body:{id:key}};
    }],
    ["PUT","/api/evidence/:id",({session,data,params})=>{
      const row=one("SELECT * FROM evidence WHERE id=? AND user_id=?",params.id,session.userId);if(!row)notFound();
      const fields=evidenceFields(data,row),shared=typeof data.shared==="boolean"?data.shared:Boolean(row.shared_with_manager);
      run("UPDATE evidence SET summary=?,result=?,next_step=?,link=?,shared_with_manager=?,updated_at=? WHERE id=?",...fields,shared?1:0,now(),row.id);audit(session.userId,"evidence_updated","evidence",row.id,{shared});
      const first=shared&&!row.shared_with_manager;if(shared)managerNotice(session,"feedback",first?`${session.names.en} shared evidence`:`${session.names.en} updated evidence`,first?`دليل جديد من ${session.names.ar}`:`دليل محدّث من ${session.names.ar}`,{bodyEn:library.title(row.unit_id).en,bodyAr:library.title(row.unit_id).ar,link:"/team/evidence"});return {body:{ok:true}};
    }],
    ["DELETE","/api/evidence/:id",({session,params})=>{if(!run("DELETE FROM evidence WHERE id=? AND user_id=?",params.id,session.userId).changes)notFound();audit(session.userId,"evidence_deleted","evidence",params.id);return {body:{ok:true}};}],
    ["GET","/api/plan",({session})=>{const p=one("SELECT * FROM plans WHERE user_id=?",session.userId);return {body:{shared:Boolean(p),sharedAt:p?.shared_at||null,comments:all("SELECT c.text,c.created_at at,shown_name(u.name,u.name_ar,u.name_en) author FROM plan_comments c JOIN users u ON u.id=c.author_id WHERE c.user_id=? ORDER BY c.created_at",session.userId)}};}],
    ["PUT","/api/plan",({session,data})=>{
      const plan={goals:(Array.isArray(data.goals)?data.goals:[]).slice(0,60).map(g=>({id:clean(g?.id,80),text:clean(g?.text,400),skill:settings.skillIds.has(g?.skill)?g.skill:"",due:/^\d{4}-\d{2}-\d{2}$/.test(g?.due)?g.due:"",done:g?.done===true,evidence:clean(g?.evidence,2000)})).filter(g=>g.text),interests:strings(data.interests,8,40),horizon:["7","30","60","90","quarter","year"].includes(data.horizon)?data.horizon:"90",targetRole:clean(data.targetRole,80),career:clean(data.career,60),reviewAt:dateOnly(data.reviewAt),weekly:integer(data.weekly,15,600,60)},at=now();
      run("INSERT INTO plans(user_id,data,shared_at,updated_at) VALUES(?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET data=excluded.data,updated_at=excluded.updated_at",session.userId,JSON.stringify(plan),at,at);
      audit(session.userId,"plan_shared","plan",session.userId);managerNotice(session,"plan",`${session.names.en} shared a development plan`,`خطة تطوير من ${session.names.ar}`,{link:`/team/person/${session.userId}`});return {body:{ok:true}};
    }],
    ["DELETE","/api/plan",({session})=>{run("DELETE FROM plans WHERE user_id=?",session.userId);audit(session.userId,"plan_unshared","plan",session.userId);return {body:{ok:true}};}],
    // ---- Team ----
    ["GET","/api/team",({session})=>{
      const rows=scoped(session),by=(sql,...args)=>new Map(all(sql,...args).map(r=>[r.user_id,r]));
      const progress=by("SELECT user_id,COUNT(*) started,SUM(completed_at IS NOT NULL) completed,MAX(updated_at) last FROM unit_progress GROUP BY user_id"),open=by("SELECT user_id,COUNT(*) open,SUM(due_at IS NOT NULL AND due_at<?) late FROM assignments WHERE status='assigned' GROUP BY user_id",today()),
        waiting=by("SELECT e.user_id,COUNT(*) n FROM evidence e WHERE e.shared_with_manager=1 AND NOT EXISTS(SELECT 1 FROM reviews r WHERE r.evidence_id=e.id AND r.created_at>=e.updated_at) GROUP BY e.user_id"),certs=by("SELECT user_id,COUNT(*) n FROM certifications WHERE status='pending' GROUP BY user_id"),plans=by("SELECT user_id,shared_at FROM plans"),onb=by("SELECT user_id,journey,start_on FROM onboarding WHERE status='active'");
      // Lessons finished in each of the last six months, and skills whose target is not verified yet. No names.
      const ids=new Set(rows.map(r=>r.id)),months=[],end=new Date();for(let i=5;i>=0;i--)months.push(new Date(Date.UTC(end.getUTCFullYear(),end.getUTCMonth()-i,1)).toISOString().slice(0,7));
      const finished=all("SELECT user_id,substr(completed_at,1,7) month FROM unit_progress WHERE completed_at>=?",months[0]).filter(r=>ids.has(r.user_id));
      return {body:{months:months.map(m=>({month:m,completed:finished.filter(r=>r.month===m).length})),gaps:gaps(rows).filter(g=>g.reached<g.people).slice(0,8),scope:session.can("people")?"all":session.can("department")&&session.user.department?"department":"reports",items:rows.map(r=>({...personView(r),manager:r.manager_id===session.userId,started:progress.get(r.id)?.started||0,completed:progress.get(r.id)?.completed||0,last:progress.get(r.id)?.last||null,open:open.get(r.id)?.open||0,late:open.get(r.id)?.late||0,evidence:waiting.get(r.id)?.n||0,certificates:certs.get(r.id)?.n||0,plan:plans.has(r.id),onboarding:onb.get(r.id)?.journey||""}))}};
    },"team"],
    ["GET","/api/team/people/:id",({session,params})=>{
      const person=requirePerson(session,params.id),plan=one("SELECT * FROM plans WHERE user_id=?",person.id);
      // The text of applications, notes, reflections and self-ratings stays private. Managers see results and what was shared.
      return {body:{person:{...personView(person),email:person.email,manager:nameOf(person.manager_id)},
        progress:all("SELECT unit_id lesson,read_confirmed read,best_score best,LENGTH(TRIM(application))>=80 applied,completed_at completedAt,updated_at updatedAt FROM unit_progress WHERE user_id=? ORDER BY updated_at DESC",person.id),
        tests:all("SELECT kind,ref,MAX(percent) best,MAX(passed) passed,MAX(submitted_at) at,COUNT(*) attempts FROM test_sessions WHERE user_id=? AND submitted_at IS NOT NULL AND kind IN ('module','final','base') GROUP BY kind,ref ORDER BY at DESC",person.id),
        assignments:all("SELECT a.id,a.unit_id lesson,a.due_at due,a.status,a.created_at at,shown_name(u.name,u.name_ar,u.name_en) by FROM assignments a JOIN users u ON u.id=a.assigned_by WHERE a.user_id=? AND a.status<>'cancelled' ORDER BY a.status='completed',a.due_at IS NULL,a.due_at",person.id),
        records:all("SELECT r.skill,r.level,r.source,r.note,r.created_at at,shown_name(u.name,u.name_ar,u.name_en) by FROM skill_records r JOIN users u ON u.id=r.by_user WHERE r.user_id=? ORDER BY r.created_at DESC",person.id),targets:settings.targetsFor(person.stage),
        evidence:evidenceView(all("SELECT e.*,shown_name(u.name,u.name_ar,u.name_en) name FROM evidence e JOIN users u ON u.id=e.user_id WHERE e.user_id=? AND e.shared_with_manager=1 ORDER BY e.updated_at DESC LIMIT 50",person.id)),
        certifications:all("SELECT id,name,issuer,issued_on issuedAt,expires_on expiresAt,link,skill,status FROM certifications WHERE user_id=? ORDER BY created_at DESC",person.id),
        plan:plan?{...parse(plan.data,{}),sharedAt:plan.shared_at,updatedAt:plan.updated_at,comments:all("SELECT c.text,c.created_at at,shown_name(u.name,u.name_ar,u.name_en) author FROM plan_comments c JOIN users u ON u.id=c.author_id WHERE c.user_id=? ORDER BY c.created_at",person.id)}:null}};
    },"team"],
    ["POST","/api/team/people/:id/skills",({session,params,data})=>{
      const person=requirePerson(session,params.id);if(person.id===session.userId)reject(403,"OWN_RECORD","You cannot verify your own skill","لا يمكنك التحقق من مهارتك بنفسك");
      const key=skill(data.skill),level=Number(data.level);if(!Number.isInteger(level)||level<1||level>5)reject(400,"INVALID_LEVEL","Choose a level from 1 to 5","اختر مستوى من 1 إلى 5");const note=text(data.note,{min:20,max:1000,en:"What you observed",ar:"ما لاحظته"});
      record(person.id,key,level,"manager",note,session.userId);audit(session.userId,"skill_verified","user",person.id,{skill:key,level});notify(person.id,"feedback","Your manager recorded a skill level","سجّل مديرك مستوى مهارة",{link:`/skills/${key}`});return {status:201,body:{ok:true}};
    },"team"],
    ["POST","/api/team/people/:id/plan/comments",({session,params,data})=>{
      const person=requirePerson(session,params.id);if(!one("SELECT 1 ok FROM plans WHERE user_id=?",person.id))notFound();
      run("INSERT INTO plan_comments(id,user_id,author_id,text,created_at) VALUES(?,?,?,?,?)",id("comment"),person.id,session.userId,text(data.text,{min:5,max:2000,en:"The comment",ar:"التعليق"}),now());notify(person.id,"plan",`${session.names.en} commented on your plan`,`تعليق جديد على خطتك من ${session.names.ar}`,{link:"/plan"});return {status:201,body:{ok:true}};
    },"team"],
    ["GET","/api/team/evidence",({session})=>{const ids=new Set(scoped(session).map(p=>p.id));return {body:{items:evidenceView(all("SELECT e.*,shown_name(u.name,u.name_ar,u.name_en) name FROM evidence e JOIN users u ON u.id=e.user_id WHERE e.shared_with_manager=1 AND u.active=1 ORDER BY e.updated_at DESC LIMIT 500").filter(e=>ids.has(e.user_id)))}};},"team"],
    ["POST","/api/team/evidence/:id/review",({session,params,data})=>{
      const e=one("SELECT * FROM evidence WHERE id=? AND shared_with_manager=1",params.id);if(!e)notFound();requirePerson(session,e.user_id);if(e.user_id===session.userId)reject(403,"OWN_EVIDENCE","You cannot review your own evidence","لا يمكنك مراجعة دليلك بنفسك");
      const decision=oneOf(data.decision,["acknowledged","revise"]),comment=text(data.comment,{min:10,max:2000,en:"Your comment",ar:"تعليقك"}),level=Number(data.level),wantsLevel=decision==="acknowledged"&&data.skill&&Number.isInteger(level)&&level>=1&&level<=5,key=wantsLevel?skill(data.skill):"";
      transaction(()=>{run("INSERT INTO reviews(id,evidence_id,reviewer_id,decision,comment,created_at) VALUES(?,?,?,?,?,?)",id("review"),e.id,session.userId,decision,comment,now());if(wantsLevel)record(e.user_id,key,level,"evidence",comment.slice(0,1000),session.userId,e.id);audit(session.userId,"evidence_reviewed","evidence",e.id,{decision,...(wantsLevel?{skill:key,level}:{})});});
      const title=library.title(e.unit_id);notify(e.user_id,"feedback",decision==="acknowledged"?"Your evidence was accepted":"Your evidence needs one more step",decision==="acknowledged"?"قُبل دليلك":"يحتاج دليلك إلى خطوة إضافية",{bodyEn:title.en,bodyAr:title.ar,link:"/team/evidence?mine=1"});return {status:201,body:{ok:true}};
    },"team"],
    ["POST","/api/team/assign",({session,data})=>{
      const people=strings(data.people,500,80),lessons=strings(data.lessons,60,140),due=dateOnly(data.due)||null;if(!people.length||!lessons.length)reject(400,"INVALID_ASSIGNMENT","Choose at least one person and one lesson","اختر شخصًا ودرسًا واحدًا على الأقل");
      if(due&&due<today())reject(400,"INVALID_DATE","The due date has already passed","مر هذا الموعد بالفعل");lessons.forEach(lesson);people.forEach(p=>requirePerson(session,p));let created=0,skipped=0;
      transaction(()=>{for(const person of people){let n=0;for(const unit of lessons){
        if(one("SELECT completed_at FROM unit_progress WHERE user_id=? AND unit_id=?",person,unit)?.completed_at||one("SELECT id FROM assignments WHERE user_id=? AND unit_id=? AND status='assigned'",person,unit)){skipped++;continue;}
        run("INSERT INTO assignments(id,user_id,unit_id,due_at,assigned_by,status,created_at) VALUES(?,?,?,?,?,'assigned',?)",id("assignment"),person,unit,due,session.userId,now());created++;n++;}
        if(n)notify(person,"assignment",n===1?"A lesson was assigned to you":`New assignments for you: ${n}`,n===1?"تم تكليفك بدرس":`تكليفات جديدة لك: ${n}`,{bodyEn:n===1?library.title(lessons[0]).en:"",bodyAr:n===1?library.title(lessons[0]).ar:"",link:"/learning?tab=assigned"});}
        audit(session.userId,"assignments_created","assignment",null,{created,skipped});});
      return {status:201,body:{created,skipped}};
    },"team"],
    ["DELETE","/api/assignments/:id",({session,params})=>{const row=one("SELECT * FROM assignments WHERE id=? AND status='assigned'",params.id);if(!row)notFound();requirePerson(session,row.user_id);run("UPDATE assignments SET status='cancelled' WHERE id=?",row.id);audit(session.userId,"assignment_cancelled","assignment",row.id);return {body:{ok:true}};},"team"],
    ["POST","/api/certifications/:id/decision",({session,params,data})=>{
      const c=one("SELECT * FROM certifications WHERE id=?",params.id);if(!c)notFound();requirePerson(session,c.user_id);if(c.user_id===session.userId)reject(403,"OWN_RECORD","You cannot confirm your own certificate","لا يمكنك تأكيد شهادتك بنفسك");
      const status=oneOf(data.status,["confirmed","rejected"]),level=Number(data.level);
      transaction(()=>{run("UPDATE certifications SET status=?,decided_by=?,decided_at=? WHERE id=?",status,session.userId,now(),c.id);if(status==="confirmed"&&c.skill&&Number.isInteger(level)&&level>=1&&level<=5)record(c.user_id,c.skill,level,"certificate",c.name,session.userId,c.id);audit(session.userId,"certification_decided","certification",c.id,{status});});
      notify(c.user_id,"certificate",status==="confirmed"?"Your certificate was confirmed":"Your certificate was not confirmed",status==="confirmed"?"تم تأكيد شهادتك":"لم يتم تأكيد شهادتك",{bodyEn:c.name,bodyAr:c.name,link:"/achievements"});return {body:{ok:true}};
    },"team"]
  ];
}
