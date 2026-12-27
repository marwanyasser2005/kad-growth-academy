import {now,id} from "./db.mjs";
import {academyTracks,academyUnits,academyQuestions} from "../src/data/academy.mjs";
import {careerStages,getDepartment} from "../src/data/departments.mjs";
import {calculateScore,unitComplete} from "../src/core/engine.mjs";
import {token,sha256,csrfFor,safeEqual,verifyPassword,hashPassword,validPassword,temporaryPassword,parseCookies,safeText,validEmail,createLimiter} from "./security.mjs";

const RELEASE="3.0",SESSION_HOURS=8,IDLE_MINUTES=30,LOGIN_WINDOW=15*60000,ACCOUNT_FAILURES=8,ADDRESS_FAILURES=100;
const ROLES=["learner","manager","admin"],REVEAL_AFTER=3,MAX_IMPORT=200;
const unitIds=new Set(academyUnits.map(unit=>unit.id));
const stageIds=new Set(careerStages.map(stage=>stage.id));

export class ApiError extends Error{constructor(status,code,message){super(message);this.status=status;this.code=code;}}
const reject=(status,code,message)=>{throw new ApiError(status,code,message);};
const isObject=value=>value!==null&&typeof value==="object"&&!Array.isArray(value);
async function readBody(req){
 let size=0;const chunks=[];
 for await(const chunk of req){size+=chunk.length;if(size>262144)reject(413,"TOO_LARGE","Payload too large");chunks.push(chunk);}
 if(!chunks.length)return {};
 let data;try{data=JSON.parse(Buffer.concat(chunks).toString("utf8"));}catch{reject(400,"INVALID_JSON","Invalid JSON");}
 if(!isObject(data))reject(400,"INVALID_JSON","A JSON object is required");
 return data;
}
function catalog(){return academyTracks.map(track=>({...track,units:track.units.map(({questions,...unit})=>({...unit,questions:questions.map(({correctId,explanation,...q})=>q)}))}));}
function parseDue(value){
 if(value===undefined||value===null||value==="")return null;
 if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value)||Number.isNaN(Date.parse(value)))reject(400,"INVALID_DATE","Use a date in the form YYYY-MM-DD");
 return value;
}

export function createApi({db,transaction,audit},{secureCookie=false,origin="",trustProxy=false}={}){
 const limiter=createLimiter();
 // Compared against when the email is unknown, so response time does not reveal which accounts exist.
 const decoyHash=hashPassword(token(24));
 const one=(sql,...args)=>db.prepare(sql).get(...args),all=(sql,...args)=>db.prepare(sql).all(...args),run=(sql,...args)=>db.prepare(sql).run(...args);
 const cookie=(value,maxAge)=>`kad_session=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secureCookie?"; Secure":""}`;
 const address=req=>{
  if(trustProxy){const forwarded=String(req.headers["x-forwarded-for"]||"").split(",").map(x=>x.trim()).filter(Boolean).at(-1);if(forwarded)return forwarded;}
  return req.socket.remoteAddress||"unknown";
 };
 function originAllowed(req){
  const sent=req.headers.origin;if(!sent)return true;
  return sent===(origin||`${secureCookie?"https":"http"}://${req.headers.host}`);
 }
 function currentSession(req){
  const raw=parseCookies(req.headers.cookie).kad_session;if(!raw)return null;
  const hash=sha256(raw),row=one("SELECT s.id_hash,s.user_id,s.last_seen_at,u.email,u.name,u.role,u.manager_id,u.department,u.stage,u.must_change_password,u.active FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.id_hash=? AND s.expires_at>?",hash,now());
  if(!row||!row.active)return null;
  if(Date.now()-Date.parse(row.last_seen_at)>IDLE_MINUTES*60000){run("DELETE FROM sessions WHERE id_hash=?",hash);return null;}
  run("UPDATE sessions SET last_seen_at=? WHERE id_hash=?",now(),hash);
  return {...row,raw};
 }
 const userView=row=>({id:row.user_id||row.id,email:row.email,name:row.name,role:row.role,managerId:row.manager_id||null,department:row.department||"",stage:row.stage||"",mustChangePassword:Boolean(row.must_change_password)});
 function refreshCompletion(userId,unitId){
  const row=one("SELECT read_confirmed,application,best_score,completed_at FROM unit_progress WHERE user_id=? AND unit_id=?",userId,unitId);
  if(!row||!unitComplete({readConfirmed:Boolean(row.read_confirmed),application:row.application,bestScore:row.best_score}))return false;
  if(!row.completed_at)run("UPDATE unit_progress SET completed_at=?,updated_at=? WHERE user_id=? AND unit_id=?",now(),now(),userId,unitId);
  run("UPDATE assignments SET status='completed' WHERE user_id=? AND unit_id=? AND status='assigned'",userId,unitId);
  return true;
 }
 const requireUnit=value=>unitIds.has(value)?value:reject(404,"UNIT_NOT_FOUND","Unknown unit");
 // People a manager may see: active direct reports. An administrator sees everyone active.
 const visibleMembers=session=>session.role==="admin"
  ?all("SELECT * FROM users WHERE active=1 ORDER BY name")
  :all("SELECT * FROM users WHERE active=1 AND manager_id=? ORDER BY name",session.user_id);
 function requireMember(session,userId){
  const member=one("SELECT * FROM users WHERE id=? AND active=1",userId);
  if(!member||(session.role!=="admin"&&member.manager_id!==session.user_id))reject(404,"MEMBER_NOT_FOUND","Team member is unavailable");
  return member;
 }
 function validateUser(data,current=null){
  const name="name" in data||!current?safeText(data.name,120):current.name;
  const role="role" in data||!current?data.role||"learner":current.role;
  const department="department" in data?safeText(data.department,40):current?.department||"";
  const stage="stage" in data?safeText(data.stage,40):current?.stage||"";
  const managerId="managerId" in data?data.managerId||null:current?.manager_id||null;
  if(name.length<2)reject(400,"INVALID_NAME","Enter a name");
  if(!ROLES.includes(role))reject(400,"INVALID_ROLE","Choose a valid role");
  if(department&&!getDepartment(department))reject(400,"INVALID_DEPARTMENT","Choose a valid department");
  if(stage&&!stageIds.has(stage))reject(400,"INVALID_STAGE","Choose a valid career stage");
  if(managerId){
   if(managerId===current?.id)reject(400,"INVALID_MANAGER","A person cannot manage themselves");
   const manager=one("SELECT role,active FROM users WHERE id=?",String(managerId));
   if(!manager||!manager.active||manager.role==="learner")reject(400,"INVALID_MANAGER","Choose an active manager");
  }
  return {name,role,department,stage,managerId};
 }
 const activeAdmins=()=>one("SELECT COUNT(*) n FROM users WHERE role='admin' AND active=1").n;
 const adminUserView=row=>({...userView(row),active:Boolean(row.active),createdAt:row.created_at});
 async function insertUser(data,actorId){
  const email=safeText(data.email,254).toLowerCase();
  if(!validEmail(email))reject(400,"INVALID_EMAIL","Enter a valid email");
  if(one("SELECT id FROM users WHERE email=?",email))reject(409,"EMAIL_EXISTS","An account with this email already exists");
  const user=validateUser(data),password=temporaryPassword(),hash=await hashPassword(password),userId=id("user"),created=now();
  try{run("INSERT INTO users(id,email,name,role,manager_id,department,stage,password_hash,must_change_password,active,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,1,1,?,?)",userId,email,user.name,user.role,user.managerId,user.department,user.stage,hash,created,created);}
  catch(error){if(/UNIQUE/.test(error.message))reject(409,"EMAIL_EXISTS","An account with this email already exists");throw error;}
  audit(actorId,"user_created","user",userId,{role:user.role});
  return {user:adminUserView(one("SELECT * FROM users WHERE id=?",userId)),temporaryPassword:password};
 }
 function evidenceList(rows){
  if(!rows.length)return [];
  const marks=rows.map(()=>"?").join(","),reviews=all(`SELECT r.id,r.evidence_id,r.decision,r.comment,r.created_at,u.name reviewer FROM reviews r JOIN users u ON u.id=r.reviewer_id WHERE r.evidence_id IN (${marks}) ORDER BY r.created_at DESC,r.rowid DESC`,...rows.map(row=>row.id));
  return rows.map(row=>({id:row.id,userId:row.user_id,name:row.name,email:row.email,unitId:row.unit_id,summary:row.summary,result:row.result,nextStep:row.next_step,shared:Boolean(row.shared_with_manager),createdAt:row.created_at,updatedAt:row.updated_at,
   reviews:reviews.filter(review=>review.evidence_id===row.id).map(({evidence_id,created_at,...review})=>({...review,createdAt:created_at}))}));
 }
 function evidenceFields(data){
  const fields={summary:safeText(data.summary,4000),result:safeText(data.result,4000),nextStep:safeText(data.nextStep,4000)};
  if(Object.values(fields).some(value=>value.length<30))reject(400,"INVALID_EVIDENCE","Write at least 30 characters in each of the three fields");
  return fields;
 }

 // [method, path pattern, handler, allowed roles]. ":name" matches one path segment.
 const MANAGERS=["manager","admin"],ADMIN=["admin"];
 const routes=[
  ["POST","/api/auth/logout",({session})=>{run("DELETE FROM sessions WHERE id_hash=?",session.id_hash);audit(session.user_id,"logout","session");return {body:{ok:true},headers:{"Set-Cookie":cookie("",0)}};}],
  ["POST","/api/auth/password",async({session,data})=>{
   const key=`password:${session.user_id}`;if(limiter.blocked(key,ACCOUNT_FAILURES))reject(429,"RATE_LIMIT","Too many attempts. Try again in 15 minutes");
   const stored=one("SELECT password_hash FROM users WHERE id=?",session.user_id).password_hash;
   if(!await verifyPassword(String(data.currentPassword||""),stored)){limiter.hit(key,LOGIN_WINDOW);reject(400,"CURRENT_PASSWORD","Current password is incorrect");}
   if(!validPassword(data.newPassword))reject(400,"WEAK_PASSWORD","Use 12–128 characters with a letter, a number and a symbol");
   if(await verifyPassword(data.newPassword,stored))reject(400,"SAME_PASSWORD","Choose a password you have not used here");
   const hash=await hashPassword(data.newPassword);
   transaction(()=>{run("UPDATE users SET password_hash=?,must_change_password=0,updated_at=? WHERE id=?",hash,now(),session.user_id);run("DELETE FROM sessions WHERE user_id=? AND id_hash<>?",session.user_id,session.id_hash);audit(session.user_id,"password_changed","user",session.user_id);});
   return {body:{ok:true}};
  }],
  ["GET","/api/me",({session})=>({body:{
   user:userView(session),csrfToken:csrfFor(session.raw),
   preferences:one("SELECT language,reduced_motion,high_contrast FROM preferences WHERE user_id=?",session.user_id)||null,
   manager:session.manager_id?one("SELECT name FROM users WHERE id=?",session.manager_id)?.name||null:null,
   progress:session.must_change_password?[]:all("SELECT unit_id,read_confirmed,application,best_score,completed_at,updated_at FROM unit_progress WHERE user_id=?",session.user_id),
   assignments:session.must_change_password?[]:all("SELECT a.id,a.unit_id,a.due_at,a.status,a.created_at,u.name assigned_by FROM assignments a JOIN users u ON u.id=a.assigned_by WHERE a.user_id=? AND a.status<>'cancelled' ORDER BY a.status='completed',a.due_at IS NULL,a.due_at",session.user_id)
  }})],
  ["PUT","/api/me/preferences",({session,data})=>{
   const language=["ar","en"].includes(data.language)?data.language:"ar";
   run("INSERT INTO preferences(user_id,language,reduced_motion,high_contrast,updated_at) VALUES(?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET language=excluded.language,reduced_motion=excluded.reduced_motion,high_contrast=excluded.high_contrast,updated_at=excluded.updated_at",session.user_id,language,data.reducedMotion?1:0,data.highContrast?1:0,now());
   return {body:{ok:true}};
  }],
  ["PUT","/api/progress/:unit",({session,data,params})=>{
   const unitId=requireUnit(params.unit);
   // Only the fields that were sent change, so saving one step cannot erase another.
   transaction(()=>{
    run("INSERT INTO unit_progress(user_id,unit_id,updated_at) VALUES(?,?,?) ON CONFLICT(user_id,unit_id) DO NOTHING",session.user_id,unitId,now());
    if(typeof data.readConfirmed==="boolean")run("UPDATE unit_progress SET read_confirmed=?,updated_at=? WHERE user_id=? AND unit_id=?",data.readConfirmed?1:0,now(),session.user_id,unitId);
    if(typeof data.application==="string")run("UPDATE unit_progress SET application=?,updated_at=? WHERE user_id=? AND unit_id=?",safeText(data.application,4000),now(),session.user_id,unitId);
    refreshCompletion(session.user_id,unitId);audit(session.user_id,"progress_updated","unit",unitId);
   });
   return {body:{progress:one("SELECT unit_id,read_confirmed,application,best_score,completed_at,updated_at FROM unit_progress WHERE user_id=? AND unit_id=?",session.user_id,unitId)}};
  }],
  ["POST","/api/quizzes/:unit/attempts",({session,data,params})=>{
   const unitId=requireUnit(params.unit),questions=academyQuestions[unitId],answers=isObject(data.answers)?data.answers:{};
   if(questions.some(q=>!q.options.some(option=>option.id===answers[q.id])))reject(400,"INCOMPLETE_QUIZ","Answer every question first");
   const result=calculateScore(questions,answers),attemptId=id("attempt"),created=now();
   const earlier=one("SELECT COUNT(*) n FROM quiz_attempts WHERE user_id=? AND unit_id=?",session.user_id,unitId).n;
   transaction(()=>{
    run("INSERT INTO quiz_attempts(id,user_id,unit_id,score,answer_count,created_at) VALUES(?,?,?,?,?,?)",attemptId,session.user_id,unitId,result.percent,questions.length,created);
    run("INSERT INTO unit_progress(user_id,unit_id,best_score,updated_at) VALUES(?,?,?,?) ON CONFLICT(user_id,unit_id) DO UPDATE SET best_score=MAX(best_score,excluded.best_score),updated_at=excluded.updated_at",session.user_id,unitId,result.percent,created);
    refreshCompletion(session.user_id,unitId);audit(session.user_id,"quiz_graded","unit",unitId,{score:result.percent});
   });
   const reveal=result.passed||earlier+1>=REVEAL_AFTER;
   return {body:{attemptId,score:result.percent,passed:result.passed,correct:result.correct,total:result.total,revealed:reveal,
    results:questions.map(q=>({id:q.id,correct:answers[q.id]===q.correctId,explanation:q.explanation,...(reveal?{correctId:q.correctId}:{})}))}};
  }],
  ["GET","/api/evidence",({session})=>({body:{evidence:evidenceList(all("SELECT e.*,u.name,u.email FROM evidence e JOIN users u ON u.id=e.user_id WHERE e.user_id=? ORDER BY e.updated_at DESC",session.user_id))}})],
  ["POST","/api/evidence",({session,data})=>{
   const unitId=requireUnit(data.unitId),fields=evidenceFields(data),evidenceId=id("evidence"),created=now(),shared=data.shared===true;
   run("INSERT INTO evidence(id,user_id,unit_id,summary,result,next_step,shared_with_manager,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)",evidenceId,session.user_id,unitId,fields.summary,fields.result,fields.nextStep,shared?1:0,created,created);
   audit(session.user_id,"evidence_created","evidence",evidenceId,{shared});return {status:201,body:{id:evidenceId}};
  }],
  ["PUT","/api/evidence/:id",({session,data,params})=>{
   const row=one("SELECT * FROM evidence WHERE id=? AND user_id=?",params.id,session.user_id);if(!row)reject(404,"EVIDENCE_NOT_FOUND","Evidence is unavailable");
   const fields=evidenceFields({summary:data.summary??row.summary,result:data.result??row.result,nextStep:data.nextStep??row.next_step}),shared=typeof data.shared==="boolean"?data.shared:Boolean(row.shared_with_manager);
   run("UPDATE evidence SET summary=?,result=?,next_step=?,shared_with_manager=?,updated_at=? WHERE id=?",fields.summary,fields.result,fields.nextStep,shared?1:0,now(),row.id);
   audit(session.user_id,"evidence_updated","evidence",row.id,{shared});return {body:{ok:true}};
  }],
  ["DELETE","/api/evidence/:id",({session,params})=>{
   if(!run("DELETE FROM evidence WHERE id=? AND user_id=?",params.id,session.user_id).changes)reject(404,"EVIDENCE_NOT_FOUND","Evidence is unavailable");
   audit(session.user_id,"evidence_deleted","evidence",params.id);return {body:{ok:true}};
  }],
  ["GET","/api/manager/team",({session})=>{
   const rows=visibleMembers(session),today=now().slice(0,10);
   const count=(sql,...args)=>Object.fromEntries(all(sql,...args).map(row=>[row.user_id,row]));
   const progress=count("SELECT user_id,COUNT(*) started,SUM(completed_at IS NOT NULL) completed,MAX(updated_at) last FROM unit_progress GROUP BY user_id");
   const open=count("SELECT user_id,COUNT(*) open,SUM(due_at IS NOT NULL AND due_at<?) overdue FROM assignments WHERE status='assigned' GROUP BY user_id",today);
   return {body:{members:rows.map(row=>({...userView(row),started:progress[row.id]?.started||0,completed:progress[row.id]?.completed||0,lastActivity:progress[row.id]?.last||null,openAssignments:open[row.id]?.open||0,overdue:open[row.id]?.overdue||0}))}};
  },MANAGERS],
  ["GET","/api/manager/members/:id",({session,params})=>{
   const member=requireMember(session,params.id);
   // Application text stays private. Managers see scores and completion here, and only the evidence a person shares.
   return {body:{member:userView(member),
    progress:all("SELECT unit_id,read_confirmed,best_score,LENGTH(application)>=80 applied,completed_at,updated_at FROM unit_progress WHERE user_id=? ORDER BY updated_at DESC",member.id),
    assignments:all("SELECT id,unit_id,due_at,status,created_at FROM assignments WHERE user_id=? AND status<>'cancelled' ORDER BY status='completed',due_at IS NULL,due_at",member.id)}};
  },MANAGERS],
  ["GET","/api/manager/evidence",({session})=>({body:{evidence:evidenceList(session.role==="admin"
   ?all("SELECT e.*,u.name,u.email FROM evidence e JOIN users u ON u.id=e.user_id WHERE e.shared_with_manager=1 AND u.active=1 ORDER BY e.updated_at DESC LIMIT 500")
   :all("SELECT e.*,u.name,u.email FROM evidence e JOIN users u ON u.id=e.user_id WHERE e.shared_with_manager=1 AND u.active=1 AND u.manager_id=? ORDER BY e.updated_at DESC LIMIT 500",session.user_id))}}),MANAGERS],
  ["POST","/api/reviews/:id",({session,data,params})=>{
   const evidence=one("SELECT e.id,e.user_id,u.manager_id FROM evidence e JOIN users u ON u.id=e.user_id WHERE e.id=? AND e.shared_with_manager=1",params.id);
   if(!evidence||(session.role!=="admin"&&evidence.manager_id!==session.user_id))reject(404,"EVIDENCE_NOT_FOUND","Evidence is unavailable");
   if(evidence.user_id===session.user_id)reject(403,"OWN_EVIDENCE","You cannot review your own evidence");
   const decision=["acknowledged","revise"].includes(data.decision)?data.decision:null,comment=safeText(data.comment,2000);
   if(!decision||comment.length<10)reject(400,"INVALID_REVIEW","Choose a decision and write a comment of at least 10 characters");
   const reviewId=id("review");run("INSERT INTO reviews(id,evidence_id,reviewer_id,decision,comment,created_at) VALUES(?,?,?,?,?,?)",reviewId,evidence.id,session.user_id,decision,comment,now());
   audit(session.user_id,"evidence_reviewed","evidence",evidence.id,{decision});return {status:201,body:{id:reviewId}};
  },MANAGERS],
  ["POST","/api/assignments",({session,data})=>{
   const users=[...new Set(Array.isArray(data.userIds)?data.userIds.map(String):[])],units=[...new Set(Array.isArray(data.unitIds)?data.unitIds.map(String):[])],due=parseDue(data.dueAt);
   if(!users.length||!units.length||users.length>500||units.length>academyUnits.length)reject(400,"INVALID_ASSIGNMENT","Choose at least one person and one unit");
   units.forEach(requireUnit);users.forEach(userId=>requireMember(session,userId));
   let created=0,skipped=0;
   transaction(()=>{for(const userId of users)for(const unitId of units){
    if(one("SELECT completed_at FROM unit_progress WHERE user_id=? AND unit_id=?",userId,unitId)?.completed_at||one("SELECT id FROM assignments WHERE user_id=? AND unit_id=? AND status='assigned'",userId,unitId)){skipped++;continue;}
    run("INSERT INTO assignments(id,user_id,unit_id,due_at,assigned_by,status,created_at) VALUES(?,?,?,?,?,'assigned',?)",id("assignment"),userId,unitId,due,session.user_id,now());created++;
   }audit(session.user_id,"assignments_created","assignment",null,{created,skipped});});
   return {status:201,body:{created,skipped}};
  },MANAGERS],
  ["DELETE","/api/assignments/:id",({session,params})=>{
   const row=one("SELECT * FROM assignments WHERE id=? AND status='assigned'",params.id);if(!row)reject(404,"ASSIGNMENT_NOT_FOUND","Assignment is unavailable");
   requireMember(session,row.user_id);run("UPDATE assignments SET status='cancelled' WHERE id=?",row.id);
   audit(session.user_id,"assignment_cancelled","assignment",row.id);return {body:{ok:true}};
  },MANAGERS],
  ["GET","/api/manager/report",({session})=>{
   const members=visibleMembers(session),ids=new Set(members.map(row=>row.id));
   const progress=all("SELECT user_id,unit_id,best_score,completed_at FROM unit_progress").filter(row=>ids.has(row.user_id));
   const attempts=all("SELECT user_id,unit_id,COUNT(*) n FROM quiz_attempts GROUP BY user_id,unit_id").filter(row=>ids.has(row.user_id));
   const group={};
   for(const member of members){const key=member.department||"none";(group[key]??={department:key,people:0,completed:0,active:new Set()}).people++;}
   const departmentOf=Object.fromEntries(members.map(row=>[row.id,row.department||"none"]));
   for(const row of progress){const target=group[departmentOf[row.user_id]];target.active.add(row.user_id);if(row.completed_at)target.completed++;}
   const attemptCount=Object.fromEntries(attempts.map(row=>[`${row.user_id}|${row.unit_id}`,row.n]));
   return {body:{people:members.length,units:academyUnits.length,
    departments:Object.values(group).map(item=>({department:item.department,people:item.people,active:item.active.size,completed:item.completed,percent:Math.round(item.completed/(item.people*academyUnits.length)*100)})),
    byUnit:academyUnits.map(unit=>{const rows=progress.filter(row=>row.unit_id===unit.id),scored=rows.filter(row=>attemptCount[`${row.user_id}|${unit.id}`]);
     return {unitId:unit.id,started:rows.length,completed:rows.filter(row=>row.completed_at).length,averageBest:scored.length?Math.round(scored.reduce((sum,row)=>sum+row.best_score,0)/scored.length):null,attempts:scored.reduce((sum,row)=>sum+attemptCount[`${row.user_id}|${unit.id}`],0)};}).filter(row=>row.started),
    rows:progress.map(row=>({name:members.find(member=>member.id===row.user_id).name,email:members.find(member=>member.id===row.user_id).email,department:departmentOf[row.user_id],unitId:row.unit_id,bestScore:row.best_score,completedAt:row.completed_at}))}};
  },MANAGERS],
  ["GET","/api/admin/users",()=>({body:{users:all("SELECT * FROM users WHERE email NOT LIKE 'erased-%@invalid' ORDER BY active DESC,name").map(adminUserView)}}),ADMIN],
  ["POST","/api/admin/users",async({session,data})=>({status:201,body:await insertUser(data,session.user_id)}),ADMIN],
  ["POST","/api/admin/users/import",async({session,data})=>{
   const rows=Array.isArray(data.rows)?data.rows:[];if(!rows.length||rows.length>MAX_IMPORT)reject(400,"INVALID_IMPORT",`Send between 1 and ${MAX_IMPORT} people`);
   const created=[],errors=[],managers=rows.map(row=>isObject(row)?safeText(row.managerEmail,254).toLowerCase():"");
   for(const [index,row] of rows.entries()){
    try{if(!isObject(row))reject(400,"INVALID_ROW","Row is not valid");created.push({index,...await insertUser({email:row.email,name:row.name,role:row.role,department:row.department,stage:row.stage},session.user_id)});}
    catch(error){if(!(error instanceof ApiError))throw error;errors.push({row:index+1,email:isObject(row)?safeText(row.email,254):"",code:error.code,message:error.message});}
   }
   // Managers may appear later in the same file, so links are made after every account exists.
   for(const item of created){
    const wanted=managers[item.index];if(!wanted)continue;
    const manager=one("SELECT id FROM users WHERE email=? AND active=1 AND role<>'learner'",wanted);
    if(manager&&manager.id!==item.user.id){run("UPDATE users SET manager_id=? WHERE id=?",manager.id,item.user.id);item.user.managerId=manager.id;}
    else errors.push({row:item.index+1,email:item.user.email,code:"MANAGER_NOT_FOUND",message:"Account created, but the manager email was not found"});
   }
   return {status:201,body:{created:created.map(({index,...item})=>item),errors}};
  },ADMIN],
  ["PATCH","/api/admin/users/:id",({session,data,params})=>{
   const current=one("SELECT * FROM users WHERE id=?",params.id);if(!current)reject(404,"USER_NOT_FOUND","Account is unavailable");
   const user=validateUser(data,current),active=typeof data.active==="boolean"?data.active:Boolean(current.active);
   const losesAdmin=current.role==="admin"&&current.active&&(user.role!=="admin"||!active);
   if(losesAdmin&&current.id===session.user_id)reject(400,"OWN_ACCOUNT","Ask another administrator to change your own access");
   if(losesAdmin&&activeAdmins()<=1)reject(400,"LAST_ADMIN","Keep at least one active administrator");
   transaction(()=>{
    run("UPDATE users SET name=?,role=?,manager_id=?,department=?,stage=?,active=?,updated_at=? WHERE id=?",user.name,user.role,user.managerId,user.department,user.stage,active?1:0,now(),current.id);
    if(!active||user.role!==current.role)run("DELETE FROM sessions WHERE user_id=?",current.id);
    if(!active||user.role==="learner")run("UPDATE users SET manager_id=NULL WHERE manager_id=?",current.id);
    audit(session.user_id,"user_updated","user",current.id,{role:user.role,active});
   });
   return {body:{user:adminUserView(one("SELECT * FROM users WHERE id=?",current.id))}};
  },ADMIN],
  ["POST","/api/admin/users/:id/reset-password",async({session,params})=>{
   const user=one("SELECT id FROM users WHERE id=? AND active=1",params.id);if(!user)reject(404,"USER_NOT_FOUND","Account is unavailable");
   if(user.id===session.user_id)reject(400,"OWN_ACCOUNT","Change your own password from the Team page");
   const password=temporaryPassword(),hash=await hashPassword(password);
   transaction(()=>{run("UPDATE users SET password_hash=?,must_change_password=1,updated_at=? WHERE id=?",hash,now(),user.id);run("DELETE FROM sessions WHERE user_id=?",user.id);audit(session.user_id,"password_reset","user",user.id);});
   return {body:{temporaryPassword:password}};
  },ADMIN],
  ["POST","/api/admin/users/:id/erase",({session,params})=>{
   const user=one("SELECT * FROM users WHERE id=?",params.id);if(!user)reject(404,"USER_NOT_FOUND","Account is unavailable");
   if(user.id===session.user_id)reject(400,"OWN_ACCOUNT","You cannot erase your own account");
   if(user.active)reject(400,"STILL_ACTIVE","Deactivate the account first");
   transaction(()=>{
    for(const table of ["sessions","preferences","unit_progress","quiz_attempts","evidence","assignments"])run(`DELETE FROM ${table} WHERE user_id=?`,user.id);
    run("UPDATE users SET email=?,name='Erased account',password_hash='erased',manager_id=NULL,department='',stage='',role='learner',updated_at=? WHERE id=?",`erased-${user.id}@invalid`,now(),user.id);
    run("UPDATE users SET manager_id=NULL WHERE manager_id=?",user.id);audit(session.user_id,"user_erased","user",user.id);
   });
   return {body:{ok:true}};
  },ADMIN],
  ["GET","/api/admin/audit",({url})=>{
   const before=Number(url.searchParams.get("before"))||Number.MAX_SAFE_INTEGER;
   const events=all("SELECT a.id,a.event_type type,a.target_type targetType,a.metadata,a.created_at createdAt,u.name actor,t.name target FROM audit_events a LEFT JOIN users u ON u.id=a.actor_id LEFT JOIN users t ON a.target_type='user' AND t.id=a.target_id WHERE a.id<? ORDER BY a.id DESC LIMIT 100",before);
   return {body:{events:events.map(event=>({...event,metadata:JSON.parse(event.metadata)}))}};
  },ADMIN]
 ].map(([method,pattern,handler,roles])=>({method,handler,roles,pattern,regex:new RegExp(`^${pattern.replace(/:(\w+)/g,"(?<$1>[^/]+)")}$`)}));
 const OPEN_BEFORE_PASSWORD=new Set(["/api/me","/api/auth/logout","/api/auth/password"]);

 async function login(req){
  const ip=address(req),data=await readBody(req),email=safeText(data.email,254).toLowerCase(),password=typeof data.password==="string"?data.password.slice(0,256):"";
  const accountKey=`login:${ip}:${email}`,addressKey=`login:${ip}`;
  if(limiter.blocked(accountKey,ACCOUNT_FAILURES)||limiter.blocked(addressKey,ADDRESS_FAILURES))reject(429,"RATE_LIMIT","Too many attempts. Try again in 15 minutes");
  const user=one("SELECT * FROM users WHERE email=?",email),matches=await verifyPassword(password,user?.active?user.password_hash:await decoyHash);
  if(!user||!user.active||!matches){
   limiter.hit(accountKey,LOGIN_WINDOW);limiter.hit(addressKey,LOGIN_WINDOW);
   audit(user?.id||null,"login_failed","session",null,{ip});reject(401,"INVALID_CREDENTIALS","Email or password is incorrect");
  }
  limiter.clear(accountKey);
  const raw=token(32),created=now(),expires=new Date(Date.now()+SESSION_HOURS*3600000).toISOString();
  run("INSERT INTO sessions(id_hash,user_id,csrf_hash,created_at,last_seen_at,expires_at,user_agent,ip) VALUES(?,?,'',?,?,?,?,?)",sha256(raw),user.id,created,created,expires,safeText(req.headers["user-agent"],300),ip);
  audit(user.id,"login_success","session");
  return {body:{user:userView(user),csrfToken:csrfFor(raw)},headers:{"Set-Cookie":cookie(raw,SESSION_HOURS*3600)}};
 }
 async function handle(req,url){
  const method=req.method||"GET",path=url.pathname;
  if(!["GET","HEAD"].includes(method)&&!originAllowed(req))reject(403,"ORIGIN","Origin check failed");
  if(method==="GET"&&path==="/api/health"){one("SELECT 1");return {body:{status:"ok",release:RELEASE,mode:"team",time:now()}};}
  if(method==="GET"&&path==="/api/catalog")return {body:{release:RELEASE,tracks:catalog()}};
  if(method==="POST"&&path==="/api/auth/login")return login(req);
  const matches=routes.map(route=>({route,match:route.regex.exec(path)})).filter(item=>item.match);
  if(!matches.length)reject(404,"NOT_FOUND","API route not found");
  const found=matches.find(item=>item.route.method===method);if(!found)reject(405,"METHOD","Method not allowed");
  const session=currentSession(req);if(!session)reject(401,"AUTH_REQUIRED","Sign in required");
  if(method!=="GET"&&!safeEqual(req.headers["x-csrf-token"]||"",csrfFor(session.raw)))reject(403,"CSRF","Request token is missing or invalid");
  if(session.must_change_password&&!OPEN_BEFORE_PASSWORD.has(path))reject(403,"PASSWORD_CHANGE_REQUIRED","Change the temporary password first");
  if(found.route.roles&&!found.route.roles.includes(session.role))reject(403,"FORBIDDEN","Your role does not allow this");
  const params={};for(const [key,value] of Object.entries(found.match.groups||{})){try{params[key]=decodeURIComponent(value);}catch{reject(400,"INVALID_PATH","Invalid path");}}
  return found.route.handler({session,params,url,data:method==="GET"?{}:await readBody(req)});
 }
 function housekeeping(){limiter.prune();run("DELETE FROM sessions WHERE expires_at<=? OR last_seen_at<=?",now(),new Date(Date.now()-IDLE_MINUTES*60000).toISOString());}
 return {handle,housekeeping};
}
