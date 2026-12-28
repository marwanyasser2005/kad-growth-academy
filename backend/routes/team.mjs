import {id,now} from "../db.mjs";
import {rubricResult} from "../../src/core/rubric.mjs";
import {clean,dateOnly,httpsLink,integer,notFound,oneOf,parse,reject,strings,text} from "../lib/http.mjs";

export default function team({one,all,run,transaction,audit,library,settings,gaps,notify,scoped,requirePerson,personView,nameOf,items,assignments,reviewed,requireReviewed,reviewersOf}){
  const today=()=>now().slice(0,10),lesson=value=>library.has(value)?value:reject(404,"LESSON_NOT_FOUND","Unknown lesson","درس غير معروف"),skill=value=>oneOf(value,[...settings.skillIds],{en:"Choose a skill",ar:"اختر مهارة"});
  // A second opinion on the same version is kept for calibration and never changes the decision.
  const evidenceView=rows=>rows.map(e=>({id:e.id,userId:e.user_id,name:e.name,lesson:e.unit_id,...(e.unit_id.includes(":")?{title:items.title(e.unit_id),path:items.byUnit(e.unit_id)?.path||""}:{}),summary:e.summary,result:e.result,nextStep:e.next_step,link:e.link,skill:e.skill,shared:Boolean(e.shared_with_manager),createdAt:e.created_at,updatedAt:e.updated_at,
    reviews:all("SELECT r.decision,r.comment,r.rubric,r.next_behavior,r.second,r.created_at at,shown_name(u.name,u.name_ar,u.name_en) reviewer FROM reviews r JOIN users u ON u.id=r.reviewer_id WHERE r.evidence_id=? ORDER BY r.second,r.created_at DESC,r.rowid DESC",e.id).map(({rubric,next_behavior,second,...x})=>({...x,rubric:parse(rubric,null),nextBehavior:next_behavior,second:Boolean(second)}))}));
  const unitOf=value=>items.assignable(value)?value:reject(404,"LESSON_NOT_FOUND","Unknown lesson","درس غير معروف");
  const DAYS=[30,60,90],plus=(date,days)=>new Date(Date.parse(`${date}T00:00:00Z`)+days*86400000).toISOString().slice(0,10);
  const followView=f=>({id:f.id,userId:f.user_id,name:f.name,unit:f.unit_id,title:items.title(f.unit_id),skill:f.skill,day:f.day,due:f.due_on,status:f.status,answer:f.answer,answeredAt:f.answered_at,review:f.review,reviewedAt:f.reviewed_at,reviewer:f.reviewer_id?nameOf(f.reviewer_id):""});
  function evidenceFields(data,old={}){
    const part=(value,before,en,ar)=>text(value??before??"",{min:30,max:4000,en,ar});
    return [part(data.summary,old.summary,"What you did","ما فعلته"),part(data.result,old.result,"The result","النتيجة"),part(data.nextStep,old.next_step,"The next step","الخطوة التالية"),httpsLink(data.link??old.link)];
  }
  // The individual plan as it is shared. A level counts only when the server itself knows it as verified.
  const idpFields=v=>({made:clean(v.made,40),rows:(Array.isArray(v.rows)?v.rows:[]).slice(0,8).filter(r=>settings.skillIds.has(r?.skill)).map(r=>({skill:r.skill,target:integer(r.target,1,5,1),reason:clean(r.reason,300),priority:integer(r.priority,1,3,2),lessons:strings(r.lessons,4,140).filter(l=>library.has(l)),practice:items.assignable(clean(r.practice,140))?clean(r.practice,140):"",task:clean(r.task,600),reviewer:clean(r.reviewer,120),due:dateOnly(r.due),milestone:dateOnly(r.milestone),status:["open","doing","done"].includes(r.status)?r.status:"open"}))});
  function record(person,skillId,level,source,note,by,ref=null){run("INSERT INTO skill_records(id,user_id,skill,level,source,note,ref,by_user,created_at) VALUES(?,?,?,?,?,?,?,?,?)",id("skill"),person,skillId,level,source,note,ref,by,now());}
  const managerNotice=(session,kind,en,ar,extra)=>{if(session.user.manager_id)notify(session.user.manager_id,kind,en,ar,extra);},reviewNotice=(session,en,ar,unit)=>{const t=items.title(unit);for(const p of reviewersOf(session.user))notify(p,"feedback",en,ar,{bodyEn:t.en,bodyAr:t.ar,link:"/team/evidence"});};
  return [
    // ---- Own evidence and own plan ----
    ["GET","/api/evidence",({session})=>({body:{items:evidenceView(all("SELECT e.*,shown_name(u.name,u.name_ar,u.name_en) name FROM evidence e JOIN users u ON u.id=e.user_id WHERE e.user_id=? ORDER BY e.updated_at DESC",session.userId))}})],
    ["POST","/api/evidence",({session,data})=>{
      const unit=unitOf(data.unitId),wanted=data.skill?skill(data.skill):"",fields=evidenceFields(data),key=id("evidence"),at=now(),shared=data.shared===true;
      run("INSERT INTO evidence(id,user_id,unit_id,summary,result,next_step,link,shared_with_manager,created_at,updated_at,skill) VALUES(?,?,?,?,?,?,?,?,?,?,?)",key,session.userId,unit,...fields,shared?1:0,at,at,wanted);
      audit(session.userId,"evidence_created","evidence",key,{shared});if(shared)reviewNotice(session,`${session.names.en} shared evidence`,`دليل جديد من ${session.names.ar}`,unit);
      return {status:201,body:{id:key}};
    }],
    ["PUT","/api/evidence/:id",({session,data,params})=>{
      const row=one("SELECT * FROM evidence WHERE id=? AND user_id=?",params.id,session.userId);if(!row)notFound();
      const fields=evidenceFields(data,row),shared=typeof data.shared==="boolean"?data.shared:Boolean(row.shared_with_manager);
      run("UPDATE evidence SET summary=?,result=?,next_step=?,link=?,shared_with_manager=?,updated_at=? WHERE id=?",...fields,shared?1:0,now(),row.id);audit(session.userId,"evidence_updated","evidence",row.id,{shared});
      const first=shared&&!row.shared_with_manager;if(shared)reviewNotice(session,first?`${session.names.en} shared evidence`:`${session.names.en} updated evidence`,first?`دليل جديد من ${session.names.ar}`:`دليل محدّث من ${session.names.ar}`,row.unit_id);return {body:{ok:true}};
    }],
    ["DELETE","/api/evidence/:id",({session,params})=>{if(!run("DELETE FROM evidence WHERE id=? AND user_id=?",params.id,session.userId).changes)notFound();audit(session.userId,"evidence_deleted","evidence",params.id);return {body:{ok:true}};}],
    ["GET","/api/plan",({session})=>{const p=one("SELECT * FROM plans WHERE user_id=?",session.userId);return {body:{shared:Boolean(p),sharedAt:p?.shared_at||null,versions:all("SELECT version,created_at at,data FROM plan_versions WHERE user_id=? ORDER BY version DESC LIMIT 20",session.userId).map(v=>({version:v.version,at:v.at,rows:parse(v.data,{}).idp?.rows?.length||0})),comments:all("SELECT c.text,c.created_at at,shown_name(u.name,u.name_ar,u.name_en) author FROM plan_comments c JOIN users u ON u.id=c.author_id WHERE c.user_id=? ORDER BY c.created_at",session.userId)}};}],
    ["PUT","/api/plan",({session,data})=>{
      const plan={goals:(Array.isArray(data.goals)?data.goals:[]).slice(0,60).map(g=>({id:clean(g?.id,80),text:clean(g?.text,400),skill:settings.skillIds.has(g?.skill)?g.skill:"",due:/^\d{4}-\d{2}-\d{2}$/.test(g?.due)?g.due:"",done:g?.done===true,evidence:clean(g?.evidence,2000)})).filter(g=>g.text),interests:strings(data.interests,8,40),horizon:["7","30","60","90","quarter","year"].includes(data.horizon)?data.horizon:"90",targetRole:clean(data.targetRole,80),career:clean(data.career,60),reviewAt:dateOnly(data.reviewAt),weekly:integer(data.weekly,15,600,60),...(data.idp?{idp:idpFields(data.idp)}:parse(one("SELECT data FROM plans WHERE user_id=?",session.userId)?.data,{}).idp?{idp:parse(one("SELECT data FROM plans WHERE user_id=?",session.userId).data,{}).idp}:{})},at=now();
      run("INSERT INTO plans(user_id,data,shared_at,updated_at) VALUES(?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET data=excluded.data,updated_at=excluded.updated_at",session.userId,JSON.stringify(plan),at,at);run("INSERT INTO plan_versions(user_id,version,data,by_user,created_at) VALUES(?,(SELECT COALESCE(MAX(version),0)+1 FROM plan_versions WHERE user_id=?),?,?,?)",session.userId,session.userId,JSON.stringify(plan),session.userId,at);
      audit(session.userId,"plan_shared","plan",session.userId);managerNotice(session,"plan",`${session.names.en} shared a development plan`,`خطة تطوير من ${session.names.ar}`,{link:`/team/person/${session.userId}`});return {body:{ok:true}};
    }],
    ["DELETE","/api/plan",({session})=>{run("DELETE FROM plans WHERE user_id=?",session.userId);run("DELETE FROM plan_versions WHERE user_id=?",session.userId);audit(session.userId,"plan_unshared","plan",session.userId);return {body:{ok:true}};}],
    // ---- Team ----
    ["GET","/api/team",({session})=>{
      const rows=scoped(session),by=(sql,...args)=>new Map(all(sql,...args).map(r=>[r.user_id,r]));
      const progress=by("SELECT user_id,COUNT(*) started,SUM(completed_at IS NOT NULL) completed,MAX(updated_at) last FROM unit_progress GROUP BY user_id"),open=by("SELECT user_id,COUNT(*) open,SUM(due_at IS NOT NULL AND due_at<?) late FROM assignments WHERE status='assigned' AND kind='mandatory' AND released_at IS NOT NULL GROUP BY user_id",today()),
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
        assignments:assignments.ofUser(person.id).map(a=>({id:a.id,lesson:a.unit_id,due:a.due_at,status:a.status,at:a.created_at,by:a.assigned_by,kind:a.kind,hold:a.hold,title:a.title,path:a.path})),scheduled:all("SELECT id,unit_id,release_at,held_at FROM assignments WHERE user_id=? AND status='assigned' AND released_at IS NULL ORDER BY release_at",person.id).map(a=>({id:a.id,lesson:a.unit_id,title:items.title(a.unit_id),release:a.release_at,held:Boolean(a.held_at)})),practice:all("SELECT ref,MAX(points) points,max,COUNT(*) runs,MAX(created_at) at FROM practice_runs WHERE user_id=? GROUP BY ref ORDER BY at DESC",person.id).map(r=>({...r,title:items.title(r.ref)})),
        records:all("SELECT r.skill,r.level,r.source,r.note,r.created_at at,shown_name(u.name,u.name_ar,u.name_en) by FROM skill_records r JOIN users u ON u.id=r.by_user WHERE r.user_id=? ORDER BY r.created_at DESC",person.id),targets:settings.targetsFor(person.stage),
        evidence:evidenceView(all("SELECT e.*,shown_name(u.name,u.name_ar,u.name_en) name FROM evidence e JOIN users u ON u.id=e.user_id WHERE e.user_id=? AND e.shared_with_manager=1 ORDER BY e.updated_at DESC LIMIT 50",person.id)),
        certifications:all("SELECT id,name,issuer,issued_on issuedAt,expires_on expiresAt,link,skill,status FROM certifications WHERE user_id=? ORDER BY created_at DESC",person.id),
        agreed:all("SELECT p.skill,p.level,p.reason,p.created_at at,shown_name(u.name,u.name_ar,u.name_en) by FROM plan_targets p JOIN users u ON u.id=p.by_user WHERE p.user_id=? ORDER BY p.created_at DESC",person.id),
        plan:plan?{...parse(plan.data,{}),sharedAt:plan.shared_at,updatedAt:plan.updated_at,comments:all("SELECT c.text,c.created_at at,shown_name(u.name,u.name_ar,u.name_en) author FROM plan_comments c JOIN users u ON u.id=c.author_id WHERE c.user_id=? ORDER BY c.created_at",person.id)}:null}};
    },"team"],
    ["POST","/api/team/people/:id/skills",({session,params,data})=>{
      const person=requirePerson(session,params.id);if(person.id===session.userId)reject(403,"OWN_RECORD","You cannot verify your own skill","لا يمكنك التحقق من مهارتك بنفسك");
      const key=skill(data.skill),level=Number(data.level);if(!Number.isInteger(level)||level<1||level>5)reject(400,"INVALID_LEVEL","Choose a level from 1 to 5","اختر مستوى من 1 إلى 5");const note=text(data.note,{min:20,max:1000,en:"What you observed",ar:"ما لاحظته"});
      record(person.id,key,level,"manager",note,session.userId);audit(session.userId,"skill_verified","user",person.id,{skill:key,level});notify(person.id,"feedback","Your manager recorded a skill level","سجّل مديرك مستوى مهارة",{link:`/skills/${key}`});return {status:201,body:{ok:true}};
    },"team"],
    // A target that manager and person agreed on. It always has a reason, and earlier targets stay in the history.
    ["POST","/api/team/people/:id/targets",({session,params,data})=>{
      const person=requirePerson(session,params.id);if(person.id===session.userId)reject(403,"OWN_RECORD","You cannot change your own target here","لا يمكنك تغيير مستهدفك هنا");const key=skill(data.skill),level=Number(data.level);if(!Number.isInteger(level)||level<1||level>5)reject(400,"INVALID_LEVEL","Choose a level from 1 to 5","اختر مستوى من 1 إلى 5");
      const reason=text(data.reason,{min:10,max:300,en:"The reason",ar:"السبب"});run("INSERT INTO plan_targets(id,user_id,skill,level,reason,by_user,created_at) VALUES(?,?,?,?,?,?,?)",id("target"),person.id,key,level,reason,session.userId,now());audit(session.userId,"target_agreed","user",person.id,{skill:key,level});notify(person.id,"plan","A target in your plan was changed","تغيّر مستهدف في خطتك",{bodyEn:reason,bodyAr:reason,link:"/plan/idp"});return {status:201,body:{ok:true}};
    },"team"],
    ["POST","/api/team/people/:id/plan/comments",({session,params,data})=>{
      const person=requirePerson(session,params.id);if(!one("SELECT 1 ok FROM plans WHERE user_id=?",person.id))notFound();
      run("INSERT INTO plan_comments(id,user_id,author_id,text,created_at) VALUES(?,?,?,?,?)",id("comment"),person.id,session.userId,text(data.text,{min:5,max:2000,en:"The comment",ar:"التعليق"}),now());notify(person.id,"plan",`${session.names.en} commented on your plan`,`تعليق جديد على خطتك من ${session.names.ar}`,{link:"/plan"});return {status:201,body:{ok:true}};
    },"team"],
    // Managers, heads, HR, and people who are named as technical or acting reviewer. The list decides, not a role.
    ["GET","/api/team/evidence",({session})=>{const ids=new Set(reviewed(session).map(p=>p.id));return {body:{items:evidenceView(all("SELECT e.*,shown_name(u.name,u.name_ar,u.name_en) name FROM evidence e JOIN users u ON u.id=e.user_id WHERE e.shared_with_manager=1 AND u.active=1 ORDER BY e.updated_at DESC LIMIT 500").filter(e=>ids.has(e.user_id))),people:ids.size,followups:all("SELECT f.*,shown_name(u.name,u.name_ar,u.name_en) name FROM followups f JOIN users u ON u.id=f.user_id WHERE u.active=1 AND f.status<>'open' ORDER BY f.reviewed_at IS NOT NULL,f.answered_at DESC LIMIT 300").filter(f=>ids.has(f.user_id)).map(followView)}};}],
    ["POST","/api/team/evidence/:id/review",({session,params,data})=>transaction(()=>{
      const e=one("SELECT * FROM evidence WHERE id=? AND shared_with_manager=1",params.id);if(!e)notFound();if(e.user_id===session.userId)reject(403,"OWN_EVIDENCE","You cannot review your own evidence","لا يمكنك مراجعة دليلك بنفسك");requireReviewed(session,e.user_id);
      if(data.updatedAt&&data.updatedAt!==e.updated_at)reject(409,"CHANGED","The evidence changed while you were reading. Look at the new version","تغيّر الدليل أثناء قراءتك. راجع النسخة الجديدة");
      const decision=oneOf(data.decision,["acknowledged","revise"]),comment=text(data.comment,{min:10,max:2000,en:"Your comment",ar:"تعليقك"}),nextBehavior=clean(data.nextBehavior,500),level=Number(data.level),wantsLevel=decision==="acknowledged"&&data.skill&&Number.isInteger(level)&&level>=1&&level<=5,key=wantsLevel?skill(data.skill):"";
      // The four points of a handover: three are needed, the decision owner always, and nobody went beyond the own authority.
      const rubric=Array.isArray(data.rubric)?{points:[0,1,2,3].map(i=>data.rubric[i]===true),overreach:data.overreach===true}:null;
      if(rubric&&decision==="acknowledged"&&(!rubricResult(rubric.points,[2]).passed||rubric.overreach))reject(400,"RUBRIC","Three of four points with the decision owner are needed, and no decision beyond the own authority","المطلوب ثلاث نقاط من أربع بينها صاحب القرار، ودون قرار يتجاوز الصلاحية");
      const first=one("SELECT reviewer_id FROM reviews WHERE evidence_id=? AND second=0 AND created_at>=? ORDER BY created_at DESC,rowid DESC",e.id,e.updated_at),second=Boolean(first)&&first.reviewer_id!==session.userId;
      run("INSERT INTO reviews(id,evidence_id,reviewer_id,decision,comment,created_at,rubric,next_behavior,second) VALUES(?,?,?,?,?,?,?,?,?)",id("review"),e.id,session.userId,decision,comment,now(),rubric?JSON.stringify(rubric):"",nextBehavior,second?1:0);
      audit(session.userId,"evidence_reviewed","evidence",e.id,{decision,second,...(wantsLevel&&!second?{skill:key,level}:{})});if(second)return {status:201,body:{ok:true,second:true}};
      if(wantsLevel)record(e.user_id,key,level,"evidence",comment.slice(0,1000),session.userId,e.id);
      if(decision==="acknowledged")for(const day of DAYS)run("INSERT OR IGNORE INTO followups(id,user_id,evidence_id,unit_id,skill,day,due_on,created_at) VALUES(?,?,?,?,?,?,?,?)",id("follow"),e.user_id,e.id,e.unit_id,key||e.skill,day,plus(today(),day),now());
      const title=items.title(e.unit_id);notify(e.user_id,"feedback",decision==="acknowledged"?"Your evidence was accepted":"Your evidence needs one more step",decision==="acknowledged"?"قُبل دليلك":"يحتاج دليلك إلى خطوة إضافية",{bodyEn:title.en,bodyAr:title.ar,link:"/team/evidence?mine=1"});return {status:201,body:{ok:true,second:false}};
    })],
    // ---- The look back after 30, 60 and 90 days ----
    ["GET","/api/followups",({session})=>({body:{today:today(),items:all("SELECT * FROM followups WHERE user_id=? ORDER BY due_on",session.userId).map(followView)}})],
    ["POST","/api/followups/:id",({session,params,data})=>{
      const f=one("SELECT * FROM followups WHERE id=? AND user_id=?",params.id,session.userId);if(!f)notFound();if(f.due_on>today())reject(409,"TOO_EARLY","This look back opens on its day","تُفتح هذه المراجعة في يومها");if(f.reviewed_at)reject(409,"CLOSED","This look back is closed","هذه المراجعة مغلقة");
      const status=oneOf(data.status,["used","not_used","no_opportunity"]),answer=status==="no_opportunity"?clean(data.answer,2000):text(data.answer,{min:20,max:2000,en:"What happened",ar:"ما حدث"});
      run("UPDATE followups SET status=?,answer=?,answered_at=? WHERE id=?",status,answer,now(),f.id);audit(session.userId,"followup_answered","followup",f.id,{day:f.day,status});const t=items.title(f.unit_id);for(const p of reviewersOf(session.user))notify(p,"feedback",`${session.names.en} looked back after ${f.day} days`,`مراجعة بعد ${f.day} يومًا من ${session.names.ar}`,{bodyEn:t.en,bodyAr:t.ar,link:"/team/evidence"});return {body:{ok:true}};
    }],
    ["POST","/api/team/followups/:id/review",({session,params,data})=>{
      const f=one("SELECT * FROM followups WHERE id=? AND status<>'open'",params.id);if(!f)notFound();if(f.user_id===session.userId)reject(403,"OWN_EVIDENCE","You cannot review your own work","لا يمكنك مراجعة عملك بنفسك");requireReviewed(session,f.user_id);
      run("UPDATE followups SET review=?,reviewer_id=?,reviewed_at=? WHERE id=?",text(data.comment,{min:5,max:1000,en:"Your comment",ar:"تعليقك"}),session.userId,now(),f.id);audit(session.userId,"followup_reviewed","followup",f.id);notify(f.user_id,"feedback","Your look back was answered","وصل رد على مراجعتك",{link:"/team/evidence?mine=1"});return {body:{ok:true}};
    }],
    // "units" holds single items, "bundles" whole courses, tracks, specializations or levels, "copyFrom" a person whose
    // open assignments are given to others. All of them pass the same gate.
    ["POST","/api/team/assign",({session,data})=>{
      const people=strings(data.people,500,80),due=dateOnly(data.due)||null,releaseAt=dateOnly(data.release)||null,kind=data.kind===undefined?"mandatory":oneOf(data.kind,["mandatory","suggested"]),bundles=(Array.isArray(data.bundles)?data.bundles:[]).slice(0,20);
      const parts=bundles.map(b=>items.expand(clean(b?.kind,20),clean(b?.ref,80)));if(parts.some(p=>!p.length))reject(404,"LESSON_NOT_FOUND","Unknown course","كورس غير معروف");
      const from=data.copyFrom?requirePerson(session,data.copyFrom):null,copied=from?all("SELECT unit_id FROM assignments WHERE user_id=? AND status='assigned'",from.id).map(a=>a.unit_id):[];
      const units=[...new Set([...strings(data.lessons,300,140),...parts.flat(),...copied])];if(!people.length||!units.length)reject(400,"INVALID_ASSIGNMENT","Choose at least one person and one lesson","اختر شخصًا ودرسًا واحدًا على الأقل");if(units.length>300)reject(400,"INVALID_ASSIGNMENT","Assign at most 300 items at once","كلّف بحد أقصى 300 عنصر في المرة");
      if(due&&(due<today()||(releaseAt&&due<releaseAt)))reject(400,"INVALID_DATE","The due date has already passed","مر هذا الموعد بالفعل");people.forEach(p=>requirePerson(session,p));
      const {batch:_,...body}=assignments.create(session.userId,{people,units,due,kind,releaseAt,reason:clean(data.reason,300)});return {status:201,body};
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
