// A private address that Outlook, Google Calendar or a phone reads by itself. Off until an administrator allows it.
// Whoever holds the address sees titles and dates, so it can be replaced or removed at any time.
import {calendarFile} from "../../src/core/calendar.mjs";
import {now} from "../db.mjs";
import {reject} from "../lib/http.mjs";
import {sha256,token} from "../security.mjs";
const DAY=86400000,WINDOW=15*60000,WRONG=40;

export default function calendar({one,all,run,audit,library,limiter,address,settings}){
  const link=userId=>{const row=one("SELECT created_at,last_used_at FROM calendar_links WHERE user_id=?",userId);return {active:Boolean(row),createdAt:row?.created_at||null,lastUsedAt:row?.last_used_at||null};};
  function events(user){
    const arabic=(one("SELECT language FROM preferences WHERE user_id=?",user.id)?.language||"ar")==="ar",since=new Date(Date.now()-30*DAY).toISOString(),T=(en,ar)=>arabic?ar:en;
    return [
      ...all("SELECT id,unit_id,due_at FROM assignments WHERE user_id=? AND status='assigned' AND released_at IS NOT NULL AND due_at IS NOT NULL",user.id).map(a=>({id:a.id,day:a.due_at,title:`${T("Learning, due","تعلم، موعد التسليم")}: ${library.title(a.unit_id)[arabic?"ar":"en"]}`})),
      ...(settings.feature("workshops")?all("SELECT w.* FROM workshops w JOIN workshop_registrations r ON r.workshop_id=w.id WHERE r.user_id=? AND w.cancelled=0 AND w.at>?",user.id,since).map(w=>({id:w.id,utc:true,start:new Date(w.at),minutes:w.minutes,title:w.title,place:w.place})):[]),
      ...(settings.feature("mentoring")?all("SELECT s.id,s.at,s.topic FROM mentor_sessions s JOIN mentorships m ON m.id=s.mentorship_id WHERE (m.mentee_id=? OR m.mentor_id=?) AND s.at>?",user.id,user.id,since).map(s=>({id:s.id,utc:true,start:new Date(s.at),minutes:45,title:`${T("Mentoring","إرشاد")}: ${s.topic}`})):[])
    ];
  }
  const feature={feature:"calendar"};
  return [
    ["GET","/api/calendar/link",({session})=>({body:link(session.userId)}),null,feature],
    ["POST","/api/calendar/link",({session})=>{
      // Only a fingerprint is stored. The address itself is shown once.
      const key=token(32);run("INSERT INTO calendar_links(user_id,token_hash,created_at) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET token_hash=excluded.token_hash,created_at=excluded.created_at,last_used_at=NULL",session.userId,sha256(key),now());
      audit(session.userId,"calendar_link_created","user",session.userId);return {status:201,body:{path:`/api/calendar/learning.ics?key=${key}`}};
    },null,feature],
    ["DELETE","/api/calendar/link",({session})=>{run("DELETE FROM calendar_links WHERE user_id=?",session.userId);audit(session.userId,"calendar_link_removed","user",session.userId);return {body:{ok:true}};},null,feature],
    ["GET","/api/calendar/learning.ics",({req,url})=>{
      const limit=`calendar:${address(req)}`,unknown=()=>reject(404,"NOT_FOUND","This calendar address is not valid","عنوان التقويم غير صالح");if(!settings.feature("calendar"))unknown();
      if(limiter.blocked(limit,WRONG))reject(429,"RATE_LIMIT","Too many attempts. Try again in 15 minutes","محاولات كثيرة. حاول مرة أخرى بعد 15 دقيقة");
      const hash=sha256(String(url.searchParams.get("key")||"").slice(0,100)),user=one("SELECT u.* FROM calendar_links c JOIN users u ON u.id=c.user_id WHERE c.token_hash=? AND u.active=1",hash);if(!user){limiter.hit(limit,WINDOW);unknown();}
      run("UPDATE calendar_links SET last_used_at=? WHERE user_id=?",now(),user.id);return {file:"learning.ics",type:"text/calendar; charset=utf-8",raw:Buffer.from(calendarFile(events(user)))};
    },null,{public:true}]
  ];
}
