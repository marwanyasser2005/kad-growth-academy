import {staffDirectory} from "./lib/staff.mjs";
// The API of Team mode: sessions, permissions and the routes of every area.
import {PERMISSIONS,permissionsOf} from "./lib/roles.mjs";
import {createLibrary} from "./lib/library.mjs";
import {createSettings} from "./lib/settings.mjs";
import {ApiError,readBody,reject} from "./lib/http.mjs";
import {now,id} from "./db.mjs";
import {createLimiter,csrfFor,parseCookies,safeEqual,sha256} from "./security.mjs";
import {createAi} from "./lib/ai.mjs";
import {createDelivery} from "./lib/delivery.mjs";
import {createDocuments} from "./lib/documents.mjs";
import {createCompletion} from "./lib/completion.mjs";
import {createGaps} from "./lib/gaps.mjs";
import {bothNames,inLanguage,personName} from "./lib/language.mjs";
import {createItems} from "./lib/items.mjs";
import {createApprovals} from "./lib/approvals.mjs";
import {createAssignments} from "./lib/assignments.mjs";
import approvalRoutes from "./routes/approvals.mjs";
import insightRoutes from "./routes/insights.mjs";
import pilotRoutes from "./routes/pilots.mjs";
import practiceRoutes from "./routes/practice.mjs";
import calendarRoutes from "./routes/calendar.mjs";
import authRoutes from "./routes/auth.mjs";
import learningRoutes from "./routes/learning.mjs";
import peopleRoutes from "./routes/people.mjs";
import teamRoutes from "./routes/team.mjs";
import growthRoutes from "./routes/growth.mjs";
import videoRoutes from "./routes/videos.mjs";
import mentorRoutes from "./routes/mentor.mjs";
import workshopRoutes from "./routes/workshops.mjs";
import knowledgeRoutes from "./routes/knowledge.mjs";
import documentRoutes from "./routes/documents.mjs";
import ideaRoutes from "./routes/ideas.mjs";
import analyticsRoutes from "./routes/analytics.mjs";
import studioRoutes from "./routes/studio.mjs";
import adminRoutes from "./routes/admin.mjs";
import aiRoutes from "./routes/ai.mjs";

export {ApiError};
export const RELEASE="5.0",SESSION_HOURS=8,IDLE_MINUTES=30;

export function createApi(database,{secureCookie=false,origin="",trustProxy=false,ai:aiConfig,oidc=null,delivery:deliveryConfig,deliveryDelay,environment="",log=()=>{}}={}){
  const {one,all,run,transaction,audit}=database,limiter=createLimiter(),library=createLibrary(database),settings=createSettings(database,library);
  const cookie=(value,maxAge,name="kad_session")=>`${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=${name==="kad_session"?"Strict":"Lax"}; Max-Age=${maxAge}${secureCookie?"; Secure":""}`;
  const address=req=>{
    if(trustProxy){const forwarded=String(req.headers["x-forwarded-for"]||"").split(",").map(x=>x.trim()).filter(Boolean).at(-1);if(forwarded)return forwarded;}
    return req.socket.remoteAddress||"unknown";
  };
  const originAllowed=req=>{const sent=req.headers.origin;return !sent||sent===(origin||`${secureCookie?"https":"http"}://${req.headers.host}`);};
  const rolesOf=userId=>all("SELECT role FROM user_roles WHERE user_id=? UNION SELECT role FROM user_more_roles WHERE user_id=? ORDER BY role",userId,userId).map(r=>r.role);
  function currentSession(req){
    const raw=parseCookies(req.headers.cookie).kad_session;if(!raw)return null;
    const hash=sha256(raw),row=one("SELECT s.id_hash,s.last_seen_at,u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.id_hash=? AND s.expires_at>?",hash,now());
    if(!row||!row.active)return null;
    if(Date.now()-Date.parse(row.last_seen_at)>IDLE_MINUTES*60000){run("DELETE FROM sessions WHERE id_hash=?",hash);return null;}
    // Writing once a minute is precise enough for the idle limit and keeps reads cheap.
    if(Date.now()-Date.parse(row.last_seen_at)>60000)run("UPDATE sessions SET last_seen_at=? WHERE id_hash=?",now(),hash);
    const roles=rolesOf(row.id),permissions=permissionsOf(roles);
    return {user:row,names:bothNames(row),userId:row.id,roles,permissions,raw,hash,can:permission=>permissions.includes(permission)};
  }
  const delivery=createDelivery({...database,settings,config:deliveryConfig,log,...(deliveryDelay===undefined?{}:{delay:deliveryDelay})});
  // A notice inside the academy, in both languages. The delivery queue decides whether an email follows.
  function notify(userId,kind,en,ar,{bodyEn="",bodyAr="",link="/"}={}){
    if(!userId)return;const key=id("notice");run("INSERT INTO notifications(id,user_id,kind,title_en,title_ar,body_en,body_ar,link,created_at) VALUES(?,?,?,?,?,?,?,?,?)",key,userId,kind,en,ar,bodyEn.slice(0,300),bodyAr.slice(0,300),link,now());delivery.notice(userId,kind,key);
  }
  const usersWith=permission=>{const roles=Object.keys(PERMISSIONS).filter(r=>PERMISSIONS[r].includes(permission));return roles.length?all(`SELECT DISTINCT u.id FROM users u JOIN (SELECT user_id,role FROM user_roles UNION SELECT user_id,role FROM user_more_roles) r ON r.user_id=u.id WHERE u.active=1 AND r.role IN (${roles.map(()=>"?").join(",")})`,...roles).map(r=>r.id):[];};
  // People whose learning someone may see: HR everybody, a head the department, a manager the direct reports.
  // Somebody can lead more than one department, for example a combined one.
  const leads=session=>session.can("department")?[...new Set([session.user.department,...all("SELECT department FROM user_departments WHERE user_id=?",session.userId).map(d=>d.department)])].filter(Boolean):[];
  function scopeSql(session){
    if(session.can("people"))return ["1=1",[]];const departments=leads(session);if(!session.can("team"))return ["0=1",[]];
    return departments.length?[`(u.manager_id=? OR (u.department IN (${departments.map(()=>"?").join(",")}) AND u.id<>?))`,[session.userId,...departments,session.userId]]:["u.manager_id=?",[session.userId]];
  }
  // A technical reviewer, or the person who stands in until a day, sees the work that was shared for review and nothing else.
  const REVIEWS="(u.reviewer_id=? OR (u.acting_id=? AND (u.acting_until='' OR u.acting_until>=?)))",reviewArgs=session=>[session.userId,session.userId,now().slice(0,10)];
  const reviewed=session=>{const people=new Map(scoped(session).map(p=>[p.id,p]));for(const p of all(`SELECT u.* FROM users u WHERE u.active=1 AND u.id<>? AND ${REVIEWS} ORDER BY u.name`,session.userId,...reviewArgs(session)))people.set(p.id,p);return [...people.values()];};
  const requireReviewed=(session,userId)=>one(`SELECT u.* FROM users u WHERE u.active=1 AND u.id=? AND u.id<>? AND ${REVIEWS}`,String(userId||""),session.userId,...reviewArgs(session))||requirePerson(session,userId);
  // Everybody who should hear that work waits: the reviewer, a stand-in, and the manager.
  const reviewersOf=user=>[...new Set([user.reviewer_id,user.acting_id&&(!user.acting_until||user.acting_until>=now().slice(0,10))?user.acting_id:null,user.manager_id])].filter(x=>x&&x!==user.id);
  const scoped=session=>{const [where,args]=scopeSql(session);return all(`SELECT u.* FROM users u WHERE u.active=1 AND ${where} ORDER BY u.name`,...args);};
  function requirePerson(session,userId){const [where,args]=scopeSql(session),row=one(`SELECT u.* FROM users u WHERE u.active=1 AND u.id=? AND ${where}`,String(userId||""),...args);if(!row)reject(404,"PERSON_NOT_FOUND","This person is not in your team","هذا الشخص ليس ضمن فريقك");return row;}
  const personView=row=>({id:row.id,name:personName(row),title:row.title||"",department:row.department||"",stage:row.stage||""});
  const nameOf=userId=>userId?one("SELECT shown_name(name,name_ar,name_en) name FROM users WHERE id=?",userId)?.name||"—":"—";

  const ai=createAi({...database,settings,config:aiConfig,log}),documents=createDocuments({...database,settings,ai,log});
  const completion=createCompletion(database,{library,settings}),gaps=createGaps(database,{library,settings});
  const items=createItems(library),approvals=createApprovals(database,{items,library}),assignments=createAssignments(database,{items,approvals,notify});
  const staff=staffDirectory({...database,library});
  const context={staff,...database,library,settings,completion,gaps,items,approvals,assignments,delivery,limiter,cookie,address,rolesOf,notify,usersWith,scopeSql,scoped,requirePerson,reviewed,requireReviewed,reviewersOf,isReviewer:userId=>Boolean(one(`SELECT 1 ok FROM users u WHERE u.active=1 AND ${REVIEWS}`,userId,userId,now().slice(0,10))),leads,personView,nameOf,ai,documents,oidc,origin,environment,secureCookie,log,csrfFor,release:RELEASE,startedAt:now()};
  // [method, path pattern, handler, permission or null, options]. ":name" matches one path segment.
  const routes=[authRoutes,learningRoutes,calendarRoutes,peopleRoutes,teamRoutes,growthRoutes,workshopRoutes,videoRoutes,mentorRoutes,knowledgeRoutes,documentRoutes,ideaRoutes,analyticsRoutes,studioRoutes,approvalRoutes,practiceRoutes,insightRoutes,pilotRoutes,adminRoutes,aiRoutes].flatMap(make=>make(context)).concat(staff.routes)
    .map(([method,pattern,handler,permission=null,options={}])=>({method,pattern,handler,permission,options,regex:new RegExp(`^${pattern.replace(/:(\w+)/g,"(?<$1>[^/]+)")}$`)}));

  const handle=(req,url)=>{const arabic=/^ar\b/i.test(String(req.headers["accept-language"]||""));return inLanguage(arabic?"ar":"en",()=>answer(req,url,arabic));};
  async function answer(req,url,arabic){
    const method=req.method||"GET",path=url.pathname;
    try{
      if(!["GET","HEAD"].includes(method)&&!originAllowed(req))reject(403,"ORIGIN","This request came from another site","جاء هذا الطلب من موقع آخر");
      const matches=routes.map(route=>({route,match:route.regex.exec(path)})).filter(item=>item.match);
      if(!matches.length)reject(404,"NOT_FOUND","API route not found","المسار غير موجود");
      const found=matches.find(item=>item.route.method===method);if(!found)reject(405,"METHOD","Method not allowed","الطريقة غير مسموحة");
      const {route,match}=found,params={};for(const [key,value] of Object.entries(match.groups||{})){try{params[key]=decodeURIComponent(value);}catch{reject(400,"INVALID_PATH","Invalid path","مسار غير صالح");}}
      const body=()=>method==="GET"||method==="HEAD"||method==="DELETE"?{}:readBody(req,route.options.limit);
      if(route.options.public)return await route.handler({req,url,params,arabic,data:await body(),session:route.options.maybe?currentSession(req):null});
      const session=currentSession(req);if(!session)reject(401,"AUTH_REQUIRED","Sign in first","سجّل الدخول أولًا");
      if(method!=="GET"&&method!=="HEAD"&&!safeEqual(req.headers["x-csrf-token"]||"",csrfFor(session.raw)))reject(403,"CSRF","The page is out of date. Reload it","الصفحة قديمة. أعد تحميلها");
      if(session.user.must_change_password&&!route.options.early)reject(403,"PASSWORD_CHANGE_REQUIRED","Change the temporary password first","غيّر كلمة المرور المؤقتة أولًا");
      if(route.permission&&![].concat(route.permission).some(p=>session.can(p)))reject(403,"FORBIDDEN","Your role does not allow this","دورك لا يسمح بهذا");
      if(route.options.feature&&!settings.feature(route.options.feature))reject(404,"FEATURE_OFF","This feature is switched off","هذه الميزة متوقفة");
      if(staff.enabled&&/^\/api\/(progress|quizzes|tests|certificates|content\/lessons)(\/|$)/.test(path)){
        session.pathway=await staff.info(session);
        if(params.id&&!path.startsWith("/api/tests"))staff.guard(session,[params.id]);
      }
      return await route.handler({req,url,params,arabic,session,data:await body()});
    }catch(error){if(error instanceof ApiError&&arabic)error.message=error.ar;throw error;}
  }
  let cleaned="";
  function housekeeping(){
    limiter.prune();run("DELETE FROM sessions WHERE expires_at<=? OR last_seen_at<=?",now(),new Date(Date.now()-IDLE_MINUTES*60000).toISOString());run("DELETE FROM password_resets WHERE expires_at<=?",now());
    // Old entries go once a day, by the periods that the company set.
    const day=now().slice(0,10);if(day===cleaned)return;cleaned=day;
    assignments.release();delivery.remind(items.title);delivery.tidy();
    const keep=settings.read("retention"),before=days=>new Date(Date.now()-days*86400000).toISOString(),gone={notifications:run("DELETE FROM notifications WHERE read_at IS NOT NULL AND read_at<?",before(keep.notifications)).changes};
    if(keep.audit)gone.audit=run("DELETE FROM audit_events WHERE created_at<?",before(keep.audit)).changes;if(keep.aiUsage)gone.aiUsage=run("DELETE FROM ai_usage WHERE created_at<?",before(keep.aiUsage)).changes;
    if(gone.audit||gone.aiUsage)audit(null,"retention_applied","setting","retention",gone);
  }
  return {currentSession,handle,housekeeping,deliver:delivery.flush,context,routes};
}
