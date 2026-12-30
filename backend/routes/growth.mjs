// Onboarding, mentoring, records and external certificates.
import {bothNames,personName} from "../lib/language.mjs";
import {randomInt} from "node:crypto";
import {id,now} from "../db.mjs";
import {clean,dateOnly,httpsLink,moment,notFound,oneOf,parse,reject,text} from "../lib/http.mjs";

export default function growth({staff,one,all,run,transaction,audit,library,settings,delivery,notify,scoped,requirePerson,nameOf}){
  const journeys=new Map(library.base.journeys.map(j=>[j.id,j])),taskOf=(o,taskId)=>journeys.get(o.journey)?.phases.flatMap(p=>p.tasks).find(t=>t.id===taskId);
  const onboardingView=(o,role="")=>({id:o.id,userId:o.user_id,person:nameOf(o.user_id),journey:o.journey,start:o.start_on,mentor:o.mentor_id?nameOf(o.mentor_id):"",mentorId:o.mentor_id||"",manager:nameOf(one("SELECT manager_id FROM users WHERE id=?",o.user_id)?.manager_id).replace("—",""),role,
    done:Object.fromEntries(all("SELECT t.task_id,t.done_at,shown_name(u.name,u.name_ar,u.name_en) name FROM onboarding_tasks t LEFT JOIN users u ON u.id=t.done_by WHERE t.onboarding_id=?",o.id).map(t=>[t.task_id,{at:t.done_at,by:t.name||""}])),checkins:all("SELECT n.text,n.created_at at,shown_name(u.name,u.name_ar,u.name_en) author FROM onboarding_notes n JOIN users u ON u.id=n.author_id WHERE n.onboarding_id=? ORDER BY n.created_at",o.id)});
  // Who may touch this onboarding, and as what: the person, the mentor, the manager or HR.
  function relation(session,o){
    if(o.user_id===session.userId)return "self";if(session.can("people")||one("SELECT manager_id FROM users WHERE id=?",o.user_id)?.manager_id===session.userId)return "manager";
    if(o.mentor_id===session.userId)return "mentor";return null;
  }
  const MAY={self:["self","mentor"],mentor:["mentor"],manager:["manager","company","mentor"]};
  const mentorship=(session,key)=>{const m=one("SELECT * FROM mentorships WHERE id=?",key);if(!m||![m.mentee_id,m.mentor_id].includes(session.userId))notFound();return m;};
  // Easy to read on paper: no 0/O, 1/I/L.
  const code=()=>`KAD-${Array.from({length:3},()=>Array.from({length:4},()=>"23456789ABCDEFGHJKMNPQRSTUVWXYZ"[randomInt(31)]).join("")).join("-")}`;
  function academyDone(userId,academy){
    const required=academy.modules.filter(m=>m.id!=="advanced").flatMap(m=>m.lessons),done=new Set(all("SELECT unit_id FROM unit_progress WHERE user_id=? AND completed_at IS NOT NULL",userId).map(r=>r.unit_id)),final=one("SELECT MAX(percent) best,MAX(passed) passed FROM test_sessions WHERE user_id=? AND kind='final' AND ref=? AND submitted_at IS NOT NULL",userId,academy.id);
    return {missing:required.filter(l=>!done.has(l)).length,final:final?.best||0,passed:Boolean(final?.passed)};
  }
  // What a certificate may stand for: a course ("soft"), a track ("track:lead") or a specialization ("spec:career-launch").
  const tracks=new Map(library.base.tracks.map(t=>[t.id,t])),specs=new Map(library.base.specializations.map(s=>[s.id,s])),mean=list=>list.length?Math.round(list.reduce((a,b)=>a+b,0)/list.length):0;
  function subject(ref){
    const [kind,key]=ref.includes(":")?ref.split(":"):["course",ref],item=kind==="course"?library.academy(key):kind==="track"?tracks.get(key):kind==="spec"?specs.get(key):null;return item?{ref,kind,item,title:item.title}:null;
  }
  // The score, or null while something is still missing on the server.
  function earned(userId,{kind,item}){
    if(kind==="course"){const state=academyDone(userId,item);return state.missing||!state.passed?null:state.final;}
    if(kind==="spec"){const list=item.courses.map(c=>library.academy(c)).map(a=>a&&academyDone(userId,a));return list.every(x=>x&&!x.missing&&x.passed)?mean(list.map(x=>x.final)):null;}
    const done=new Map(all("SELECT unit_id,best_score FROM unit_progress WHERE user_id=? AND completed_at IS NOT NULL",userId).map(r=>[r.unit_id,r.best_score]));return item.lessons.every(l=>done.has(l))?mean(item.lessons.map(l=>done.get(l))):null;
  }
  return [
    // ---- Onboarding ----
    ["GET","/api/onboarding",({session})=>{
      const mine=one("SELECT * FROM onboarding WHERE user_id=? AND status='active'",session.userId),open=all("SELECT o.* FROM onboarding o JOIN users u ON u.id=o.user_id WHERE o.status='active' AND u.active=1 AND o.user_id<>? ORDER BY o.start_on DESC",session.userId).map(o=>[o,relation(session,o)]).filter(([,r])=>r);
      return {body:{mine:mine?onboardingView(mine,"self"):null,guiding:open.map(([o,r])=>onboardingView(o,r))}};
    }],
    ["POST","/api/onboarding",({session,data})=>{
      const person=requirePerson(session,data.userId),journey=oneOf(data.journey,[...journeys.keys()]),mentor=data.mentorId?one("SELECT id FROM users WHERE id=? AND active=1 AND id<>?",String(data.mentorId),person.id)?.id||reject(400,"INVALID_MENTOR","Choose an active colleague as mentor","اختر زميلًا نشطًا كمرشد"):null,start=dateOnly(data.start,{required:true}),key=id("onboarding");
      transaction(()=>{run("UPDATE onboarding SET status='ended' WHERE user_id=? AND status='active'",person.id);run("INSERT INTO onboarding(id,user_id,journey,start_on,mentor_id,created_by,created_at) VALUES(?,?,?,?,?,?,?)",key,person.id,journey,start,mentor,session.userId,now());audit(session.userId,"onboarding_started","user",person.id,{journey});});
      notify(person.id,"mentoring","Your onboarding plan is ready","خطة تأهيلك جاهزة",{link:"/onboarding"});if(mentor)notify(mentor,"mentoring",`You are the mentor of ${bothNames(person).en}`,`مهمة إرشاد جديدة: ${bothNames(person).ar}`,{link:"/onboarding"});return {status:201,body:{id:key}};
    },"team"],
    ["POST","/api/onboarding/:id/tasks/:task",({session,params,data})=>{
      const o=one("SELECT * FROM onboarding WHERE id=?",params.id),role=o&&relation(session,o),task=o&&taskOf(o,params.task);if(!role||!task)notFound();if(!MAY[role].includes(task.kind))reject(403,"FORBIDDEN","Another person confirms this step","يؤكد هذه الخطوة شخص آخر");
      if(data.done===true)run("INSERT OR IGNORE INTO onboarding_tasks(onboarding_id,task_id,done_at,done_by) VALUES(?,?,?,?)",o.id,task.id,now(),session.userId);else run("DELETE FROM onboarding_tasks WHERE onboarding_id=? AND task_id=?",o.id,task.id);return {body:{ok:true}};
    }],
    ["POST","/api/onboarding/:id/checkins",({session,params,data})=>{
      const o=one("SELECT * FROM onboarding WHERE id=?",params.id);if(!o||!relation(session,o))notFound();run("INSERT INTO onboarding_notes(id,onboarding_id,author_id,text,created_at) VALUES(?,?,?,?,?)",id("note"),o.id,session.userId,text(data.text,{min:10,max:2000,en:"The check-in",ar:"المتابعة"}),now());
      for(const person of new Set([o.user_id,o.mentor_id,one("SELECT manager_id FROM users WHERE id=?",o.user_id)?.manager_id]))if(person&&person!==session.userId)notify(person,"mentoring",`New check-in from ${session.names.en}`,`متابعة جديدة من ${session.names.ar}`,{link:"/onboarding"});return {status:201,body:{ok:true}};
    }],
    // ---- Mentoring ----
    ["GET","/api/mentoring",({session})=>({body:{
      mentors:all("SELECT DISTINCT u.* FROM users u JOIN user_roles r ON r.user_id=u.id AND r.role='mentor' WHERE u.active=1 AND u.id<>? ORDER BY u.name",session.userId).map(u=>({id:u.id,name:personName(u),title:u.title,department:u.department,skills:parse(u.topics,[])})),
      items:all("SELECT * FROM mentorships WHERE (mentee_id=? OR mentor_id=?) AND status<>'declined' ORDER BY updated_at DESC LIMIT 50",session.userId,session.userId).map(m=>({id:m.id,role:m.mentor_id===session.userId?"mentor":"mentee",mentor:nameOf(m.mentor_id),mentee:nameOf(m.mentee_id),goal:m.goal,status:m.status,at:m.created_at,sessions:all("SELECT id,at,topic,notes FROM mentor_sessions WHERE mentorship_id=? ORDER BY at DESC",m.id)}))}}),null,{feature:"mentoring"}],
    ["POST","/api/mentoring",({session,data})=>{
      const mentor=one("SELECT u.id FROM users u JOIN user_roles r ON r.user_id=u.id AND r.role='mentor' WHERE u.id=? AND u.active=1",String(data.mentorId||""));if(!mentor||mentor.id===session.userId)reject(400,"INVALID_MENTOR","Choose a mentor from the list","اختر مرشدًا من القائمة");const goal=text(data.goal,{min:20,max:1000,en:"The goal",ar:"الهدف"});
      if(one("SELECT 1 ok FROM mentorships WHERE mentee_id=? AND mentor_id=? AND status IN ('requested','active')",session.userId,mentor.id))reject(409,"ALREADY_ASKED","You already have a request or mentoring with this person","لديك بالفعل طلب أو إرشاد مع هذا الشخص");
      run("INSERT INTO mentorships(id,mentee_id,mentor_id,goal,created_at,updated_at) VALUES(?,?,?,?,?,?)",id("mentoring"),session.userId,mentor.id,goal,now(),now());notify(mentor.id,"mentoring",`${session.names.en} asks for mentoring`,`طلب إرشاد جديد من ${session.names.ar}`,{bodyEn:goal,bodyAr:goal,link:"/mentoring"});return {status:201,body:{ok:true}};
    },null,{feature:"mentoring"}],
    ["POST","/api/mentoring/:id/status",({session,params,data})=>{
      const m=mentorship(session,params.id),status=oneOf(data.status,["active","declined","ended"]),mentor=m.mentor_id===session.userId;
      if((["active","declined"].includes(status)&&(!mentor||m.status!=="requested"))||(status==="ended"&&m.status!=="active"))reject(409,"INVALID_STATUS","This change is not possible now","هذا التغيير غير ممكن الآن");
      run("UPDATE mentorships SET status=?,updated_at=? WHERE id=?",status,now(),m.id);const other=mentor?m.mentee_id:m.mentor_id,words={active:["accepted your mentoring request","قبل طلب الإرشاد"],declined:["cannot take your mentoring request now","لا يستطيع قبول طلب الإرشاد الآن"],ended:["completed the mentoring","أنهى الإرشاد"]}[status];
      notify(other,"mentoring",`${session.names.en} ${words[0]}`,`${session.names.en}: ${words[1]}`,{link:"/mentoring"});return {body:{ok:true}};
    },null,{feature:"mentoring"}],
    ["POST","/api/mentoring/:id/sessions",({session,params,data})=>{const m=mentorship(session,params.id);if(m.status!=="active")reject(409,"INVALID_STATUS","The mentoring is not active","الإرشاد غير نشط");const at=moment(data.at),topic=text(data.topic,{min:4,max:200,en:"The topic",ar:"الموضوع"});run("INSERT INTO mentor_sessions(id,mentorship_id,at,topic,created_at) VALUES(?,?,?,?,?)",id("meeting"),m.id,at,topic,now());run("UPDATE mentorships SET updated_at=? WHERE id=?",now(),m.id);notify(m.mentor_id===session.userId?m.mentee_id:m.mentor_id,"mentoring","A mentoring meeting was planned","خُطط لقاء إرشاد",{bodyEn:topic,bodyAr:topic,link:"/mentoring"});return {status:201,body:{ok:true}};},null,{feature:"mentoring"}],
    ["PUT","/api/mentoring/:id/sessions/:session",({session,params,data})=>{const m=mentorship(session,params.id);if(!run("UPDATE mentor_sessions SET notes=? WHERE id=? AND mentorship_id=?",clean(data.notes,4000),params.session,m.id).changes)notFound();return {body:{ok:true}};},null,{feature:"mentoring"}],
    // ---- Records and external certificates ----
    ["GET","/api/achievements",({session})=>({body:{articles:one("SELECT COUNT(*) n FROM articles WHERE author_id=? AND status='published'",session.userId).n,evidence:one("SELECT COUNT(DISTINCT e.id) n FROM evidence e JOIN reviews r ON r.evidence_id=e.id WHERE e.user_id=? AND r.decision='acknowledged'",session.userId).n,mentoring:one("SELECT COUNT(*) n FROM mentor_sessions s JOIN mentorships m ON m.id=s.mentorship_id WHERE m.mentor_id=? AND s.at<? AND s.notes<>''",session.userId,now()).n,certificates:all("SELECT academy,code,issued_at issuedAt FROM certificates WHERE user_id=? AND revoked_at IS NULL",session.userId),certifications:all("SELECT id,name,issuer,issued_on issuedAt,expires_on expiresAt,link,skill,status FROM certifications WHERE user_id=? ORDER BY created_at DESC",session.userId)}})],
    ["POST","/api/certificates",({session,data})=>{
      const what=subject(String(data.academy||""));if(!what)notFound();const own=one("SELECT code,issued_at issuedAt FROM certificates WHERE user_id=? AND academy=? AND revoked_at IS NULL",session.userId,what.ref);if(own)return {body:own};
      if(staff.enabled){
        if(what.kind==="track")staff.guard(session,what.item.lessons);
        else if((what.kind==="spec"?what.item.courses:[what.item.id]).some(x=>!session.pathway.courses.includes(x)))reject(403,"OUT_OF_PATH","Outside your path","خارج مسارك");
      }
      const score=earned(session.userId,what);if(score===null)reject(409,"NOT_READY",what.kind==="track"?"The server has not recorded every lesson yet":"The server has not recorded every lesson and the final test yet",what.kind==="track"?"لم يسجل الخادم كل الدروس بعد":"لم يسجل الخادم كل الدروس والاختبار النهائي بعد");
      const made={code:code(),issuedAt:now()};run("INSERT INTO certificates(id,user_id,academy,code,score,issued_at) VALUES(?,?,?,?,?,?)",id("certificate"),session.userId,what.ref,made.code,score,made.issuedAt);audit(session.userId,"certificate_issued","certificate",made.code,{academy:what.ref});return {status:201,body:made};
    }],
    // Open to everybody who holds the code. It never tells whose record it is.
    ["GET","/api/verify/:code",({params})=>{const c=one("SELECT academy,issued_at,revoked_at FROM certificates WHERE code=?",clean(params.code,40).toUpperCase());return {body:c&&!c.revoked_at?{valid:true,academy:c.academy,kind:subject(c.academy)?.kind||"course",title:subject(c.academy)?.title||null,issuedAt:c.issued_at}:{valid:false,revoked:Boolean(c?.revoked_at)}};},null,{public:true}],
    ["POST","/api/certifications",({session,data})=>{const key=id("certification");run("INSERT INTO certifications(id,user_id,name,issuer,issued_on,expires_on,link,skill,created_at) VALUES(?,?,?,?,?,?,?,?,?)",key,session.userId,text(data.name,{min:3,max:160,en:"The name",ar:"الاسم"}),text(data.issuer,{min:2,max:160,en:"The issuer",ar:"الجهة"}),dateOnly(data.issuedAt,{required:true}),dateOnly(data.expiresAt),httpsLink(data.link),settings.skillIds.has(data.skill)?data.skill:"",now());if(session.user.manager_id)notify(session.user.manager_id,"certificate",`${session.names.en} added a certificate`,`شهادة جديدة من ${session.names.ar}`,{link:`/team/person/${session.userId}`});return {status:201,body:{id:key}};}],
    ["DELETE","/api/certifications/:id",({session,params})=>{if(!run("DELETE FROM certifications WHERE id=? AND user_id=?",params.id,session.userId).changes)notFound();return {body:{ok:true}};}]
  ];
}
