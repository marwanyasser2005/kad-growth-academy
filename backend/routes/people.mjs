import {now} from "../db.mjs";
import {clean,parse,strings} from "../lib/http.mjs";
export default function people({all,run,audit,settings,nameOf}){
  const topics=value=>strings(value,6,60).filter(s=>settings.skillIds.has(s));
  return [
    ["GET","/api/profile",({session})=>({body:{title:session.user.title,about:session.user.about,skills:parse(session.user.topics,[]),visible:Boolean(session.user.visible),manager:session.user.manager_id?nameOf(session.user.manager_id):"",sso:Boolean(session.user.external_id)}})],
    ["PUT","/api/profile",({session,data})=>{
      run("UPDATE users SET title=?,about=?,topics=?,visible=?,updated_at=? WHERE id=?",clean(data.title,120),clean(data.about,500),JSON.stringify(topics(data.skills)),data.visible===true?1:0,now(),session.userId);
      audit(session.userId,"profile_updated","user",session.userId,{visible:data.visible===true});return {body:{ok:true}};
    }],
    // Only people who switched this on appear, and only with what they wrote for it.
    ["GET","/api/people",()=>({body:{items:all("SELECT id,name,email,title,about,topics,department FROM users WHERE active=1 AND visible=1 ORDER BY name").map(u=>({id:u.id,name:u.name,email:u.email,title:u.title,about:u.about,department:u.department,skills:parse(u.topics,[])}))}}),null,{feature:"directory"}]
  ];
}
