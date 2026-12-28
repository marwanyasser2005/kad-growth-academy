// The lessons that the server knows: the built-in ones from files, plus everything published in the content studio.
import {isCorrect} from "../../src/core/assess.mjs";
import {splitLesson} from "../../src/core/lesson-schema.mjs";
import {lessonCard} from "./content-output.mjs";
import {loadContent} from "./content-source.mjs";
import {parse} from "./http.mjs";

export function createLibrary({all}){
  const base=loadContent(),baseLessons=new Map(base.lessons.map(l=>[l.lesson.id,l])),baseAcademies=new Map(base.academies.map(a=>[a.id,a]));
  let view=null;
  function build(){
    const lessons=new Map([...baseLessons].map(([id,l])=>[id,{...l,team:false}])),academies=new Map([...baseAcademies].map(([id,a])=>[id,{...a,modules:a.modules.map(m=>({...m,lessons:[...m.lessons]}))}])),ownAcademies=[],ownLessons=[];
    const items=all("SELECT kind,ref,published FROM content_items WHERE published IS NOT NULL ORDER BY created_at").map(row=>({...row,data:parse(row.published,null)})).filter(row=>row.data);
    for(const item of items.filter(i=>i.kind==="academy")){
      const d=item.data,old=academies.get(d.id),modules=d.modules.map(m=>({id:m.id,title:m.title,lessons:[...(old?.modules.find(x=>x.id===m.id)?.lessons||[])]}));
      // A built-in module cannot disappear, because people may have finished lessons in it.
      for(const m of old?.modules||[])if(!modules.some(x=>x.id===m.id))modules.push(m);
      academies.set(d.id,{...(old||{}),id:d.id,code:d.code,icon:d.icon||old?.icon||"book-open",title:d.title,summary:d.summary,audience:d.audience,outcomes:d.outcomes,modules});ownAcademies.push(d.id);
    }
    for(const item of items.filter(i=>i.kind==="lesson")){
      const {questions,...rest}=item.data,split=splitLesson({...rest,questions}),target=academies.get(rest.academy),module=target?.modules.find(m=>m.id===rest.module);if(!module)continue;
      for(const a of academies.values())for(const m of a.modules)if(m!==module)m.lessons=m.lessons.filter(x=>x!==rest.id);
      if(!module.lessons.includes(rest.id))module.lessons.push(rest.id);
      lessons.set(rest.id,{lesson:split.lesson,keys:split.keys,team:true});ownLessons.push(rest.id);
    }
    const cards=new Map([...lessons].map(([id,l])=>[id,lessonCard(l.lesson)]));
    view={lessons,academies,cards,ownAcademies,ownLessons,catalog:{academies:[...academies.values()],lessons:[...cards.values()]}};
    return view;
  }
  const get=()=>view||build();
  // Questions outside the academies: sector guides and video lessons.
  const extra=new Map([...base.sectors.flatMap(s=>s.check.map(q=>[q.id,{question:q,key:base.sectorKeys[q.id]}])),...Object.values(base.libraryQuestions).flat().map(x=>[x.question.id,x]),...base.lead.units.flatMap(u=>u.check.map(q=>[q.id,{question:q,key:base.lead.keys[q.id]}]))]);
  const lessonOfQuestion=id=>id.replace(/-q\d+$/,"");
  const question=id=>{const own=get().lessons.get(lessonOfQuestion(id));if(own){const q=own.lesson.check.find(x=>x.id===id);return q?{question:q,key:own.keys[id]}:null;}return extra.get(id)||null;};
  return {
    base,refresh(){view=null;},question,isExtra:id=>extra.has(id),
    get catalog(){return get().catalog;},
    has:id=>get().lessons.has(id),lesson:id=>get().lessons.get(id)?.lesson||null,card:id=>get().cards.get(id)||null,keys:id=>get().lessons.get(id)?.keys||null,isTeam:id=>Boolean(get().lessons.get(id)?.team),
    academy:id=>get().academies.get(id)||null,title:id=>get().cards.get(id)?.title||{en:id,ar:id},
    // What the browser must add to the public catalog.
    additions(){const v=get();return {academies:v.ownAcademies.map(id=>v.academies.get(id)),lessons:v.ownLessons.map(id=>({...v.cards.get(id),summary:v.lessons.get(id).lesson.summary,keywords:v.lessons.get(id).lesson.keywords||""}))};},
    grade(ids,answers){
      const items=ids.map(id=>{const found=question(id);return {id,correct:Boolean(found)&&isCorrect(found.question,found.key,answers?.[id]),why:found?.key?.why||null,answer:found?.key?.answer};}),correct=items.filter(i=>i.correct).length;
      return {items,correct,total:ids.length,percent:ids.length?Math.round(correct/ids.length*100):0};
    }
  };
}
