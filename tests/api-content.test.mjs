// Content studio and company knowledge: drafts, reviews by another person, versions and publication.
import test,{after,before} from "node:test";
import assert from "node:assert/strict";
import {startTeam} from "./helpers/team.mjs";
let t,author,reviewer,hr,e;before(async()=>{t=await startTeam();({author,reviewer,hr,employee:e}=t.as);});after(()=>t.stop());
const move=(c,ref,status,extra={})=>c.post(`/api/studio/${ref}/status`,{status,...extra});

test("a changed lesson reaches learners only after review by another person and publication",async()=>{
  const ref="lesson/connect-listen",doc=(await author.get(`/api/studio/${ref}`)).data;assert.equal(doc.status,"original");assert.deepEqual(doc.problems,[]);doc.data.title.en="Listen first, KAD edition";
  assert.equal((await author.put(`/api/studio/${ref}`,{data:doc.data})).data.version,1);assert.equal((await e.get("/api/me")).data.content.length,0,"a draft is invisible");
  assert.equal((await move(author,ref,"published")).code,"INVALID_STATUS");await move(author,ref,"review");assert.equal((await author.put(`/api/studio/${ref}`,{data:doc.data,version:1})).code,"IN_REVIEW");
  assert.equal((await move(author,ref,"approved")).code,"INVALID_STATUS");assert.equal((await move(reviewer,ref,"draft",{note:"Please shorten the title."})).status,200);assert((await author.get("/api/notifications")).data.items.some(n=>n.title.includes("came back")));
  await move(author,ref,"review");await move(reviewer,ref,"approved");assert.equal((await move(reviewer,ref,"published")).code,"INVALID_STATUS");await move(hr,ref,"published");
  const me=(await e.get("/api/me")).data;assert.equal(me.content[0].title.en,"Listen first, KAD edition");assert.equal((await e.get("/api/content/lessons/connect-listen")).data.lesson.title.en,"Listen first, KAD edition");assert(!JSON.stringify(me.content).includes("\"why\":{\"en\":\"\""));
  // The next draft does not disturb the published version.
  const next=(await author.get(`/api/studio/${ref}`)).data;next.data.title.en="A later draft";await author.put(`/api/studio/${ref}`,{data:next.data,version:next.version});assert.equal((await e.get("/api/me")).data.content[0].title.en,"Listen first, KAD edition");
});
test("an author who also reviews still cannot approve their own work",async()=>{
  t.run("INSERT INTO user_roles(user_id,role) VALUES('author','reviewer')");const both=t.session("author"),ref="lesson/lead-trust",doc=(await both.get(`/api/studio/${ref}`)).data;await both.put(`/api/studio/${ref}`,{data:doc.data});await move(both,ref,"review");
  const r=await move(both,ref,"approved");assert.equal(r.code,"INVALID_STATUS");assert.match(r.data.error.message,/Somebody else/);t.run("DELETE FROM user_roles WHERE user_id='author' AND role='reviewer'");author=t.session("author");
});
test("incomplete content cannot go to review, and the missing parts are named",async()=>{
  const lesson={id:"site-photos",academy:"digital",module:"foundations",title:{en:"Photos that prove something",ar:""}};assert.equal((await author.put("/api/studio/lesson/site-photos",{data:lesson})).status,200);
  const r=await move(author,"lesson/site-photos","review");assert.equal(r.code,"NOT_COMPLETE");assert(r.data.error.details.problems.length>10);author.language="ar";assert.match((await author.post("/api/studio/validate",{kind:"lesson",data:lesson})).data.problems[0],/[\u0600-\u06ff]/);author.language="en";
  assert.equal((await author.put("/api/studio/lesson/Bad%20Name",{data:{id:"Bad Name"}})).code,"INVALID_ID");assert.equal((await author.put("/api/studio/lesson/other",{data:lesson})).code,"INVALID_ID");
});
test("two people cannot overwrite each other, and old versions come back",async()=>{
  const ref="lesson/lead-coach",doc=(await author.get(`/api/studio/${ref}`)).data,original=doc.data.title.en;await author.put(`/api/studio/${ref}`,{data:doc.data});doc.data.title.en="Second";await author.put(`/api/studio/${ref}`,{data:doc.data,version:1});
  assert.equal((await reviewer.put(`/api/studio/${ref}`,{data:doc.data,version:1})).code,"CONFLICT");await author.post(`/api/studio/${ref}/restore`,{version:1});const now=(await author.get(`/api/studio/${ref}`)).data;assert.equal(now.data.title.en,original);assert.equal(now.version,3);assert.equal(now.history.filter(h=>h.version).length,3);
});
test("archiving brings the built-in lesson back, and results stay",async()=>{
  await t.finish(e,"connect-listen");const ref="lesson/connect-listen",v=(await hr.get(`/api/studio/${ref}`)).data;assert.deepEqual(v.can.next,[],"a draft of a published lesson is archived after publication only");
  await move(author,ref,"review");await move(reviewer,ref,"approved");await move(hr,ref,"published");await move(hr,ref,"archived");const me=(await e.get("/api/me")).data;assert.equal(me.content.length,0);assert(me.progress.find(p=>p.unit_id==="connect-listen").completed_at);assert.equal(t.library.title("connect-listen").en,"Listen to understand");
});
test("a new academy with a new lesson works like the built-in ones",async()=>{
  const academy={id:"acoustics",code:"ACO",icon:"book-open",title:{en:"Acoustics",ar:"الصوتيات"},summary:{en:"Quiet rooms on purpose.",ar:"غرف هادئة عن قصد."},audience:{en:"Architects",ar:"المعماريون"},outcomes:[{en:"Read a noise target",ar:"قراءة مستهدف الضوضاء"}],modules:[{id:"start",title:{en:"Start",ar:"البداية"}}]};
  await author.put("/api/studio/academy/acoustics",{data:academy});for(const [c,s] of [[author,"review"],[reviewer,"approved"],[hr,"published"]])assert.equal((await move(c,"academy/acoustics",s)).status,200,s);
  const lesson=(await author.get("/api/studio/lesson/solve-frame")).data.data;Object.assign(lesson,{id:"noise-targets",academy:"acoustics",module:"start"});await author.put("/api/studio/lesson/noise-targets",{data:lesson});for(const [c,s] of [[author,"review"],[reviewer,"approved"],[hr,"published"]])assert.equal((await move(c,"lesson/noise-targets",s)).status,200,s);
  const me=(await e.get("/api/me")).data;assert.equal(me.academies[0].id,"acoustics");assert((await t.finish(e,"noise-targets")).data.passed);assert.equal((await move(hr,"academy/acoustics","archived")).code,"IN_USE");
});
test("export and import keep the content and publish nothing",async()=>{
  const file=(await author.get("/api/studio/export"));assert.match(file.headers.get("content-disposition"),/attachment/);const body=JSON.parse(file.raw.toString("utf8"));assert.equal(body.format,"kad-elevate-content");
  const r=(await author.post("/api/studio/import",{...body,items:[...body.items,{kind:"lesson",data:null},{kind:"virus",data:{}}]})).data;assert.equal(r.done.length,body.items.length-1);assert.equal(r.errors.length,3);assert(r.errors.some(x=>/being reviewed/.test(x.message)),"content under review is not overwritten");assert.equal((await author.post("/api/studio/import",{format:"other"})).code,"INVALID_FILE");
  assert(t.all("SELECT ref,status FROM content_items").every(x=>x.status===(x.ref==="lead-trust"?"review":"draft")));assert.equal((await e.get("/api/me")).data.content[0].id,"noise-targets","the published version stays online");
});
test("reports from learners are answered",async()=>{
  await e.post("/api/feedback",{lesson:"connect-listen",text:"The second step is not clear for site teams."});const [report]=(await reviewer.get("/api/studio")).data.reports;assert.equal((await author.post(`/api/studio/reports/${report.id}/close`,{reply:"Thank you, changed."})).code,"FORBIDDEN");
  await reviewer.post(`/api/studio/reports/${report.id}/close`,{reply:"Thank you, the step was changed."});assert((await e.get("/api/notifications")).data.items.some(n=>n.title==="Your report was answered"));
});
const article={title:"Door schedule: three checks before issue",summary:"A short list that prevents most comments.",body:"Check the fire rating against the plan, the swing against the furniture, and the count against the schedule.",category:"lesson",language:"en",tags:["doors"],audience:["architecture"],links:["https://example.com/doors"]};
test("company articles: approval by another person, audience and versions",async()=>{
  assert.equal((await e.post("/api/knowledge",{...article,links:["http://example.com"]})).code,"INVALID_LINK");const {id}=(await e.post("/api/knowledge",article)).data,step=(c,status,note)=>c.post(`/api/knowledge/${id}/status`,{status,note});
  assert.equal((await t.as.outsider.get(`/api/knowledge/${id}`)).status,404);await step(e,"review");assert.equal((await e.put(`/api/knowledge/${id}`,article)).code,"FORBIDDEN");assert.equal((await step(e,"approved")).code,"INVALID_STATUS");await step(reviewer,"approved");assert.equal((await step(e,"published")).code,"INVALID_STATUS");await step(reviewer,"published");
  assert.equal((await t.as.manager.get(`/api/knowledge/${id}`)).data.article.title,article.title);assert.equal((await t.as.outsider.get(`/api/knowledge/${id}`)).status,404,"another department does not see it");
  assert.equal((await t.as.manager.get("/api/knowledge?q=fire%20doors")).data.items.length,1);assert.equal((await t.as.outsider.get("/api/knowledge?q=doors")).data.items.length,0);
  await e.put(`/api/knowledge/${id}`,{...article,title:"A new draft title",version:1});assert.equal((await t.as.manager.get(`/api/knowledge/${id}`)).data.article.title,article.title,"readers keep the published version");assert.equal((await e.put(`/api/knowledge/${id}`,{...article,version:1})).code,"CONFLICT");
  await e.post(`/api/knowledge/${id}/restore`,{version:1});assert.equal((await e.get(`/api/knowledge/${id}`)).data.article.title,article.title);assert.deepEqual(t.logged,[]);
});
test("a reviewer who changes an article needs a second reviewer to approve it",async()=>{
  const {id}=(await e.post("/api/knowledge",{...article,title:"Check the shaft before you issue"})).data,go=(c,status)=>c.post(`/api/knowledge/${id}/status`,{status});await go(e,"review");
  const version=(await reviewer.get(`/api/knowledge/${id}`)).data.version;assert.equal((await reviewer.put(`/api/knowledge/${id}`,{...article,title:"Check the shaft twice before you issue",version})).status,200);await go(reviewer,"review");
  const own=await go(reviewer,"approved");assert.deepEqual([own.status,own.code],[403,"INVALID_STATUS"]);assert.equal((await go(hr,"approved")).status,200);
});
