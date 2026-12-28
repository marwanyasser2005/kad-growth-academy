// Ratings, reports and the register of videos. A checked address never counts as a review.
import test,{after,before} from "node:test";
import assert from "node:assert/strict";
import {startTeam} from "./helpers/team.mjs";
let t,e,hr,m,x;before(async()=>{t=await startTeam();({employee:e,hr,manager:m,outsider:x}=t.as);});after(()=>t.stop());
const ID="ten-ways-conversation",path=`/api/videos/${ID}/feedback`,row=async()=>(await hr.get("/api/videos")).data.items.find(v=>v.id===ID);
test("a rating per person, an average from three on, and only valid values",async()=>{
  for(const bad of [0,6,2.5,"x"])assert.equal((await e.put(path,{rating:bad})).status,400);assert.equal((await e.put("/api/videos/nothing/feedback",{rating:3})).status,404);
  await e.put(path,{rating:2});await e.put(path,{rating:4});await m.put(path,{rating:5});let r=(await e.get(path)).data;assert.deepEqual([r.count,r.average,r.mine.rating],[2,null,4]);await x.put(path,{rating:3});r=(await e.get(path)).data;assert.deepEqual([r.count,r.average],[3,4]);
});
test("a report reaches the content team once, moves up, and closes with an answer",async()=>{
  assert.equal((await e.get("/api/videos")).status,403);await e.put(path,{broken:true});await e.put(path,{broken:true});assert.equal(t.one("SELECT COUNT(*) n FROM notifications WHERE title_en='A video may be broken' AND user_id='reviewer'").n,1);
  const r=await row();assert.deepEqual([r.broken,r.ratings,r.average],[1,3,4],"the rating stays");assert.equal((await e.post(`/api/videos/${ID}/reports`,{status:"solved"})).status,403);await t.as.reviewer.post(`/api/videos/${ID}/reports`,{status:"solved"});assert.equal((await row()).broken,0);assert((await e.get("/api/notifications")).data.items.some(n=>/you reported/.test(n.title)));
  await e.put(path,{broken:true});assert.equal((await row()).broken,1,"it can break again");
});
test("watched means a person confirmed it for exactly this video",async()=>{
  assert.deepEqual([(await row()).watched,(await row()).status,(await row()).captions],[false,"draft","unknown"]);await t.approve(`video:${ID}`);const r=await row();assert.equal(r.watched,true);assert(r.reviewer);t.run("UPDATE content_approvals SET revision='old' WHERE ref=?",ID);const old=await row();assert.deepEqual([old.watched,old.status,old.reviewer],[false,"changed",""]);
});
