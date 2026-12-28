import {now} from "../db.mjs";
import {clean,parse,reject,strings} from "../lib/http.mjs";
import {nameProblem,tidyName} from "../../src/core/names.mjs";
import {accountNames} from "./auth.mjs";
export default function people({all,run,audit,settings,nameOf}){
  const topics=value=>strings(value,6,60).filter(s=>settings.skillIds.has(s));
  return [
    ["GET","/api/profile",({session})=>({body:{title:session.user.title,about:session.user.about,skills:parse(session.user.topics,[]),visible:Boolean(session.user.visible),manager:session.user.manager_id?nameOf(session.user.manager_id):"",sso:Boolean(session.user.external_id)}})],
    ["PUT","/api/profile",({session,data})=>{
      run("UPDATE users SET title=?,about=?,topics=?,visible=?,updated_at=? WHERE id=?",clean(data.title,120),clean(data.about,500),JSON.stringify(topics(data.skills)),data.visible===true?1:0,now(),session.userId);
      audit(session.userId,"profile_updated","user",session.userId,{visible:data.visible===true});return {body:{ok:true}};
    }],
    // The account belongs to the company, so a person adds the spelling that is missing and an administrator corrects one.
    ["PUT","/api/profile/names",({session,data})=>{
      const known=accountNames(session.user),next={...known};
      for(const [l,en,ar] of [["ar","Write your Arabic name in Arabic letters","اكتب اسمك العربي بحروف عربية"],["en","Write your English name in English letters","اكتب اسمك الإنجليزي بحروف إنجليزية"]]){const value=tidyName(data[l]);if(known[l]||!value)continue;if(nameProblem(value,l))reject(400,"INVALID_NAME",en,ar,{language:l});next[l]=value;}
      if(next.ar!==known.ar||next.en!==known.en){run("UPDATE users SET name_ar=?,name_en=?,updated_at=? WHERE id=?",next.ar,next.en,now(),session.userId);audit(session.userId,"name_added","user",session.userId,{languages:["ar","en"].filter(l=>next[l]!==known[l])});}
      return {body:{names:next}};
    }],
    // Only people who switched this on appear, and only with what they wrote for it.
    ["GET","/api/people",()=>({body:{items:all("SELECT id,shown_name(name,name_ar,name_en) name,email,title,about,topics,department FROM users WHERE active=1 AND visible=1 ORDER BY name").map(u=>({id:u.id,name:u.name,email:u.email,title:u.title,about:u.about,department:u.department,skills:parse(u.topics,[])}))}}),null,{feature:"directory"}]
  ];
}
