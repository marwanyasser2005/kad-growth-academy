// Workshops from the plan to approved knowledge: registration, attendance, notes, follow-up actions, feedback, and a draft
// for the knowledge hub that goes through the same review as every other article.
import {id,now} from "../db.mjs";
import {SHELF_IDS} from "../../src/core/shelves.mjs";
import {validZone} from "../../src/core/zones.mjs";
import {published} from "../lib/reading.mjs";
import {clean,dateOnly,httpsLink,integer,moment,notFound,oneOf,parse,reject,strings,text} from "../lib/http.mjs";
const ON={feature:"workshops"},KINDS=["workshop","transfer","case"],ANSWERS=3;
export default function workshops({one,all,run,transaction,audit,library,settings,delivery,notify,nameOf}){
  const find=key=>one("SELECT * FROM workshops WHERE id=?",key)||notFound(),mine=(w,user)=>one("SELECT attended FROM workshop_registrations WHERE workshop_id=? AND user_id=?",w.id,user);
  const view=(w,user)=>({id:w.id,title:w.title,description:w.description,kind:w.kind,department:w.department,objectives:w.objectives.split("\n").filter(Boolean),facilitators:w.facilitators,zone:w.zone,speaker:w.speaker,place:w.place,at:w.at,minutes:w.minutes,seats:w.seats,lesson:w.lesson,recording:w.recording,cancelled:Boolean(w.cancelled),taken:one("SELECT COUNT(*) n FROM workshop_registrations WHERE workshop_id=?",w.id).n,mine:(r=>r?(r.attended?"attended":"registered"):"")(mine(w,user))});
  // Notes and actions belong to the people of the session: who was there, who follows up, and who runs workshops.
  const insider=(session,w)=>session.can("workshops")||Boolean(mine(w,session.userId)?.attended)||Boolean(one("SELECT 1 ok FROM workshop_actions WHERE workshop_id=? AND owner_id=?",w.id,session.userId));
  // The linked article appears only for people who may read it in the hub.
  function article(session,w){
    const a=w.article_id&&one("SELECT * FROM articles WHERE id=?",w.article_id);if(!a)return null;if(a.author_id===session.userId||session.can("knowledge.review"))return {id:a.id,title:parse(a.data,{}).title,status:a.status};
    const live=published(session,a);return live?{id:a.id,title:live.title,status:"published"}:null;
  }
  function fields(data){
    const zone=clean(data.zone,60)||"Africa/Cairo",department=clean(data.department,40);if(!validZone(zone))reject(400,"INVALID_CHOICE","Unknown time zone","منطقة زمنية غير معروفة");if(department&&!settings.departmentIds().has(department))reject(400,"INVALID_DEPARTMENT","Choose a valid department","اختر قسمًا صحيحًا");
    return [text(data.title,{min:4,max:160,en:"The title",ar:"العنوان"}),text(data.description,{min:10,max:3000,en:"The description",ar:"الوصف"}),clean(data.speaker,120),clean(data.place,300),moment(data.at),integer(data.minutes,15,480,60),integer(data.seats,0,500,0),library.has(data.lesson)?data.lesson:"",data.kind===undefined?"workshop":oneOf(data.kind,KINDS),department,strings(data.objectives,6,200).join("\n"),clean(data.facilitators,300),zone];
  }
  const tell=(w,titles,body=w.title)=>{for(const r of all("SELECT user_id FROM workshop_registrations WHERE workshop_id=?",w.id))notify(r.user_id,"workshop",titles[0],titles[1],{bodyEn:body,bodyAr:body,link:`/knowledge/workshops/${w.id}`});},over=w=>{if(w.at>now()||w.cancelled)reject(409,"INVALID_STATUS","This is possible after the session","هذا ممكن بعد انتهاء الجلسة");};
  return [
    ["GET","/api/workshops",({session})=>({body:{manage:session.can("workshops"),items:all("SELECT * FROM workshops ORDER BY at DESC LIMIT 100").sort((a,b)=>a.at.localeCompare(b.at)).map(w=>view(w,session.userId))}}),null,ON],
    ["POST","/api/workshops",({session,data})=>{const f=fields(data),key=id("workshop"),at=now();run("INSERT INTO workshops(id,title,description,speaker,place,at,minutes,seats,lesson,kind,department,objectives,facilitators,zone,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",key,...f,session.userId,at,at);audit(session.userId,"workshop_created","workshop",key);delivery.announce(`New workshop: ${f[0]}`,`ورشة جديدة: ${f[0]}`,"/knowledge/workshops");return {status:201,body:{id:key}};},"workshops",ON],
    ["GET","/api/workshops/:id",({session,params})=>{
      const w=find(params.id),inside=insider(session,w),manage=session.can("workshops"),answers=all("SELECT score,text FROM workshop_feedback WHERE workshop_id=? ORDER BY created_at",w.id),enough=answers.length>=ANSWERS;
      return {body:{manage,inside,workshop:view(w,session.userId),notes:inside?w.notes:"",actions:inside?all("SELECT a.*,shown_name(u.name,u.name_ar,u.name_en) owner FROM workshop_actions a LEFT JOIN users u ON u.id=a.owner_id WHERE a.workshop_id=? ORDER BY a.created_at,a.rowid",w.id).map(a=>({id:a.id,text:a.text,owner:a.owner||"",ownerId:a.owner_id||"",mine:a.owner_id===session.userId,due:a.due_on,doneAt:a.done_at})):[],
        // Few answers would point to one person, so the average and the texts wait for three of them.
        feedback:{mine:one("SELECT score,text FROM workshop_feedback WHERE workshop_id=? AND user_id=?",w.id,session.userId)||null,count:answers.length,needed:ANSWERS,average:manage&&enough?Math.round(answers.reduce((n,a)=>n+a.score,0)/answers.length*10)/10:null,texts:manage&&enough?answers.map(a=>a.text).filter(Boolean).sort():[]},article:article(session,w),people:manage?all("SELECT id,shown_name(name,name_ar,name_en) name FROM users WHERE active=1 ORDER BY name").map(p=>({...p})):[]}};
    },null,ON],
    ["PUT","/api/workshops/:id",({session,params,data})=>{const w=find(params.id),f=fields({kind:w.kind,department:w.department,objectives:w.objectives.split("\n"),facilitators:w.facilitators,zone:w.zone,...data});run("UPDATE workshops SET title=?,description=?,speaker=?,place=?,at=?,minutes=?,seats=?,lesson=?,kind=?,department=?,objectives=?,facilitators=?,zone=?,updated_at=? WHERE id=?",...f,now(),w.id);if(f[4]!==w.at)tell(w,["A workshop has a new time","تغيّر موعد ورشة"],f[0]);audit(session.userId,"workshop_updated","workshop",w.id);return {body:{ok:true}};},"workshops",ON],
    ["POST","/api/workshops/:id/cancel",({session,params})=>{const w=find(params.id);run("UPDATE workshops SET cancelled=1,updated_at=? WHERE id=?",now(),w.id);tell(w,["A workshop was cancelled","أُلغيت ورشة"]);audit(session.userId,"workshop_cancelled","workshop",w.id);return {body:{ok:true}};},"workshops",ON],
    ["PUT","/api/workshops/:id/recording",({session,params,data})=>{
      const w=find(params.id),recording=httpsLink(data.recording);if(w.at>now()||w.cancelled)reject(409,"INVALID_STATUS","A recording can be added after the workshop","يمكن إضافة التسجيل بعد انتهاء الورشة");
      run("UPDATE workshops SET recording=?,updated_at=? WHERE id=?",recording,now(),w.id);if(recording&&!w.recording)tell(w,["The recording of a workshop is ready","تسجيل إحدى الورش جاهز"]);audit(session.userId,"workshop_updated","workshop",w.id);return {body:{ok:true}};
    },"workshops",ON],
    ["POST","/api/workshops/:id/registration",({session,params})=>transaction(()=>{
      const w=find(params.id);if(w.cancelled||w.at<now())reject(409,"CLOSED","Registration is closed","التسجيل مغلق");const taken=one("SELECT COUNT(*) n FROM workshop_registrations WHERE workshop_id=?",w.id).n;
      if(w.seats&&taken>=w.seats&&!mine(w,session.userId))reject(409,"FULL","All seats are taken","اكتمل العدد");run("INSERT OR IGNORE INTO workshop_registrations(workshop_id,user_id,created_at) VALUES(?,?,?)",w.id,session.userId,now());return {status:201,body:{ok:true}};
    }),null,ON],
    ["DELETE","/api/workshops/:id/registration",({session,params})=>{run("DELETE FROM workshop_registrations WHERE workshop_id=? AND user_id=? AND attended=0",find(params.id).id,session.userId);return {body:{ok:true}};},null,ON],
    ["GET","/api/workshops/:id/registrations",({params})=>({body:{items:all("SELECT u.id,shown_name(u.name,u.name_ar,u.name_en) name,r.attended FROM workshop_registrations r JOIN users u ON u.id=r.user_id WHERE r.workshop_id=? ORDER BY u.name",find(params.id).id).map(r=>({...r,attended:Boolean(r.attended)}))}}),"workshops",ON],
    ["PUT","/api/workshops/:id/registrations",({session,params,data})=>{const w=find(params.id),there=new Set(strings(data.attended,500,80));transaction(()=>{for(const r of all("SELECT user_id FROM workshop_registrations WHERE workshop_id=?",w.id))run("UPDATE workshop_registrations SET attended=? WHERE workshop_id=? AND user_id=?",there.has(r.user_id)?1:0,w.id,r.user_id);audit(session.userId,"attendance_recorded","workshop",w.id,{attended:there.size});});return {body:{ok:true}};},"workshops",ON],
    // After the session.
    ["PUT","/api/workshops/:id/notes",({session,params,data})=>{const w=find(params.id);over(w);run("UPDATE workshops SET notes=?,updated_at=? WHERE id=?",clean(data.notes,8000),now(),w.id);audit(session.userId,"workshop_updated","workshop",w.id);return {body:{ok:true}};},"workshops",ON],
    ["POST","/api/workshops/:id/actions",({session,params,data})=>{
      const w=find(params.id),what=text(data.text,{min:5,max:300,en:"The action",ar:"الإجراء"}),owner=clean(data.owner,80),due=dateOnly(data.due);if(owner&&!one("SELECT 1 ok FROM users WHERE id=? AND active=1",owner))reject(404,"PERSON_NOT_FOUND","This person is not available","هذا الشخص غير متاح");
      const key=id("action");run("INSERT INTO workshop_actions(id,workshop_id,text,owner_id,due_on,created_at) VALUES(?,?,?,?,?,?)",key,w.id,what,owner||null,due,now());if(owner&&owner!==session.userId)notify(owner,"workshop","You have a follow-up from a workshop","لديك متابعة من ورشة",{bodyEn:what,bodyAr:what,link:`/knowledge/workshops/${w.id}`});return {status:201,body:{id:key}};
    },"workshops",ON],
    ["PUT","/api/workshops/:id/actions/:action",({session,params,data})=>{const w=find(params.id),a=one("SELECT * FROM workshop_actions WHERE id=? AND workshop_id=?",params.action,w.id);if(!a||(a.owner_id!==session.userId&&!session.can("workshops")))notFound();run("UPDATE workshop_actions SET done_at=? WHERE id=?",data.done===true?now():null,a.id);return {body:{ok:true}};},null,ON],
    ["DELETE","/api/workshops/:id/actions/:action",({session,params})=>{if(!run("DELETE FROM workshop_actions WHERE id=? AND workshop_id=?",params.action,params.id).changes)notFound();audit(session.userId,"workshop_updated","workshop",params.id);return {body:{ok:true}};},"workshops",ON],
    ["PUT","/api/workshops/:id/feedback",({session,params,data})=>{const w=find(params.id);if(!mine(w,session.userId)?.attended)reject(403,"NOT_ATTENDED","Only people who were there can answer","يجيب من حضر فقط");const score=Number(data.score);if(!Number.isInteger(score)||score<1||score>5)reject(400,"INVALID_CHOICE","Choose 1 to 5","اختر من 1 إلى 5");run("INSERT INTO workshop_feedback(workshop_id,user_id,score,text,created_at) VALUES(?,?,?,?,?) ON CONFLICT(workshop_id,user_id) DO UPDATE SET score=excluded.score,text=excluded.text",w.id,session.userId,score,clean(data.text,1000),now());return {body:{ok:true}};},null,ON],
    // The draft belongs to whoever writes it. Somebody else has to approve it before anybody can read it.
    ["POST","/api/workshops/:id/article",({session,params,data})=>{
      const w=find(params.id);over(w);if(w.article_id&&one("SELECT 1 ok FROM articles WHERE id=?",w.article_id))reject(409,"EXISTS","This workshop already has an article","لهذه الورشة مقال بالفعل");
      const language=oneOf(data.language,["ar","en"]),L=(en,ar)=>language==="ar"?ar:en,body=[w.objectives&&`## ${L("What it was about","عمّ كانت")}\n${w.objectives.split("\n").map(o=>`- ${o}`).join("\n")}`,`## ${L("What we learned","ماذا تعلمنا")}\n${text(w.notes,{min:40,max:8000,en:"The notes of the session",ar:"ملاحظات الجلسة"})}`].filter(Boolean).join("\n\n");
      const article={title:w.title,summary:clean(w.description.split("\n")[0],300),body,category:"workshop",section:data.section===undefined?"lessons":oneOf(data.section,SHELF_IDS),stages:[],lesson:w.lesson,language,tags:[],audience:w.department?[w.department]:[],links:w.recording?[w.recording]:[],owner:"",reviewAt:""},key=id("article"),at=now();
      transaction(()=>{run("INSERT INTO articles(id,data,author_id,created_at,updated_at) VALUES(?,?,?,?,?)",key,JSON.stringify(article),session.userId,at,at);run("INSERT INTO article_versions(article_id,version,data,by_user,created_at) VALUES(?,1,?,?,?)",key,JSON.stringify(article),session.userId,at);run("UPDATE workshops SET article_id=?,updated_at=? WHERE id=?",key,at,w.id);audit(session.userId,"article_created","article",key,{workshop:w.id});});return {status:201,body:{id:key}};
    },"workshops",ON]
  ];
}
