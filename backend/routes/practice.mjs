// Results of case studies and leadership units in Team mode. The server scores a path itself. Written answers stay with
// the person and are never sent here.
import {id,now} from "../db.mjs";
import {clean,isObject,reject} from "../lib/http.mjs";
import {splitRef} from "../lib/items.mjs";
export default function practice({one,run,transaction,audit,items,library}){
  return [["POST","/api/practice",({session,data})=>{
    const unit=clean(data.ref,140),{kind,ref}=splitRef(unit);if(!["case","lead"].includes(kind)||!items.assignable(unit))reject(404,"ITEM_NOT_FOUND","This content does not exist","هذا المحتوى غير موجود");
    let result;const path=(Array.isArray(data.path)?data.path:[]).slice(0,30).map(Number);
    if(kind==="case"){result=items.score(ref,path);if(!result)reject(400,"INCOMPLETE","The case is not finished","الحالة غير مكتملة");}
    else{const unitOf=items.unit(ref.split(".")[1]),grade=library.grade(unitOf.check.map(q=>q.id),isObject(data.answers)?data.answers:{});if(data.complete!==true)reject(400,"INCOMPLETE","The unit is not finished","الوحدة غير مكتملة");result={points:grade.correct,max:grade.total};}
    const request=clean(data.requestId,80)||null,again=request&&one("SELECT id FROM practice_runs WHERE user_id=? AND request_id=?",session.userId,request);
    if(!again)transaction(()=>{run("INSERT INTO practice_runs(id,user_id,ref,revision,points,max,path,request_id,created_at) VALUES(?,?,?,?,?,?,?,?,?)",id("run"),session.userId,unit,items.byUnit(unit).revision,result.points,result.max,JSON.stringify(path),request,now());run("UPDATE assignments SET status='completed' WHERE user_id=? AND unit_id=? AND status='assigned'",session.userId,unit);audit(session.userId,"practice_finished",kind,ref,{points:result.points});});
    return {status:201,body:{points:result.points,max:result.max}};
  }]];
}
