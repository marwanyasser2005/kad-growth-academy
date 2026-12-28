import {id,now} from "../db.mjs";
import {clean,reject} from "../lib/http.mjs";
import {SESSION_HOURS} from "../api.mjs";
import {hashPassword,parseCookies,passwordProblem,sha256,token,verifyPassword} from "../security.mjs";
import {personName} from "../lib/language.mjs";
import {namesOf} from "../../src/core/names.mjs";
const WINDOW=15*60000,ACCOUNT_FAILURES=8,ADDRESS_FAILURES=100,RECOVERY_REQUESTS=3,RECOVERY_MINUTES=30;

// Both spellings, and which of them the person still has to write.
export const accountNames=row=>{const {ar,en}=namesOf({name:row.name,ar:row.name_ar,en:row.name_en});return {ar,en};};
export const userView=(row,roles)=>({id:row.id,email:row.email,name:personName(row),names:accountNames(row),title:row.title||"",roles:["employee",...roles.filter(r=>r!=="employee")],department:row.department||"",stage:row.stage||"",mustChangePassword:Boolean(row.must_change_password)});
export default function auth({one,run,transaction,audit,limiter,cookie,address,rolesOf,csrfFor,oidc,delivery,log,release,environment}){
  // Compared against when the email is unknown, so the response time does not reveal which accounts exist.
  const decoy=hashPassword(token(24));
  const tooMany=()=>reject(429,"RATE_LIMIT","Too many attempts. Try again in 15 minutes","محاولات كثيرة. حاول مرة أخرى بعد 15 دقيقة");
  function openSession(req,user){
    const raw=token(32),created=now(),expires=new Date(Date.now()+SESSION_HOURS*3600000).toISOString();
    run("INSERT INTO sessions(id_hash,user_id,csrf_hash,created_at,last_seen_at,expires_at,user_agent,ip) VALUES(?,?,'',?,?,?,?,?)",sha256(raw),user.id,created,created,expires,clean(req.headers["user-agent"],300),address(req));
    run("UPDATE users SET last_login_at=? WHERE id=?",created,user.id);return raw;
  }
  const signedIn=(raw,user)=>({body:{user:userView(user,rolesOf(user.id)),csrfToken:csrfFor(raw)},headers:{"Set-Cookie":cookie(raw,SESSION_HOURS*3600)}});
  return [
    ["GET","/api/health",()=>{one("SELECT 1");return {body:{status:"ok",release,mode:"team",...(environment&&environment!=="production"?{environment}:{}),time:now(),sso:oidc?{label:oidc.label}:null,recovery:delivery.ready()}};},null,{public:true}],
    ["POST","/api/auth/login",async({req,data})=>{
      const ip=address(req),email=clean(data.email,254).toLowerCase(),password=typeof data.password==="string"?data.password.slice(0,256):"",accountKey=`login:${ip}:${email}`,addressKey=`login:${ip}`;
      if(limiter.blocked(accountKey,ACCOUNT_FAILURES)||limiter.blocked(addressKey,ADDRESS_FAILURES))tooMany();
      const user=one("SELECT * FROM users WHERE email=?",email),matches=await verifyPassword(password,user?.active&&user.password_hash.startsWith("scrypt$")?user.password_hash:await decoy);
      if(!user||!user.active||!matches){limiter.hit(accountKey,WINDOW);limiter.hit(addressKey,WINDOW);audit(user?.id||null,"login_failed","session",null,{ip});reject(401,"INVALID_CREDENTIALS","Email or password is incorrect","البريد أو كلمة المرور غير صحيحة");}
      limiter.clear(accountKey);const raw=openSession(req,user);audit(user.id,"login_success","session");return signedIn(raw,user);
    },null,{public:true}],
    // Works only when the company sends emails. The answer is always the same, so nobody learns which addresses have an account.
    ["POST","/api/auth/recover",({req,data})=>{
      if(!delivery.ready())reject(404,"NOT_AVAILABLE","Ask your administrator for a new password","اطلب كلمة مرور جديدة من مسؤول النظام");
      const ip=address(req),email=clean(data.email,254).toLowerCase(),addressKey=`recover:${ip}`,accountKey=`recover:${email}`;if(limiter.blocked(addressKey,20))tooMany();limiter.hit(addressKey,WINDOW);
      const user=limiter.blocked(accountKey,RECOVERY_REQUESTS)?null:one("SELECT id FROM users WHERE email=? AND active=1",email);limiter.hit(accountKey,WINDOW);
      if(user){
        const key=token(32);transaction(()=>{run("DELETE FROM password_resets WHERE user_id=?",user.id);run("INSERT INTO password_resets(token_hash,user_id,created_at,expires_at) VALUES(?,?,?,?)",sha256(key),user.id,now(),new Date(Date.now()+RECOVERY_MINUTES*60000).toISOString());audit(user.id,"password_link_sent","user",user.id);});
        delivery.direct(user.id,{always:true,titleEn:"Choose a new password",titleAr:"اختر كلمة مرور جديدة",bodyEn:`Somebody asked for a new password for your account. The link works once, for ${RECOVERY_MINUTES} minutes. If it was not you, ignore this message: your password stays the same.`,bodyAr:`طلب شخص ما كلمة مرور جديدة لحسابك. يعمل الرابط مرة واحدة لمدة ${RECOVERY_MINUTES} دقيقة. إذا لم تطلبها فتجاهل الرسالة، وتبقى كلمة مرورك كما هي.`,link:`/signin?reset=${key}`}).catch(log);
      }
      return {body:{ok:true}};
    },null,{public:true}],
    ["POST","/api/auth/reset",async({req,data})=>{
      const limit=`reset:${address(req)}`;if(limiter.blocked(limit,20))tooMany();
      const hash=sha256(String(data.token||"").slice(0,100)),user=one("SELECT u.* FROM password_resets p JOIN users u ON u.id=p.user_id WHERE p.token_hash=? AND p.expires_at>? AND u.active=1",hash,now());
      if(!user){limiter.hit(limit,WINDOW);reject(400,"LINK_EXPIRED","This link was used already or is too old. Ask for a new one","استُخدم هذا الرابط من قبل أو انتهت مدته. اطلب رابطًا جديدًا");}
      const problem=passwordProblem(data.next,[user.email.split("@")[0],user.name,user.name_en]);if(problem)reject(400,"WEAK_PASSWORD",problem.en,problem.ar);const secret=await hashPassword(data.next);
      transaction(()=>{
        if(!run("DELETE FROM password_resets WHERE token_hash=?",hash).changes)reject(400,"LINK_EXPIRED","This link was used already","استُخدم هذا الرابط من قبل");
        run("UPDATE users SET password_hash=?,must_change_password=0,updated_at=? WHERE id=?",secret,now(),user.id);run("DELETE FROM sessions WHERE user_id=?",user.id);audit(user.id,"password_changed","user",user.id,{link:true});
      });
      delivery.direct(user.id,{always:true,titleEn:"Your password was changed",titleAr:"تم تغيير كلمة مرورك",bodyEn:"If it was not you, tell your administrator now.",bodyAr:"إذا لم تكن أنت فأخبر مسؤول النظام الآن.",link:"/signin"}).catch(log);return {body:{ok:true}};
    },null,{public:true}],
    ["POST","/api/auth/logout",({session})=>{run("DELETE FROM sessions WHERE id_hash=?",session.hash);audit(session.userId,"logout","session");return {body:{ok:true},headers:{"Set-Cookie":cookie("",0)}};},null,{early:true}],
    ["POST","/api/auth/password",async({req,session,data})=>{
      const key=`password:${session.userId}`;if(limiter.blocked(key,ACCOUNT_FAILURES))tooMany();
      if(!await verifyPassword(String(data.current||""),session.user.password_hash)){limiter.hit(key,WINDOW);reject(400,"WRONG_PASSWORD","The current password is not correct","كلمة المرور الحالية غير صحيحة");}
      const problem=passwordProblem(data.next,[session.user.email.split("@")[0],session.user.name,session.user.name_en]);if(problem)reject(400,"WEAK_PASSWORD",problem.en,problem.ar);
      if(await verifyPassword(data.next,session.user.password_hash))reject(400,"SAME_PASSWORD","Choose a password that you have not used here","اختر كلمة مرور لم تستخدمها هنا");
      const hash=await hashPassword(data.next);let raw;
      // Every session ends, also this one. A new one starts, so a stolen cookie becomes useless.
      transaction(()=>{run("UPDATE users SET password_hash=?,must_change_password=0,updated_at=? WHERE id=?",hash,now(),session.userId);run("DELETE FROM sessions WHERE user_id=?",session.userId);raw=openSession(req,session.user);audit(session.userId,"password_changed","user",session.userId);});
      limiter.clear(key);return {body:{ok:true,csrfToken:csrfFor(raw)},headers:{"Set-Cookie":cookie(raw,SESSION_HOURS*3600)}};
    },null,{early:true}],
    ...(oidc?[
      ["GET","/api/auth/sso/start",async()=>{const {url,flow}=await oidc.start();return {status:302,headers:{Location:url,"Set-Cookie":cookie(flow,600,"kad_sso")},body:{ok:true}};},null,{public:true}],
      ["GET","/api/auth/sso/callback",async({req,url})=>{
        const ip=address(req);if(limiter.blocked(`login:${ip}`,ADDRESS_FAILURES))tooMany();
        const home=(path,...cookies)=>({status:302,headers:{Location:path,"Set-Cookie":[cookie("",0,"kad_sso"),...cookies]},body:{ok:true}});
        let claims;try{claims=await oidc.finish(parseCookies(req.headers.cookie).kad_sso,url);}catch(error){limiter.hit(`login:${ip}`,WINDOW);audit(null,"sso_failed","session",null,{reason:String(error.code||error.name||"error").slice(0,80)});return home("/#/signin?sso=failed");}
        // Only accounts that HR or an administrator created may enter. The first sign-in links the account by email.
        const external=`${claims.iss}|${claims.sub}`,email=clean(claims.email||claims.preferred_username,254).toLowerCase();
        let user=one("SELECT * FROM users WHERE external_id=? AND active=1",external);
        if(!user&&email&&claims.email_verified!==false){user=one("SELECT * FROM users WHERE email=? AND active=1 AND external_id IS NULL",email);if(user)run("UPDATE users SET external_id=?,must_change_password=0,updated_at=? WHERE id=?",external,now(),user.id);}
        if(!user){audit(null,"sso_unknown","session",null,{});return home("/#/signin?sso=unknown");}
        const raw=openSession(req,user);audit(user.id,"login_success","session",null,{sso:true});return home("/#/",cookie(raw,SESSION_HOURS*3600));
      },null,{public:true}]
    ]:[])
  ];
}
