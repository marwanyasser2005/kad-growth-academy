import {readFileSync,readdirSync,statSync} from "node:fs";
import {resolve} from "node:path";
import {id,now,SCHEMA_VERSION} from "../db.mjs";
import {toCsv} from "../../src/core/csv.mjs";
import {ApiError,clean,dateOnly,isObject,notFound,parse,reject,strings} from "../lib/http.mjs";
import {LATER_ROLES,ROLES,legacyRole} from "../lib/roles.mjs";
import {hashPassword,temporaryPassword,validEmail} from "../security.mjs";
import {personName} from "../lib/language.mjs";
import {namesOf,nameProblem,tidyName} from "../../src/core/names.mjs";
import {accountNames} from "./auth.mjs";
const MAX_IMPORT=300;
// Every table that holds something about a person, and the column that points to them.
export const PERSONAL=[["sessions","user_id"],["preferences","user_id"],["notifications","user_id"],["unit_progress","user_id"],["quiz_attempts","user_id"],["test_sessions","user_id"],["assignments","user_id"],["evidence","user_id"],["skill_records","user_id"],["plans","user_id"],["plan_comments","user_id"],["certificates","user_id"],["certifications","user_id"],["feedback","user_id"],["onboarding","user_id"],["onboarding_notes","author_id"],["mentorships","mentee_id"],["mentorships","mentor_id"],["workshop_registrations","user_id"],["ideas","user_id"],["user_roles","user_id"],["user_more_roles","user_id"],["user_departments","user_id"],["ai_usage","user_id"],["deliveries","user_id"],["password_resets","user_id"],["calendar_links","user_id"],["practice_runs","user_id"],["followups","user_id"],["plan_versions","user_id"],["plan_targets","user_id"],["cohort_members","user_id"],["cohort_answers","user_id"],["workshop_feedback","user_id"],["article_feedback","user_id"],["video_feedback","user_id"],["earlier_learning","user_id"]];

// Records that belong to the person through another record, and tables of which only a part may leave the server.
const RELATED={
  sessions:"SELECT created_at,last_seen_at,expires_at,user_agent,ip FROM sessions WHERE user_id=?",password_resets:"SELECT created_at,expires_at FROM password_resets WHERE user_id=?",calendar_links:"SELECT created_at,last_used_at FROM calendar_links WHERE user_id=?",
 reviews:"SELECT r.decision,r.comment,r.created_at,r.evidence_id FROM reviews r JOIN evidence e ON e.id=r.evidence_id WHERE e.user_id=?",
  mentor_sessions:"SELECT s.at,s.topic,s.notes,s.mentorship_id FROM mentor_sessions s JOIN mentorships m ON m.id=s.mentorship_id WHERE m.mentee_id=? OR m.mentor_id=?",onboarding_tasks:"SELECT t.task_id,t.done_at,t.onboarding_id FROM onboarding_tasks t JOIN onboarding o ON o.id=t.onboarding_id WHERE o.user_id=?",
  idea_events:"SELECT v.stage,v.note,v.created_at,v.idea_id FROM idea_events v JOIN ideas i ON i.id=v.idea_id WHERE i.user_id=?",articles:"SELECT id,data,status,created_at FROM articles WHERE author_id=?",
  activity:"SELECT event_type,target_type,metadata,created_at FROM audit_events WHERE actor_id=? OR (target_type='user' AND target_id=?) ORDER BY id"
};

export default function admin({one,all,run,transaction,audit,settings,library,rolesOf,nameOf,notify,completion,ai,delivery,databasePath,dataDir,environment="",release,startedAt}){
  const view=row=>({id:row.id,email:row.email,name:personName(row),names:accountNames(row),title:row.title,roles:rolesOf(row.id),department:row.department,stage:row.stage,subdiscipline:row.subdiscipline,departments:all("SELECT department FROM user_departments WHERE user_id=? ORDER BY department",row.id).map(d=>d.department),reviewerId:row.reviewer_id||"",reviewer:row.reviewer_id?nameOf(row.reviewer_id):"",actingId:row.acting_id||"",acting:row.acting_id?nameOf(row.acting_id):"",actingUntil:row.acting_until,managerId:row.manager_id||"",manager:row.manager_id?nameOf(row.manager_id):"",active:Boolean(row.active),temporary:Boolean(row.must_change_password),sso:Boolean(row.external_id),createdAt:row.created_at,lastLogin:row.last_login_at});
  const find=key=>one("SELECT * FROM users WHERE id=? AND email NOT LIKE 'erased-%@invalid'",key)||notFound(),admins=()=>one("SELECT COUNT(DISTINCT u.id) n FROM users u JOIN user_roles r ON r.user_id=u.id AND r.role='admin' WHERE u.active=1").n;
  // At least one spelling is needed. The missing one is asked from the person at the next visit.
  function names(data,current){
    const old=current?accountNames(current):{ar:"",en:""},one_=namesOf({name:data.name}),pick=(key,l)=>key in data?tidyName(data[key]):one_[l]||old[l],nameAr=pick("nameAr","ar"),nameEn=pick("nameEn","en");
    if(nameAr&&nameProblem(nameAr,"ar"))reject(400,"INVALID_NAME","Write the Arabic name in Arabic letters","اكتب الاسم العربي بحروف عربية");if(nameEn&&nameProblem(nameEn,"en"))reject(400,"INVALID_NAME","Write the English name in English letters","اكتب الاسم الإنجليزي بحروف إنجليزية");
    if(!nameAr&&!nameEn)reject(400,"INVALID_NAME","Enter a name","اكتب الاسم");return {name:nameEn||nameAr,nameAr,nameEn};
  }
  function check(data,current=null){
    const {name,nameAr,nameEn}=names(data,current),title="title" in data?clean(data.title,120):current?.title||"",department="department" in data?clean(data.department,40):current?.department||"",stage="stage" in data?clean(data.stage,40):current?.stage||"",managerId="managerId" in data?clean(data.managerId,80)||null:current?.manager_id||null,roles=Array.isArray(data.roles)?strings(data.roles,8,20).filter(r=>r!=="employee"):current?rolesOf(current.id):[];
    if(roles.some(r=>!ROLES.includes(r)))reject(400,"INVALID_ROLE","Choose valid roles","اختر أدوارًا صحيحة");
    if(department&&!settings.departmentIds().has(department))reject(400,"INVALID_DEPARTMENT","Choose a valid department","اختر قسمًا صحيحًا");if(stage&&!settings.stageIds.has(stage))reject(400,"INVALID_STAGE","Choose a valid career stage","اختر مرحلة مهنية صحيحة");
    if(managerId){
      if(managerId===current?.id)reject(400,"INVALID_MANAGER","A person cannot manage themselves","لا يمكن أن يدير الشخص نفسه");if(!one("SELECT 1 ok FROM users WHERE id=? AND active=1",managerId))reject(400,"INVALID_MANAGER","Choose an active manager","اختر مديرًا نشطًا");
      for(let up=managerId,n=0;up&&n<50;n++){up=one("SELECT manager_id FROM users WHERE id=?",up)?.manager_id;if(current&&up===current.id)reject(400,"INVALID_MANAGER","These two people would manage each other","سيدير كل منهما الآخر");}
    }
    // The reviewer and the stand-in are other people than the person, and other people than each other.
    const other=(key,old,en,ar)=>{const value=key in data?clean(data[key],80)||null:old||null;if(value&&(value===current?.id||!one("SELECT 1 ok FROM users WHERE id=? AND active=1",value)))reject(400,"INVALID_REVIEWER",en,ar);return value;};
    const reviewerId=other("reviewerId",current?.reviewer_id,"Choose another active person as technical reviewer","اختر شخصًا نشطًا آخر كمراجع فني"),actingId=other("actingId",current?.acting_id,"Choose another active person as acting reviewer","اختر شخصًا نشطًا آخر كمراجع بديل"),actingUntil=actingId?"actingUntil" in data?dateOnly(data.actingUntil):current?.acting_until||"":"";
    if(actingId&&actingId===reviewerId)reject(400,"INVALID_REVIEWER","The acting reviewer is somebody other than the reviewer","المراجع البديل شخص غير المراجع الأصلي");
    const departments=Array.isArray(data.departments)?strings(data.departments,20,40):current?all("SELECT department FROM user_departments WHERE user_id=?",current.id).map(d=>d.department):[];if(departments.some(d=>!settings.departmentIds().has(d)))reject(400,"INVALID_DEPARTMENT","Choose a valid department","اختر قسمًا صحيحًا");
    return {name,nameAr,nameEn,title,department,stage,managerId,roles,reviewerId,actingId,actingUntil,departments,subdiscipline:"subdiscipline" in data?clean(data.subdiscipline,80):current?.subdiscipline||""};
  }
  const setRoles=(userId,roles)=>{run("DELETE FROM user_roles WHERE user_id=?",userId);run("DELETE FROM user_more_roles WHERE user_id=?",userId);for(const role of roles)run(`INSERT INTO ${LATER_ROLES.includes(role)?"user_more_roles":"user_roles"}(user_id,role) VALUES(?,?)`,userId,role);};
  const setPlace=(userId,u)=>{run("UPDATE users SET subdiscipline=?,reviewer_id=?,acting_id=?,acting_until=? WHERE id=?",u.subdiscipline,u.reviewerId,u.actingId,u.actingUntil,userId);run("DELETE FROM user_departments WHERE user_id=?",userId);for(const d of u.departments)if(d!==u.department)run("INSERT INTO user_departments(user_id,department) VALUES(?,?)",userId,d);};
  async function insert(data,actor){
    const email=clean(data.email,254).toLowerCase();if(!validEmail(email))reject(400,"INVALID_EMAIL","Enter a valid email","اكتب بريدًا صحيحًا");if(one("SELECT id FROM users WHERE email=?",email))reject(409,"EMAIL_EXISTS","An account with this email already exists","يوجد حساب بهذا البريد");
    const u=check(data),password=temporaryPassword(),hash=await hashPassword(password),key=id("user"),at=now();
    try{transaction(()=>{run("INSERT INTO users(id,email,name,name_ar,name_en,role,manager_id,department,stage,title,password_hash,must_change_password,active,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,1,1,?,?)",key,email,u.name,u.nameAr,u.nameEn,legacyRole(u.roles),u.managerId,u.department,u.stage,u.title,hash,at,at);setRoles(key,u.roles);setPlace(key,u);audit(actor,"user_created","user",key,{roles:u.roles});});}
    catch(error){if(/UNIQUE/.test(error.message))reject(409,"EMAIL_EXISTS","An account with this email already exists","يوجد حساب بهذا البريد");throw error;}
    return {user:view(find(key)),temporaryPassword:password};
  }
  // Nobody reports to, or waits for the review of, a person who left.
  const release_=userId=>{for(const column of ["manager_id","reviewer_id","acting_id"])run(`UPDATE users SET ${column}=NULL WHERE ${column}=?`,userId);};
  // Checks a whole list of people before anything is written. An error keeps a line out; a warning only leaves a link open.
  function inspect(rows){
    const problems=[],add=(i,level,code,en,ar)=>problems.push({row:i+1,email:isObject(rows[i])?clean(rows[i].email,254):"",level,code,message:en,ar}),emails=new Map(),known=email=>one("SELECT id FROM users WHERE email=? AND active=1",email);
    const mail=(row,key)=>clean(isObject(row)?row[key]:"",254).toLowerCase();rows.forEach((row,i)=>{const e=mail(row,"email");if(e&&!emails.has(e))emails.set(e,i);});
    rows.forEach((row,i)=>{
      if(!isObject(row))return add(i,"error","INVALID_ROW","The line is not valid","السطر غير صالح");const email=mail(row,"email");
      if(!validEmail(email))add(i,"error","INVALID_EMAIL","Enter a valid email","اكتب بريدًا صحيحًا");else if(emails.get(email)!==i)add(i,"error","DUPLICATE_EMAIL",`This email is already in line ${emails.get(email)+2}`,`هذا البريد مكرر في السطر ${emails.get(email)+2}`);else if(one("SELECT id FROM users WHERE email=?",email))add(i,"error","EMAIL_EXISTS","An account with this email already exists","يوجد حساب بهذا البريد");
      try{check(fieldsOf(row));}catch(error){if(!(error instanceof ApiError))throw error;add(i,"error",error.code,error.message,error.ar);}
      const manager=mail(row,"manager"),reviewer=mail(row,"reviewer");
      if(!manager)add(i,"warning","NO_MANAGER","No manager is given","لم يُذكر مدير");else if(!emails.has(manager)&&!known(manager))add(i,"warning","MANAGER_NOT_FOUND","The manager’s email was not found","لم يُعثر على بريد المدير");else if(manager===email)add(i,"error","INVALID_MANAGER","A person cannot manage themselves","لا يمكن أن يدير الشخص نفسه");
      if(!reviewer)add(i,"warning","NO_REVIEWER","No technical reviewer is given. The manager reviews the work","لم يُذكر مراجع فني، وسيراجع المدير العمل");else if(!emails.has(reviewer)&&!known(reviewer))add(i,"warning","REVIEWER_NOT_FOUND","The reviewer’s email was not found","لم يُعثر على بريد المراجع");else if(reviewer===email)add(i,"error","INVALID_REVIEWER","A person cannot review their own work","لا يمكن أن يراجع الشخص عمله بنفسه");
      const seen=[email];for(let up=manager;up&&emails.has(up)&&seen.length<=rows.length;up=mail(rows[emails.get(up)],"manager")){if(seen.includes(up)){if(up===email&&seen.length>1)add(i,"error","REPORTING_CYCLE",`These people would manage each other: ${seen.join(" → ")}`,`سيدير هؤلاء بعضهم بعضًا: ${seen.join(" ← ")}`);break;}seen.push(up);}
    });
    return problems;
  }
  const fieldsOf=row=>({email:row.email,name:row.name,...(clean(row.name_ar)?{nameAr:row.name_ar}:{}),...(clean(row.name_en)?{nameEn:row.name_en}:{}),title:row.title,department:clean(row.department,40),stage:clean(row.stage,40),subdiscipline:row.subdiscipline,departments:clean(row.also_leads,400).split(/[ ;|]+/).filter(Boolean),roles:clean(row.roles,100).split(/[ ;|]+/).filter(Boolean)});
  const readNote=name=>{try{return JSON.parse(readFileSync(resolve(dataDir,name),"utf8"));}catch{return null;}},backups=()=>{const out=[],told=readNote("last-backup.json");if(told?.ok)out.push(told.at);for(const folder of [resolve(dataDir,"backups"),dataDir]){try{for(const f of readdirSync(folder))if(/^kad-elevate-.*\.sqlite$/.test(f))out.push(statSync(resolve(folder,f)).mtime.toISOString());}catch{}}return out.sort().at(-1)||null;};
  // Everything the server holds about one person. Session keys and the password hash are left out.
  function personalData(u){
    const {password_hash:_,...account}=u,data={};for(const [table,column] of PERSONAL)if(!RELATED[table])(data[table]??=[]).push(...all(`SELECT * FROM ${table} WHERE ${column}=?`,u.id));
    for(const [name,sql] of Object.entries(RELATED))data[name]=all(sql,...Array(sql.split("?").length-1).fill(u.id));
    return {file:`kad-elevate-person-${now().slice(0,10)}.json`,type:"application/json; charset=utf-8",raw:Buffer.from(JSON.stringify({exportedAt:now(),account:{...account,roles:rolesOf(u.id)},data},null,1))};
  }
  return [
    // Lessons that somebody finished in Personal mode. The own statement of a person: it proves nothing and counts nowhere.
    ["GET","/api/me/earlier",({session})=>({body:{items:all("SELECT lesson,day FROM earlier_learning WHERE user_id=? ORDER BY day DESC,lesson",session.userId).map(r=>({...r}))}})],
    ["POST","/api/me/earlier",({session,data})=>{
      const seen=new Set(),good=[],unknown=[];let double=0;for(const x of (Array.isArray(data.items)?data.items:[]).slice(0,1000)){const lesson=String(x?.lesson||"").slice(0,80),day=String(x?.day||"");if(!library.has(lesson)||!/^\d{4}-\d{2}-\d{2}$/.test(day)||Number.isNaN(Date.parse(day))||day>now().slice(0,10)){unknown.push(lesson);continue;}if(seen.has(lesson)||one("SELECT 1 ok FROM earlier_learning WHERE user_id=? AND lesson=?",session.userId,lesson)){double++;continue;}seen.add(lesson);good.push([lesson,day]);}
      if(data.dryRun!==true&&good.length)transaction(()=>{for(const [lesson,day] of good)run("INSERT INTO earlier_learning(user_id,lesson,day,created_at) VALUES(?,?,?,?)",session.userId,lesson,day,now());audit(session.userId,"earlier_learning_added","user",session.userId,{lessons:good.length});});
      return {body:{dryRun:data.dryRun===true,ready:good.length,double,unknown:unknown.length}};
    }],
    ["DELETE","/api/me/earlier",({session})=>{const n=run("DELETE FROM earlier_learning WHERE user_id=?",session.userId).changes;audit(session.userId,"earlier_learning_removed","user",session.userId,{lessons:n});return {body:{ok:true}};}],
    ["GET","/api/me/export",({session})=>{audit(session.userId,"personal_data_exported","user",session.userId,{own:true});return personalData(find(session.userId));}],
    ["GET","/api/admin/overview",()=>({body:{release,schema:SCHEMA_VERSION,startedAt,people:one("SELECT COUNT(*) n FROM users WHERE active=1").n,inactive:one("SELECT COUNT(*) n FROM users WHERE active=0 AND email NOT LIKE 'erased-%@invalid'").n,temporary:one("SELECT COUNT(*) n FROM users WHERE active=1 AND must_change_password=1").n,sessions:one("SELECT COUNT(DISTINCT user_id) n FROM sessions WHERE expires_at>?",now()).n,failedLogins:one("SELECT COUNT(*) n FROM audit_events WHERE event_type='login_failed' AND created_at>?",new Date(Date.now()-86400000).toISOString()).n,databaseSize:statSync(databasePath).size,lastBackup:backups(),backupFailed:readNote("last-backup.json")?.ok===false,drill:readNote("last-drill.json"),environment,lessons:library.catalog.lessons.length,delivery:delivery.status(),ai:ai.status(),noManager:one("SELECT COUNT(*) n FROM users WHERE active=1 AND manager_id IS NULL").n,noDepartment:one("SELECT COUNT(*) n FROM users WHERE active=1 AND department=''").n,aiReports:all("SELECT f.id,f.text,f.created_at at,shown_name(u.name,u.name_ar,u.name_en) by FROM feedback f JOIN users u ON u.id=f.user_id WHERE f.kind='ai' AND f.status='open' ORDER BY f.created_at DESC LIMIT 20")}}),"admin"],
    ["GET","/api/admin/users",()=>({body:{items:all("SELECT * FROM users WHERE email NOT LIKE 'erased-%@invalid' ORDER BY active DESC,name").map(view)}}),["admin","people"]],
    ["POST","/api/admin/users",async({session,data})=>({status:201,body:await insert(data,session.userId)}),"admin"],
    ["POST","/api/admin/users/import",async({session,data})=>{
      const rows=Array.isArray(data.rows)?data.rows:[];if(!rows.length||rows.length>MAX_IMPORT)reject(400,"INVALID_IMPORT",`Send between 1 and ${MAX_IMPORT} people`,`أرسل من 1 إلى ${MAX_IMPORT} شخصًا`);
      const problems=inspect(rows),bad=new Set(problems.filter(p=>p.level==="error").map(p=>p.row-1)),errors=problems.filter(p=>p.level==="error"),warnings=problems.filter(p=>p.level==="warning");
      // A trial run answers with everything that would happen and writes nothing.
      if(data.dryRun===true)return {body:{dryRun:true,total:rows.length,ready:rows.length-bad.size,errors,warnings}};
      const created=[];for(const [i,row] of rows.entries())if(!bad.has(i))try{created.push({index:i,...await insert(fieldsOf(row),session.userId)});}catch(error){if(!(error instanceof ApiError))throw error;errors.push({row:i+1,email:clean(row.email,254),level:"error",code:error.code,message:error.message,ar:error.ar});}
      // Managers and reviewers may appear later in the same file, so links are made after every account exists.
      for(const item of created){const at=key=>{const wanted=clean(rows[item.index][key],254).toLowerCase();return wanted?one("SELECT id FROM users WHERE email=? AND active=1",wanted)?.id||null:null;},manager=at("manager"),reviewer=at("reviewer");
        run("UPDATE users SET manager_id=?,reviewer_id=? WHERE id=?",manager!==item.user.id?manager:null,reviewer!==item.user.id?reviewer:null,item.user.id);item.user=view(find(item.user.id));}
      return {status:201,body:{created:created.map(({index:_,...x})=>x),errors,warnings}};
    },"admin",{limit:1048576}],
    ["PATCH","/api/admin/users/:id",({session,params,data})=>{
      const current=find(params.id),before=rolesOf(current.id),u=check(data,current),active=typeof data.active==="boolean"?data.active:Boolean(current.active),loses=before.includes("admin")&&current.active&&(!u.roles.includes("admin")||!active);
      if(loses&&current.id===session.userId)reject(400,"OWN_ACCOUNT","Ask another administrator to change your own access","اطلب من مسؤول آخر تغيير صلاحيتك");if(loses&&admins()<=1)reject(400,"LAST_ADMIN","Keep at least one active administrator","أبقِ مسؤول نظام نشطًا واحدًا على الأقل");
      transaction(()=>{
        run("UPDATE users SET name=?,name_ar=?,name_en=?,title=?,role=?,manager_id=?,department=?,stage=?,active=?,updated_at=? WHERE id=?",u.name,u.nameAr,u.nameEn,u.title,legacyRole(u.roles),u.managerId,u.department,u.stage,active?1:0,now(),current.id);setRoles(current.id,u.roles);setPlace(current.id,u);
        if(!active||before.join()!==[...u.roles].sort().join())run("DELETE FROM sessions WHERE user_id=?",current.id);if(!active)release_(current.id);audit(session.userId,"user_updated","user",current.id,{roles:u.roles,active});
      });return {body:{user:view(find(current.id))}};
    },"admin"],
    ["POST","/api/admin/users/:id/reset-password",async({session,params})=>{
      const u=find(params.id);if(!u.active)notFound();if(u.id===session.userId)reject(400,"OWN_ACCOUNT","Change your own password in your profile","غيّر كلمة مرورك من ملفك الشخصي");const password=temporaryPassword(),hash=await hashPassword(password);
      transaction(()=>{run("UPDATE users SET password_hash=?,must_change_password=1,updated_at=? WHERE id=?",hash,now(),u.id);run("DELETE FROM sessions WHERE user_id=?",u.id);audit(session.userId,"password_reset","user",u.id);});return {body:{temporaryPassword:password}};
    },"admin"],
    ["POST","/api/admin/users/:id/sign-out",({session,params})=>{const u=find(params.id);run("DELETE FROM sessions WHERE user_id=?",u.id);audit(session.userId,"sessions_ended","user",u.id);return {body:{ok:true}};},"admin"],
    // For a formal request under privacy rules, for example after somebody left. The person is told about it.
    ["GET","/api/admin/users/:id/export",({session,params})=>{
      const u=find(params.id);audit(session.userId,"personal_data_exported","user",u.id);
      if(u.id!==session.userId)notify(u.id,"feedback","An administrator downloaded a copy of your data","نزّل مسؤول النظام نسخة من بياناتك",{bodyEn:"Ask HR if you do not know why.",bodyAr:"اسأل الموارد البشرية إذا كنت لا تعرف السبب.",link:"/privacy"});return personalData(u);
    },"admin"],
    ["POST","/api/admin/users/:id/erase",({session,params})=>{
      const u=find(params.id);if(u.id===session.userId)reject(400,"OWN_ACCOUNT","You cannot erase your own account","لا يمكنك محو حسابك");if(u.active)reject(400,"STILL_ACTIVE","Deactivate the account first","أوقف الحساب أولًا");
      transaction(()=>{
        for(const [table,column] of PERSONAL)run(`DELETE FROM ${table} WHERE ${column}=?`,u.id);run("UPDATE articles SET author_id=NULL WHERE author_id=?",u.id);
        run("UPDATE users SET email=?,name='Erased account',name_ar='حساب محذوف',name_en='Erased account',password_hash='erased',external_id=NULL,manager_id=NULL,department='',stage='',title='',about='',subdiscipline='',reviewer_id=NULL,acting_id=NULL,acting_until='',topics='[]',visible=0,role='learner',updated_at=? WHERE id=?",`erased-${u.id}@invalid`,now(),u.id);release_(u.id);audit(session.userId,"user_erased","user",u.id);
      });return {body:{ok:true}};
    },"admin"],
    ["GET","/api/admin/audit",({url})=>{
      const before=Number(url.searchParams.get("before"))||Number.MAX_SAFE_INTEGER,type=clean(url.searchParams.get("type"),60);
      return {body:{types:all("SELECT DISTINCT event_type t FROM audit_events ORDER BY t").map(r=>r.t),items:all("SELECT a.id,a.event_type type,a.target_type targetType,a.target_id targetId,a.metadata,a.created_at at,shown_name(u.name,u.name_ar,u.name_en) actor,shown_name(t.name,t.name_ar,t.name_en) target FROM audit_events a LEFT JOIN users u ON u.id=a.actor_id LEFT JOIN users t ON a.target_type='user' AND t.id=a.target_id WHERE a.id<? AND (?='' OR a.event_type=?) ORDER BY a.id DESC LIMIT 100",before,type,type).map(e=>({...e,metadata:parse(e.metadata,{})}))}};
    },"admin"],
    ["GET","/api/admin/audit/export",({session})=>{audit(session.userId,"audit_exported","audit");return {file:`kad-elevate-audit-${now().slice(0,10)}.csv`,type:"text/csv; charset=utf-8",raw:Buffer.from(toCsv([["id","time","actor","event","target type","target","details"],...all("SELECT a.*,shown_name(u.name,u.name_ar,u.name_en) actor FROM audit_events a LEFT JOIN users u ON u.id=a.actor_id ORDER BY a.id DESC LIMIT 50000").map(e=>[e.id,e.created_at,e.actor||"",e.event_type,e.target_type,e.target_id||"",e.metadata])]))};},"admin"],
    ["GET","/api/settings/:key",({session,params})=>{if(!settings.keys.includes(params.key))notFound();if(["features","ai","retention"].includes(params.key)&&!session.can("admin"))reject(403,"FORBIDDEN","Your role does not allow this","دورك لا يسمح بهذا");return {body:{value:settings.read(params.key)}};},["company","admin"]],
    ["PUT","/api/settings/:key",({session,params,data})=>{if(!settings.keys.includes(params.key))notFound();if(["features","ai","retention"].includes(params.key)&&!session.can("admin"))reject(403,"FORBIDDEN","Your role does not allow this","دورك لا يسمح بهذا");const out=delivery.status();if(params.key==="features"&&((data.value?.mail===true&&!out.mail)||(data.value?.teams===true&&!out.teams)))reject(400,"DELIVERY_NOT_CONFIGURED","Set the address for messages on the server first","اضبط عنوان الرسائل على الخادم أولًا");if(params.key==="features"&&data.value?.ai===true&&!ai.configured)reject(400,"AI_NOT_CONFIGURED","Set the provider and its key on the server first","اضبط المزود ومفتاحه على الخادم أولًا");const value=settings.write(params.key,data.value,session.userId);if(params.key==="tests")completion.refreshAll();return {body:{value}};},["company","admin"],{limit:1048576}],
    ["POST","/api/admin/delivery/test",async({session})=>{if(!delivery.status().mail)reject(400,"DELIVERY_NOT_CONFIGURED","Set the address for messages on the server first","اضبط عنوان الرسائل على الخادم أولًا");try{await delivery.test(session.userId);}catch(error){reject(502,"DELIVERY_FAILED",`The message could not be sent: ${String(error.code||"error").slice(0,60)}`,`تعذر إرسال الرسالة: ${String(error.code||"error").slice(0,60)}`);}audit(session.userId,"delivery_tested","system");return {body:{ok:true}};},"admin"],
    ["POST","/api/admin/ai-reports/:id/close",({session,params})=>{if(!run("UPDATE feedback SET status='closed',closed_by=?,closed_at=? WHERE id=? AND kind='ai' AND status='open'",session.userId,now(),params.id).changes)notFound();return {body:{ok:true}};},"admin"]
  ];
}
