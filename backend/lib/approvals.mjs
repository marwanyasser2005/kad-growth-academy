// Draft → Under review → Technically reviewed → Approved by KAD, plus Needs revision and Archived. Every decision is kept
// as an event for one revision. A changed text starts again as a draft, and nobody decides about the own work.
import {now} from "../db.mjs";
import {clean,dateOnly,reject,text} from "./http.mjs";
// From each status: to which status, and which permission is needed.
export const FLOW={draft:{review:["content.write","content.publish"]},revision:{review:["content.write","content.publish"]},archived:{review:["content.write","content.publish"]},
  review:{technical:["content.review"],revision:["content.review","content.publish"]},technical:{approved:["content.publish"],revision:["content.review","content.publish"]},approved:{revision:["content.review","content.publish"],archived:["content.publish"]}};
const today=()=>now().slice(0,10);
export function createApprovals({one,all,run,transaction,audit},{items,library}){
  let latest=null;
  // The newest event of every item. Reset after each write.
  const newest=()=>latest??=new Map(all("SELECT * FROM content_approvals WHERE id IN (SELECT MAX(id) FROM content_approvals GROUP BY kind,ref)").map(r=>[`${r.kind}:${r.ref}`,r]));
  // The approval of a leadership unit is the approval of its level.
  const home=(kind,ref)=>kind==="lead"?ref.split(".")[0]:ref;
  function state(kind,ref){
    ref=home(kind,ref);const item=items.get(kind,ref);if(!item)return null;const e=newest().get(`${kind}:${ref}`),changed=Boolean(e)&&e.revision!==item.revision,status=!e||changed?"draft":e.status,expired=status==="approved"&&Boolean(e.next_review)&&e.next_review<today();
    return {status,changed,expired,valid:status==="approved"&&!expired,revision:item.revision,event:e||null};
  }
  const valid=unit=>{const m=/^(case|lead|video|template|sample):(.+)$/.exec(unit);return Boolean(state(m?m[1]:"lesson",m?m[2]:unit)?.valid);};
  const cycle=(kind,ref,revision)=>all("SELECT * FROM content_approvals WHERE kind=? AND ref=? AND revision=? ORDER BY id",kind,ref,revision);
  // Who already had a part in this revision since it was last sent for review.
  function involved(kind,ref,revision){const list=cycle(kind,ref,revision),start=list.findLastIndex(e=>e.status==="review"),part=start<0?[]:list.slice(start);return {submitter:part[0]?.by_user||null,owner:part[0]?.owner_id||null,technical:part.find(e=>e.status==="technical")?.by_user||null,author:kind==="lesson"?one("SELECT author_id FROM content_items WHERE kind='lesson' AND ref=? AND published IS NOT NULL",ref)?.author_id||null:null};}
  function next(session,kind,ref){
    ref=home(kind,ref);const s=state(kind,ref);if(!s)return [];const who=involved(kind,ref,s.revision),own=[who.submitter,who.owner,who.author].includes(session.userId);
    return Object.entries(FLOW[s.status]).filter(([to,permissions])=>permissions.some(session.can)&&!(["technical","approved"].includes(to)&&own)&&!(to==="approved"&&who.technical===session.userId)).map(([to])=>to);
  }
  function put(kind,ref,revision,status,by,{owner=null,scope="",sources="",note="",nextReview=""}={}){run("INSERT INTO content_approvals(kind,ref,revision,status,owner_id,scope,sources,note,next_review,by_user,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)",kind,ref,revision,status,owner,scope,sources,note,nextReview,by,now());latest=null;audit(by,"approval_changed","content",`${kind}:${ref}`,{status,revision});}
  function decide(session,{kind,ref,revision},to,data){
    ref=home(kind,ref);const s=state(kind,ref);if(!s)reject(404,"ITEM_NOT_FOUND","This content does not exist","هذا المحتوى غير موجود");
    if(revision!==s.revision)reject(409,"CHANGED","The content changed in the meantime. Read it again","تغيّر المحتوى في هذه الأثناء. اقرأه مجددًا");
    if(!next(session,kind,ref).includes(to)){const who=involved(kind,ref,s.revision),self=["technical","approved"].includes(to)&&FLOW[s.status][to]?.some(session.can)&&[who.submitter,who.owner,who.author,who.technical].includes(session.userId);reject(403,self?"OWN_WORK":"INVALID_STATUS",self?"Another person has to take this step":"This step is not possible for you now",self?"يجب أن يقوم شخص آخر بهذه الخطوة":"هذه الخطوة غير ممكنة لك الآن");}
    const before=s.event&&!s.changed?s.event:{};
    if(to==="review"){const owner=clean(data.owner,80)||session.userId;if(!one("SELECT 1 ok FROM users WHERE id=? AND active=1",owner))reject(400,"INVALID_OWNER","Choose an active owner","اختر مسؤولًا نشطًا");put(kind,ref,s.revision,to,session.userId,{owner,scope:text(data.scope,{min:5,max:500,en:"The scope of the review",ar:"نطاق المراجعة"}),sources:clean(data.sources,2000),note:clean(data.note,1000)});}
    else{
      const note=to==="technical"||to==="approved"?clean(data.note,1000):text(data.note,{min:10,max:1000,en:"The reason",ar:"السبب"}),nextReview=to==="approved"?dateOnly(data.nextReview,{required:true}):"";if(to==="approved"&&nextReview<=today())reject(400,"INVALID_DATE","The next review lies in the future","موعد المراجعة القادمة في المستقبل");
      put(kind,ref,s.revision,to,session.userId,{owner:before.owner_id||null,scope:before.scope||"",sources:before.sources||"",note,nextReview});
    }
    return state(kind,ref);
  }
  return {
    state,valid,next,decide,involved,FLOW,
    // What the content studio already decided: another person approved the text, and a third one published it.
    published(ref,{author,reviewer}){
      const item=items.get("lesson",ref);if(!item)return;transaction(()=>{put("lesson",ref,item.revision,"review",author,{owner:author,scope:"Content studio"});if(reviewer&&reviewer!==author)put("lesson",ref,item.revision,"technical",reviewer,{owner:author,scope:"Content studio"});});
    },
    history:(kind,ref)=>all("SELECT * FROM content_approvals WHERE kind=? AND ref=? ORDER BY id DESC",kind,home(kind,ref)),
    // Statuses for the browser. Drafts are left out: everything that is not named here is a proposal.
    map(){const out={};for(const [key,e] of newest()){const [kind,...rest]=key.split(":"),s=state(kind,rest.join(":"));if(s&&s.status!=="draft")out[key]=s.expired?"revision":s.status;}return out;},
    forget(){latest=null;}
  };
}
