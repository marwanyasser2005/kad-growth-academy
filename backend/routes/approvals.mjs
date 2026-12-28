// The register of reviews: every lesson, case, leadership level, video and template with its status and history.
import {now} from "../db.mjs";
import {toCsv} from "../../src/core/csv.mjs";
import {clean,isObject,oneOf,reject} from "../lib/http.mjs";
import {KINDS} from "../lib/items.mjs";
export default function approvalRoutes({all,one,audit,items,approvals,assignments,notify,usersWith,nameOf,library}){
  // Lessons that people already have to do, and lessons for specialists, come first in the queue.
  function weight(item){const unit=item.kind==="lesson"?item.ref:`${item.kind}:${item.ref}`,open=item.kind==="lead"?one("SELECT COUNT(*) n FROM assignments WHERE status='assigned' AND unit_id LIKE ?",`lead:${item.ref}.%`).n:one("SELECT COUNT(*) n FROM assignments WHERE status='assigned' AND unit_id=?",unit).n;return {assigned:open,flagged:Boolean(item.flagged)};}
  const departments=ref=>library.base.departments.filter(d=>[...d.technical,...d.digital,...d.ai].includes(ref)).map(d=>d.id);
  function row(session,item){
    const s=approvals.state(item.kind,item.ref),e=s.event;
    return {kind:item.kind,ref:item.ref,title:item.title,path:item.path,revision:item.revision,status:s.status,changed:s.changed,expired:s.expired,valid:s.valid,owner:e?.owner_id?nameOf(e.owner_id):"",by:e?.by_user?nameOf(e.by_user):"",at:e?.created_at||"",scope:e?.scope||"",sources:e?.sources||"",note:e?.note||"",nextReview:e?.next_review||"",next:approvals.next(session,item.kind,item.ref),...weight(item),...(item.kind==="lesson"?{departments:departments(item.ref),academy:library.card(item.ref)?.academy}:{}),...(item.video?{language:item.video.language,length:item.video.length,checked:item.video.checked,lessons:item.video.lessons,source:item.video.source}:{})};
  }
  const tell=(to,titles,submitter)=>{
    const many=titles.length>1,body={bodyEn:many?`${titles.length} items`:titles[0].en,bodyAr:many?`عدد العناصر: ${titles.length}`:titles[0].ar,link:"/studio/approvals"};
    if(to==="review")for(const p of usersWith("content.review").filter(p=>p!==submitter).slice(0,20))notify(p,"content","Content waits for a technical review","محتوى ينتظر المراجعة الفنية",body);
    if(to==="technical")for(const p of usersWith("content.publish").filter(p=>p!==submitter).slice(0,20))notify(p,"content","Content waits for the approval of KAD","محتوى ينتظر اعتماد كاد",body);
  };
  return [
    ["GET","/api/approvals",({session,url})=>{const kind=clean(url.searchParams.get("kind"),20),list=items.list().filter(i=>!kind||i.kind===kind);return {body:{items:list.map(i=>row(session,i)),people:all("SELECT id,shown_name(name,name_ar,name_en) name FROM users WHERE active=1 ORDER BY name").map(p=>({id:p.id,name:p.name}))}};},"content"],
    ["GET","/api/approvals/export",({session,url})=>{
      const ar=url.searchParams.get("lang")!=="en",head=ar?["النوع","المعرّف","العنوان","الحالة","الإصدار","المسؤول","آخر إجراء من","التاريخ","النطاق","المصادر","الملاحظة","المراجعة القادمة","تكليفات مفتوحة","للمختصين","اللغة","المدة","فحص الرابط"]:["Kind","ID","Title","Status","Revision","Owner","Last step by","Date","Scope","Sources","Note","Next review","Open assignments","For specialists","Language","Length","Link checked"];
      audit(session.userId,"approvals_exported","content");const rows=items.list().map(i=>row(session,i)).map(r=>[r.kind,r.ref,r.title[ar?"ar":"en"],r.expired?"expired":r.status,r.revision,r.owner,r.by,r.at.slice(0,10),r.scope,r.sources,r.note,r.nextReview,r.assigned,r.flagged?"1":"",r.language||"",r.length||"",r.checked||""]);
      return {file:`kad-elevate-approvals-${now().slice(0,10)}.csv`,type:"text/csv; charset=utf-8",raw:Buffer.from(toCsv([head,...rows]))};
    },"content"],
    ["GET","/api/approvals/:kind/:ref",({session,params})=>{const item=KINDS.includes(params.kind)&&items.get(params.kind,params.ref);if(!item)reject(404,"ITEM_NOT_FOUND","This content does not exist","هذا المحتوى غير موجود");return {body:{item:row(session,item),history:approvals.history(params.kind,params.ref).map(e=>({status:e.status,revision:e.revision,current:e.revision===item.revision,owner:e.owner_id?nameOf(e.owner_id):"",by:e.by_user?nameOf(e.by_user):"—",at:e.created_at,scope:e.scope,sources:e.sources,note:e.note,nextReview:e.next_review}))}};},"content"],
    // One step for one or many items. Each item is decided on its own, so one refusal does not stop the others.
    ["POST","/api/approvals",({session,data,arabic})=>{
      const list=(Array.isArray(data.items)?data.items:[]).slice(0,300).filter(isObject),to=oneOf(data.to,["review","technical","approved","revision","archived"]);if(!list.length)reject(400,"INVALID_CHOICE","Choose at least one item","اختر عنصرًا واحدًا على الأقل");
      const done=[],errors=[];for(const x of list){const kind=clean(x.kind,20),ref=clean(x.ref,140);if(!KINDS.includes(kind)){errors.push({kind,ref,message:"?"});continue;}
        try{const s=approvals.decide(session,{kind,ref,revision:clean(x.revision,40)},to,data);done.push({kind,ref,status:s.status});if(["revision","archived"].includes(to))assignments.withdrawn(kind,ref);}catch(error){if(!error.status||error.status===400)throw error;errors.push({kind,ref,title:items.get(kind,ref)?.title||null,code:error.code,message:arabic?error.ar:error.message});}}
      if(!done.length&&errors.length===1)reject(errors[0].code==="CHANGED"?409:errors[0].code==="ITEM_NOT_FOUND"?404:403,errors[0].code||"INVALID_STATUS",errors[0].message,errors[0].message);
      if(done.length)tell(to,done.map(d=>items.get(d.kind,d.ref).title),session.userId);return {status:201,body:{done,errors}};
    },"content",{limit:262144}]
  ];
}
