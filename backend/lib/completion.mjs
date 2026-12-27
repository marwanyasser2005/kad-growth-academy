// Marks a lesson as complete when all three parts are there. A completed lesson stays complete, also when the
// company raises the pass mark later.
import {now} from "../db.mjs";
import {unitComplete} from "../../src/core/engine.mjs";
export function createCompletion({one,all,run},{library,settings}){
  const passMark=unit=>library.lesson(unit)?.pass||settings.read("tests").pass;
  function refresh(userId,unit){
    const row=one("SELECT read_confirmed,application,best_score,completed_at FROM unit_progress WHERE user_id=? AND unit_id=?",userId,unit);if(!row)return;
    if(!row.completed_at&&!unitComplete({readConfirmed:Boolean(row.read_confirmed),application:row.application,bestScore:row.best_score},passMark(unit)))return;
    if(!row.completed_at)run("UPDATE unit_progress SET completed_at=?,updated_at=? WHERE user_id=? AND unit_id=?",now(),now(),userId,unit);
    run("UPDATE assignments SET status='completed' WHERE user_id=? AND unit_id=? AND status='assigned'",userId,unit);
  }
  // After a lower pass mark some lessons are complete without another attempt.
  const refreshAll=()=>{for(const r of all("SELECT user_id,unit_id FROM unit_progress WHERE completed_at IS NULL AND read_confirmed=1 AND best_score>0"))refresh(r.user_id,r.unit_id);};
  return {passMark,refresh,refreshAll};
}
