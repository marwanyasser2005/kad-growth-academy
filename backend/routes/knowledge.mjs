// Articles by colleagues: draft, review, approved, published, archived. While a published article is being
// changed, readers keep seeing the last published version.
import {id,now} from "../db.mjs";
import {prepare,search} from "../../src/core/search.mjs";
import {SHELF_IDS,shelfOf} from "../../src/core/shelves.mjs";
import {clean,dateOnly,httpsLink,notFound,oneOf,parse,reject,strings,text} from "../lib/http.mjs";
const CATEGORIES=["lesson","practice","procedure","template","reference","standard","mistake","case","project","software","ai","faq","workshop","recording"];
// From each status: where it may go, and whether a reviewer is needed.
const STEPS={draft:{review:false},review:{approved:true,draft:true},approved:{published:true,draft:true},published:{archived:true},archived:{draft:true}};

export default function knowledge({one,all,run,transaction,audit,settings,library,delivery,notify,usersWith,nameOf}){
  const reviewer=session=>session.can("knowledge.review");
  const fields=data=>({title:text(data.title,{min:5,max:160,en:"The title",ar:"العنوان"}),summary:text(data.summary,{min:10,max:300,en:"The summary",ar:"الملخص"}),body:text(data.body,{min:40,max:30000,en:"The text",ar:"النص"}),category:oneOf(data.category,CATEGORIES),section:SHELF_IDS.includes(data.section)?data.section:shelfOf({category:data.category}),stages:strings(data.stages,12,40).filter(s=>settings.stageIds.has(s)),lesson:library.has(data.lesson)?data.lesson:"",language:oneOf(data.language,["ar","en"]),tags:strings(data.tags,10,40),audience:strings(data.audience,30,40).filter(d=>settings.departmentIds().has(d)),links:strings(data.links,10,500).map(httpsLink),owner:clean(data.owner,120),reviewAt:dateOnly(data.reviewAt)});
  const inAudience=(session,data)=>!data.audience?.length||data.audience.includes(session.user.department)||reviewer(session);
  // The version of an article that this person may see, or null.
  function visible(session,row){
    const own=row.author_id===session.userId;if(own||reviewer(session))return {data:parse(row.data,{}),status:row.status,version:row.version,full:true};
    const live=parse(row.live,null);return live&&inAudience(session,live)?{data:live,status:"published",version:row.live_version,full:false}:null;
  }
  const card=(row,v)=>({id:row.id,title:v.data.title,summary:v.data.summary,category:v.data.category,section:shelfOf(v.data),stages:v.data.stages||[],lesson:v.data.lesson||"",language:v.data.language,tags:v.data.tags,status:v.status,version:v.version,owner:v.data.owner,author:nameOf(row.author_id),updatedAt:row.updated_at,reviewAt:v.data.reviewAt,audience:v.data.audience});
  const event=(key,status,note,by)=>run("INSERT INTO article_events(article_id,status,note,by_user,created_at) VALUES(?,?,?,?,?)",key,status,note,by,now());
  const keep=(key,version,data,by)=>run("INSERT INTO article_versions(article_id,version,data,by_user,created_at) VALUES(?,?,?,?,?)",key,version,JSON.stringify(data),by,now());
  const find=key=>one("SELECT * FROM articles WHERE id=?",key)||notFound();
  // Two people see every article: neither its author nor the person who changed it last can approve it.
  const involved=(session,row)=>[row.author_id,one("SELECT by_user FROM article_versions WHERE article_id=? AND version=?",row.id,row.version)?.by_user].includes(session.userId);
  function next(session,row){return Object.entries(STEPS[row.status]).filter(([to,review])=>review?reviewer(session)&&!(to==="approved"&&involved(session,row)):row.author_id===session.userId||reviewer(session)).map(([to])=>to);}
  const editable=(session,row)=>(row.author_id===session.userId&&row.status!=="review")||reviewer(session);
  function change(row,data,by){const version=row.version+1;run("UPDATE articles SET data=?,status='draft',version=?,updated_at=? WHERE id=?",JSON.stringify(data),version,now(),row.id);keep(row.id,version,data,by);}
  // Everybody sees how many found it useful. What people wrote reaches the author and the reviewers, without names.
  const opinions=(row,session,full)=>{const list=all("SELECT user_id,useful,text FROM article_feedback WHERE article_id=? ORDER BY created_at DESC",row.id);return {useful:list.filter(f=>f.useful).length,not:list.filter(f=>!f.useful).length,mine:(f=>f?{useful:Boolean(f.useful),text:f.text}:null)(list.find(f=>f.user_id===session.userId)),texts:full?list.map(f=>f.text).filter(Boolean):[]};};
  return [
    ["GET","/api/knowledge",({session,url})=>{
      const list=all("SELECT * FROM articles ORDER BY updated_at DESC").map(row=>[row,visible(session,row)]).filter(([,v])=>v),q=clean(url.searchParams.get("q"),200);let cards=list.map(([row,v])=>({...card(row,v),mine:row.author_id===session.userId,text:v.data.body}));
      if(q){const index=prepare(cards.map(c=>({type:"article",id:c.id,title:{en:c.title,ar:c.title},text:`${c.summary} ${c.tags.join(" ")} ${c.text.slice(0,4000)}`})));cards=search(index,q,{limit:40}).map(d=>cards.find(c=>c.id===d.id));}
      return {body:{canReview:reviewer(session),items:cards.map(({text:_,...c})=>c)}};
    }],
    ["POST","/api/knowledge",({session,data})=>{const f=fields(data),key=id("article"),at=now();transaction(()=>{run("INSERT INTO articles(id,data,author_id,created_at,updated_at) VALUES(?,?,?,?,?)",key,JSON.stringify(f),session.userId,at,at);keep(key,1,f,session.userId);audit(session.userId,"article_created","article",key);});return {status:201,body:{id:key}};}],
    ["GET","/api/knowledge/:id",({session,params})=>{
      const row=find(params.id),v=visible(session,row);if(!v)notFound();
      const history=v.full?[...all("SELECT version,by_user,created_at FROM article_versions WHERE article_id=?",row.id).map(x=>({version:x.version,by:nameOf(x.by_user),at:x.created_at})),...all("SELECT status,note,by_user,created_at FROM article_events WHERE article_id=?",row.id).map(x=>({status:x.status,note:x.note,by:nameOf(x.by_user),at:x.created_at}))].sort((a,b)=>b.at.localeCompare(a.at)):[];
      // Published articles with the same tags or the same category that this person may read.
      const tags=new Set(v.data.tags),related=all("SELECT * FROM articles WHERE live IS NOT NULL AND id<>?",row.id).map(r=>[r,parse(r.live,{})]).filter(([,d])=>inAudience(session,d)).map(([r,d])=>({id:r.id,title:d.title,summary:d.summary,points:d.tags.filter(t=>tags.has(t)).length*2+(d.category===v.data.category?1:0)})).filter(r=>r.points).sort((a,b)=>b.points-a.points).slice(0,4).map(({points:_,...r})=>r);
      return {body:{related,article:{...card(row,v),mine:row.author_id===session.userId,body:v.data.body,links:v.data.links,approvedBy:row.approved_by?nameOf(row.approved_by):"",publishedAt:row.published_at},feedback:opinions(row,session,v.full),can:{edit:editable(session,row),next:next(session,row)},history}};
    }],
    ["PUT","/api/knowledge/:id",({session,params,data})=>{
      const row=find(params.id);if(!visible(session,row))notFound();if(!editable(session,row))reject(403,"FORBIDDEN","This article is being reviewed. Wait for the reviewer","المقال قيد المراجعة. انتظر المراجع");
      if(data.version!==undefined&&Number(data.version)!==row.version)reject(409,"CONFLICT","Somebody changed this article in the meantime. Copy your text and reload the page","عدّل شخص آخر هذا المقال في هذه الأثناء. انسخ نصك وأعد تحميل الصفحة");
      transaction(()=>{change(row,fields(data),session.userId);audit(session.userId,"article_updated","article",row.id);});return {body:{id:row.id}};
    }],
    ["POST","/api/knowledge/:id/status",({session,params,data})=>{
      const row=find(params.id);if(!visible(session,row))notFound();const to=oneOf(data.status,Object.keys(STEPS)),note=clean(data.note,1000);if(!next(session,row).includes(to)){const own=to==="approved"&&row.status==="review"&&reviewer(session)&&involved(session,row);reject(403,"INVALID_STATUS",own?"Somebody else has to approve your text":"This change is not possible now",own?"يجب أن يعتمد نصك شخص آخر":"هذا التغيير غير ممكن الآن");}
      transaction(()=>{
        run("UPDATE articles SET status=?,updated_at=? WHERE id=?",to,now(),row.id);if(to==="approved")run("UPDATE articles SET approved_by=? WHERE id=?",session.userId,row.id);
        if(to==="published")run("UPDATE articles SET live=data,live_version=version,published_at=? WHERE id=?",now(),row.id);if(to==="archived")run("UPDATE articles SET live=NULL,live_version=NULL WHERE id=?",row.id);
        event(row.id,to,note,session.userId);audit(session.userId,"article_status","article",row.id,{status:to});
      });
      const title=parse(row.data,{}).title||"";
      // The first publication is news for everybody who may read it. Later versions change quietly.
      if(to==="published"&&!row.live_version){
        const {audience=[]}=parse(row.data,{}),link=`/knowledge/article/${row.id}`;for(const p of all("SELECT id,department FROM users WHERE active=1 AND id<>? AND id<>?",session.userId,row.author_id||""))if(!audience.length||audience.includes(p.department))notify(p.id,"content","New article in the knowledge hub","مقال جديد في مركز المعرفة",{bodyEn:title,bodyAr:title,link});
        if(!audience.length)delivery.announce(`New in the knowledge hub: ${title}`,`جديد في مركز المعرفة: ${title}`,link);
      }
      if(to==="review")for(const person of usersWith("knowledge.review").filter(p=>p!==session.userId).slice(0,20))notify(person,"content","An article waits for review","مقال ينتظر المراجعة",{bodyEn:title,bodyAr:title,link:`/knowledge/article/${row.id}`});
      else if(row.author_id&&row.author_id!==session.userId){const w={draft:["Your article came back with a note","عاد مقالك مع ملاحظة"],approved:["Your article was approved","اعتُمد مقالك"],published:["Your article was published","نُشر مقالك"],archived:["Your article was archived","أُرشف مقالك"]}[to];notify(row.author_id,"content",w[0],w[1],{bodyEn:title,bodyAr:title,link:`/knowledge/article/${row.id}`});}
      return {body:{ok:true}};
    }],
    ["PUT","/api/knowledge/:id/feedback",({session,params,data})=>{const row=find(params.id);if(!row.live||!visible(session,row))notFound();if(row.author_id===session.userId)reject(403,"OWN_ARTICLE","You cannot rate your own article","لا يمكنك تقييم مقالك");run("INSERT INTO article_feedback(article_id,user_id,useful,text,created_at) VALUES(?,?,?,?,?) ON CONFLICT(article_id,user_id) DO UPDATE SET useful=excluded.useful,text=excluded.text,created_at=excluded.created_at",row.id,session.userId,data.useful===true?1:0,clean(data.text,1000),now());return {body:{ok:true}};}],
    ["POST","/api/knowledge/:id/restore",({session,params,data})=>{const row=find(params.id);if(!visible(session,row))notFound();if(!editable(session,row))reject(403,"FORBIDDEN","This article is being reviewed","المقال قيد المراجعة");const old=one("SELECT data FROM article_versions WHERE article_id=? AND version=?",row.id,Number(data.version)||0);if(!old)notFound();transaction(()=>{change(row,parse(old.data,{}),session.userId);audit(session.userId,"article_restored","article",row.id,{version:Number(data.version)});});return {body:{ok:true}};}]
  ];
}
