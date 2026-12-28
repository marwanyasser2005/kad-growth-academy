// Questions to KAD Mentor on the company server: look first, with the rights of the person, then, only if the person asks
// for it and the company allows it, let the AI service write a short answer from exactly these passages.
import {needsPerson} from "../../src/core/mentor.mjs";
import {mask} from "../../src/core/prompt-check.mjs";
import {essence,prepare,search} from "../../src/core/search.mjs";
import {text,whileOpen} from "../lib/http.mjs";
import {published} from "../lib/reading.mjs";
const LIMIT=6,late=day=>Boolean(day&&day<new Date().toISOString().slice(0,10)),usable=s=>s.approved&&!s.due,plain=s=>String(s||"").replace(/[#*]+/g,"").replace(/\s+/g," ").trim();
// The paragraph of a long text that shares most words with the question.
function best(body,question){const parts=String(body).split(/\n{2,}|\n(?=## )/).map(plain).filter(p=>p.length>30),found=search(prepare(parts.map((p,i)=>({type:"p",id:String(i),title:{en:"",ar:""},text:p}))),question,{limit:1})[0];return (parts[Number(found?.id)]||parts[0]||plain(body)).slice(0,900);}
export default function mentorRoutes({all,library,documents,approvals,items,settings,ai}){
  let lessons=null,count=0;
  // Lessons of the academy, approved or not. Tests and answer keys are not part of the index.
  function lessonIndex(){const list=library.catalog.lessons;if(!lessons||count!==list.length){count=list.length;lessons=prepare(list.map(l=>{const x=library.lesson(l.id);return {type:"lesson",id:l.id,title:l.title,tags:l.keywords||"",text:`${x?.summary?.en||""} ${x?.summary?.ar||""} ${(x?.take||[]).map(t=>`${t.en} ${t.ar}`).join(" ")}`};}));}return lessons;}
  async function look(session,question,l){
    const out=[],articles=all("SELECT id,live,live_version,published_at FROM articles WHERE live IS NOT NULL").map(row=>[row,published(session,row)]).filter(([,d])=>d),asked=essence(question)||question;
    for(const hit of search(prepare(articles.map(([row,d])=>({type:"article",id:row.id,title:{en:d.title,ar:d.title},tags:(d.tags||[]).join(" "),text:`${d.summary} ${d.body.slice(0,6000)}`}))),asked,{limit:3})){const [row,d]=articles.find(([r])=>r.id===hit.id);out.push({kind:"article",title:d.title,section:"",text:best(d.body,asked),version:row.live_version,date:String(row.published_at||"").slice(0,10),path:`/knowledge/article/${row.id}`,approved:true,due:late(d.reviewAt)});}
    if(settings.feature("documents"))for(const p of (await documents.find(asked,{department:session.user.department,everything:session.can("documents"),limit:3})))out.push({kind:"document",title:p.title,section:p.section,text:p.text.slice(0,900),version:p.version,date:String(p.updatedAt).slice(0,10),path:"/ai/documents",approved:true,due:late(p.reviewAt)});
    for(const hit of search(lessonIndex(),asked,{limit:3})){const x=library.lesson(hit.id);if(x)out.push({kind:"lesson",title:x.title[l],section:"",text:[x.summary?.[l],...(x.take||[]).map(t=>t[l])].filter(Boolean).join(" "),version:items.get("lesson",hit.id).revision,date:"",path:`/lesson/${hit.id}`,approved:approvals.valid(hit.id),due:false});}
    // Approved and current sources stand first. Only these may go to the AI service, under the same numbers.
    return out.slice(0,LIMIT).sort((a,b)=>Number(usable(b))-Number(usable(a)));
  }
  return [
    ["POST","/api/mentor/ask",async({session,req,data})=>{
      const question=text(data.question,{min:3,max:400,en:"The question",ar:"السؤال"}),language=data.language==="en"?"en":"ar",person=needsPerson(question),sources=await look(session,mask(question).text.replace(/\[\w+\]/g," "),language),base={sources,person,enough:sources.length>0,ai:ai.enabled(),answer:"",reason:""};
      if(data.ai!==true||!ai.enabled())return {body:base};
      // Nothing found, or a decision for a responsible person: no request leaves the server.
      if(person)return {body:{...base,reason:"person"}};const passages=sources.filter(usable);if(!passages.length)return {body:{...base,reason:sources.length?"unapproved":"nothing"}};
      try{const answer=await whileOpen(req,signal=>documents.answer({userId:session.userId,question,passages,signal}));return {body:{...base,answer,reason:answer?"":"uncited",used:ai.used(session.userId)}};}
      catch(error){if(!error.code?.startsWith("AI_"))throw error;return {body:{...base,reason:error.code}};}
    }]
  ];
}
