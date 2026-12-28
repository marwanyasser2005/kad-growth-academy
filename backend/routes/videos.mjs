// What people say about videos: a rating, a note, or a report that the video cannot be played. A metadata check never
// counts as watching: only the technical review in the register of approvals says that a person saw the whole video.
import {now} from "../db.mjs";
import {clean,oneOf,reject} from "../lib/http.mjs";
const ENOUGH=3;
export default function videoRoutes({all,one,run,audit,items,notify,usersWith,nameOf}){
  const known=ref=>items.get("video",ref)||reject(404,"ITEM_NOT_FOUND","This video does not exist","هذا الفيديو غير موجود");
  return [
    ["GET","/api/videos/:id/feedback",({session,params})=>{known(params.id);const r=one("SELECT AVG(rating) mean,COUNT(rating) n FROM video_feedback WHERE video_id=?",params.id),mine=one("SELECT rating,broken,text,status FROM video_feedback WHERE video_id=? AND user_id=?",params.id,session.userId);return {body:{count:r.n,average:r.n>=ENOUGH?Math.round(r.mean*10)/10:null,needed:ENOUGH,mine:mine?{rating:mine.rating,broken:Boolean(mine.broken),text:mine.text,solved:mine.status==="solved"}:null}};}],
    ["PUT","/api/videos/:id/feedback",({session,params,data})=>{
      const video=known(params.id),old=one("SELECT * FROM video_feedback WHERE video_id=? AND user_id=?",params.id,session.userId),rating=data.rating===undefined?old?.rating??null:Number(data.rating);if(rating!==null&&(!Number.isInteger(rating)||rating<1||rating>5))reject(400,"INVALID_CHOICE","Choose 1 to 5","اختر من 1 إلى 5");
      const broken=data.broken===undefined?Boolean(old?.broken):data.broken===true,text=data.text===undefined?old?.text||"":clean(data.text,1000),reported=broken&&(!old?.broken||old.status==="solved");
      run("INSERT INTO video_feedback(video_id,user_id,rating,broken,text,status,created_at) VALUES(?,?,?,?,?,'open',?) ON CONFLICT(video_id,user_id) DO UPDATE SET rating=excluded.rating,broken=excluded.broken,text=excluded.text,status=CASE WHEN ? THEN 'open' ELSE status END,created_at=excluded.created_at",params.id,session.userId,rating,broken?1:0,text,now(),reported?1:0);
      if(reported)for(const p of usersWith("content.review").filter(p=>p!==session.userId).slice(0,10))notify(p,"content","A video may be broken","قد يكون أحد الفيديوهات لا يعمل",{bodyEn:video.title.en,bodyAr:video.title.ar,link:"/studio/videos"});return {body:{ok:true}};
    }],
    // The register for the content team.
    ["GET","/api/videos",()=>{
      const said=new Map();for(const f of all("SELECT * FROM video_feedback ORDER BY created_at DESC"))said.set(f.video_id,[...(said.get(f.video_id)||[]),f]);
      const open=new Map(all("SELECT unit_id,COUNT(*) n FROM assignments WHERE status='assigned' GROUP BY unit_id").map(r=>[r.unit_id,r.n])),review=new Map();for(const a of all("SELECT * FROM content_approvals WHERE kind='video' ORDER BY id"))review.set(a.ref,a);
      return {body:{needed:ENOUGH,items:items.list().filter(i=>i.kind==="video").map(i=>{
        const list=said.get(i.ref)||[],rated=list.filter(f=>f.rating),a=review.get(i.ref),current=a?.revision===i.revision,watched=current&&["technical","approved"].includes(a.status);
        return {id:i.ref,title:i.title,path:i.path,youtube:i.video.youtube,language:i.video.language,length:i.video.length,source:i.video.source,checked:i.video.checked,captions:i.video.captions||"unknown",lessons:i.video.lessons,assigned:i.video.lessons.reduce((n,l)=>n+(open.get(l)||0),0),status:current?a.status:a?"changed":"draft",reviewer:watched&&a.by_user?nameOf(a.by_user):"",watched,ratings:rated.length,average:rated.length>=ENOUGH?Math.round(rated.reduce((n,f)=>n+f.rating,0)/rated.length*10)/10:null,broken:list.filter(f=>f.broken&&f.status==="open").length,notes:list.filter(f=>f.text&&f.status==="open").map(f=>f.text)};
      })}};
    },"content"],
    ["POST","/api/videos/:id/reports",({session,params,data})=>{known(params.id);oneOf(data.status,["solved"]);const people=all("SELECT user_id FROM video_feedback WHERE video_id=? AND broken=1 AND status='open'",params.id);run("UPDATE video_feedback SET status='solved' WHERE video_id=? AND status='open'",params.id);for(const p of people)if(p.user_id!==session.userId)notify(p.user_id,"content","A video that you reported was checked","رُوجع فيديو أبلغت عنه",{link:`/knowledge/video/${params.id}`});audit(session.userId,"video_reports_solved","content",params.id,{reports:people.length});return {body:{ok:true}};},"content.review"]
  ];
}
