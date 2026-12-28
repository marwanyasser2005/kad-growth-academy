import {createHash} from "node:crypto";
import {id,now} from "../db.mjs";
import {clean,dateOnly,notFound,oneOf,parse,reject,strings,text,whileOpen} from "../lib/http.mjs";
const MAX=10*1048576;
export default function documentsRoutes({one,all,run,transaction,audit,settings,documents,ai,nameOf}){
  const manager=session=>session.can("documents"),view=d=>({id:d.id,title:d.title,name:d.file_name,size:d.size,category:d.category,audience:parse(d.audience,[]),reviewAt:d.review_at,status:d.status,version:d.version,updatedAt:d.updated_at,uploadedBy:nameOf(d.uploaded_by)});
  const readable=(session,d)=>manager(session)||(d.status==="approved"&&(a=>!a.length||a.includes(session.user.department))(parse(d.audience,[])));
  return [
    ["GET","/api/documents",({session})=>({body:{ai:ai.enabled(),embeddings:ai.hasEmbeddings()?ai.label:"",manage:manager(session),approve:manager(session),items:all("SELECT * FROM documents ORDER BY updated_at DESC").filter(d=>readable(session,d)).map(view)}}),null,{feature:"documents"}],
    ["POST","/api/documents",async({session,data})=>{
      const title=text(data.title,{min:3,max:160,en:"The title",ar:"العنوان"}),name=clean(data.name,160).replace(/[\\/]/g,"_"),buffer=Buffer.from(typeof data.data==="string"?data.data:"","base64"),audience=strings(data.audience,30,40).filter(d=>settings.departmentIds().has(d)),review=dateOnly(data.reviewAt);
      if(!buffer.length)reject(400,"UNREADABLE_FILE","The file is empty","الملف فارغ");if(buffer.length>MAX)reject(413,"TOO_LARGE","The file is larger than 10 MB","حجم الملف أكبر من 10 ميجابايت");
      const hash=createHash("sha256").update(buffer).digest("hex"),same=one("SELECT id,title FROM documents WHERE sha256=? AND status<>'archived'",hash);if(same)reject(409,"DUPLICATE",`This file is already here: ${same.title}`,`هذا الملف موجود بالفعل: ${same.title}`);
      const key=id("document"),indexed=await documents.index(key,name,buffer),at=now();
      transaction(()=>{run("INSERT INTO documents(id,title,file_name,mime,size,sha256,category,audience,review_at,uploaded_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",key,title,name,indexed.type,buffer.length,hash,clean(data.category,60),JSON.stringify(audience),review,session.userId,at,at);run("INSERT INTO document_files(document_id,data) VALUES(?,?)",key,buffer);indexed.save();audit(session.userId,"document_uploaded","document",key,{size:buffer.length,passages:indexed.parts.length});});
      return {status:201,body:{id:key,passages:indexed.parts.length}};
    },"documents",{feature:"documents",limit:14*1048576}],
    ["GET","/api/documents/:id/file",({session,params})=>{const d=one("SELECT * FROM documents WHERE id=?",params.id);if(!d||!readable(session,d))notFound();audit(session.userId,"document_downloaded","document",d.id);return {file:d.file_name,type:"application/octet-stream",raw:Buffer.from(one("SELECT data FROM document_files WHERE document_id=?",d.id).data)};},null,{feature:"documents"}],
    ["POST","/api/documents/:id/status",({session,params,data})=>{const d=one("SELECT * FROM documents WHERE id=?",params.id);if(!d)notFound();const status=oneOf(data.status,["approved","archived"]);run("UPDATE documents SET status=?,approved_by=?,updated_at=? WHERE id=?",status,session.userId,now(),d.id);audit(session.userId,"document_status","document",d.id,{status});return {body:{ok:true}};},"documents",{feature:"documents"}],
    ["DELETE","/api/documents/:id",({session,params})=>{if(!one("SELECT id FROM documents WHERE id=?",params.id))notFound();transaction(()=>{documents.drop(params.id);run("DELETE FROM documents WHERE id=?",params.id);audit(session.userId,"document_deleted","document",params.id);});return {body:{ok:true}};},"documents",{feature:"documents"}],
    ["POST","/api/documents/ask",async({session,data,req})=>{
      const question=text(data.question,{min:3,max:400,en:"The question",ar:"السؤال"}),passages=await documents.find(question,{department:session.user.department,everything:manager(session)});let answer="";
      try{answer=await whileOpen(req,signal=>documents.answer({userId:session.userId,question,passages,signal}));}catch(error){if(!error.code?.startsWith("AI_"))throw error;}
      return {body:{answer,passages:passages.map(({id:_,...p})=>p)}};
    },null,{feature:"documents"}]
  ];
}
