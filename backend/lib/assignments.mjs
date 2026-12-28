// Assignments: only approved content can be mandatory, wherever the request comes from. Every way into the table (single
// items, whole courses, copies, scheduled releases) goes through create() and release().
import {id,now} from "../db.mjs";
import {reject} from "./http.mjs";
const today=()=>now().slice(0,10);
export function createAssignments({one,all,run,transaction,audit},{items,approvals,notify}){
  const done=(user,unit)=>Boolean(one("SELECT 1 ok FROM unit_progress WHERE user_id=? AND unit_id=? AND completed_at IS NOT NULL",user,unit)||one("SELECT 1 ok FROM practice_runs WHERE user_id=? AND ref=?",user,unit));
  const visible="released_at IS NOT NULL";
  function announce(person,list){if(!list.length)return;const first=items.title(list[0].unit),one_=list.length===1;notify(person,"assignment",one_?list[0].kind==="mandatory"?"A lesson was assigned to you":"A lesson was suggested to you":`New assignments for you: ${list.length}`,one_?list[0].kind==="mandatory"?"تم تكليفك بدرس":"درس مقترح لك":`تكليفات جديدة لك: ${list.length}`,{bodyEn:one_?first.en:"",bodyAr:one_?first.ar:"",link:"/learning?tab=assigned"});}
  function create(actor,{people,units,due=null,kind="mandatory",releaseAt=null,reason=""}){
    const unknown=units.filter(u=>!items.assignable(u));if(unknown.length)reject(404,"LESSON_NOT_FOUND","Unknown lesson","درس غير معروف");
    // The gate. The answer names what is missing, so that somebody can send it for review.
    const open=kind==="mandatory"?units.filter(u=>!approvals.valid(u)):[];
    if(open.length)reject(409,"NOT_APPROVED",`${open.length} of ${units.length} items are not approved by KAD yet. Send them for review, or suggest them as self-study`,`عدد العناصر غير المعتمدة من كاد بعد: ${open.length} من ${units.length}. أرسلها للمراجعة أو اقترحها للتعلم الذاتي`,{items:open.map(u=>({unit:u,title:items.title(u)}))});
    const later=releaseAt&&releaseAt>today()?releaseAt:null,batch=id("batch");let created=0,skipped=0;const news=new Map();
    transaction(()=>{
      for(const person of people)for(const unit of units){
        if(done(person,unit)||one("SELECT id FROM assignments WHERE user_id=? AND unit_id=? AND status='assigned'",person,unit)){skipped++;continue;}
        run("INSERT INTO assignments(id,user_id,unit_id,due_at,assigned_by,status,created_at,kind,revision,release_at,released_at,reason,batch) VALUES(?,?,?,?,?,'assigned',?,?,?,?,?,?,?)",id("assignment"),person,unit,due,actor,now(),kind,items.byUnit(unit).revision,releaseAt||null,later?null:now(),reason,batch);
        created++;if(!later)news.set(person,[...(news.get(person)||[]),{unit,kind}]);
      }
      for(const [person,list] of news)announce(person,list);audit(actor,"assignments_created","assignment",batch,{created,skipped,kind,...(later?{release:later}:{})});
    });
    return {created,skipped,batch,scheduled:Boolean(later)};
  }
  // Scheduled assignments become visible on their day, and only if the approval still stands on that day.
  function release(){
    const news=new Map();
    for(const a of all("SELECT * FROM assignments WHERE status='assigned' AND released_at IS NULL AND release_at<=?",today())){
      if(a.kind==="mandatory"&&!approvals.valid(a.unit_id)){
        if(!a.held_at){run("UPDATE assignments SET held_at=? WHERE id=?",now(),a.id);const t=items.title(a.unit_id);notify(a.assigned_by,"assignment","A scheduled assignment is on hold: the approval is missing","تكليف مجدول معلق لغياب الاعتماد",{bodyEn:t.en,bodyAr:t.ar,link:"/team/assign"});}
        continue;
      }
      run("UPDATE assignments SET released_at=?,held_at=NULL,revision=? WHERE id=?",now(),items.byUnit(a.unit_id)?.revision||a.revision,a.id);news.set(a.user_id,[...(news.get(a.user_id)||[]),{unit:a.unit_id,kind:a.kind}]);
    }
    for(const [person,list] of news)announce(person,list);
  }
  // After an approval is taken back, open mandatory work rests. Those who assigned it hear about it once.
  function withdrawn(kind,ref){
    const units=kind==="lead"?all("SELECT DISTINCT unit_id FROM assignments WHERE status='assigned' AND unit_id LIKE ?",`lead:${ref}.%`).map(r=>r.unit_id):[kind==="lesson"?ref:`${kind}:${ref}`],owners=new Set(units.flatMap(u=>all("SELECT DISTINCT assigned_by FROM assignments WHERE status='assigned' AND kind='mandatory' AND unit_id=?",u).map(r=>r.assigned_by)));
    const t=items.get(kind,ref)?.title||{en:ref,ar:ref};for(const person of owners)notify(person,"assignment","An assigned lesson lost its approval. It rests until it is approved again","درس مكلف به فقد اعتماده وهو معلق حتى يُعتمد مجددًا",{bodyEn:t.en,bodyAr:t.ar,link:"/team/assign"});
  }
  const view=a=>({id:a.id,unit_id:a.unit_id,due_at:a.due_at,status:a.status,created_at:a.created_at,assigned_by:a.assigned_by_name,kind:a.kind,reason:a.reason,hold:a.status==="assigned"&&a.kind==="mandatory"&&Boolean(a.revision)&&!approvals.valid(a.unit_id),changed:Boolean(a.revision)&&a.revision!==items.byUnit(a.unit_id)?.revision,...(a.unit_id.includes(":")?{title:items.title(a.unit_id),path:items.byUnit(a.unit_id)?.path||"/learning"}:{})});
  const ofUser=user=>all(`SELECT a.*,shown_name(u.name,u.name_ar,u.name_en) assigned_by_name FROM assignments a JOIN users u ON u.id=a.assigned_by WHERE a.user_id=? AND a.status<>'cancelled' AND a.${visible} ORDER BY a.status='completed',a.due_at IS NULL,a.due_at`,user).map(view);
  // Late means: visible, open, past its day and not resting.
  const isLate=a=>a.status==="assigned"&&Boolean(a.released_at)&&Boolean(a.due_at)&&a.due_at<today()&&!(a.kind==="mandatory"&&a.revision&&!approvals.valid(a.unit_id));
  return {create,release,withdrawn,ofUser,isLate,done};
}
