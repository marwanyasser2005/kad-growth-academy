// Everything that can be learned, assigned and approved under one address: lessons, cases, leadership units, videos and
// templates. A revision is a fingerprint of the content, so an approval belongs to exactly the text that was reviewed.
import {createHash} from "node:crypto";
import {follow} from "../../src/core/branch.mjs";
export const KINDS=["lesson","case","lead","video","template","sample"];
const print=value=>createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0,12);
// "lead-trust" is a lesson, "case:dd-freeze" and "lead:senior.handover" name their kind.
export const splitRef=unit=>{const m=/^(case|lead|video|template|sample):(.+)$/.exec(unit||"");return m?{kind:m[1],ref:m[2]}:{kind:"lesson",ref:String(unit||"")};};
export const joinRef=(kind,ref)=>kind==="lesson"?ref:`${kind}:${ref}`;
export function createItems(library){
  const {base}=library,studies=new Map(base.studies.map(s=>[s.id,s])),levels=new Map(base.lead.levels.map(l=>[l.id,l])),units=new Map(base.lead.units.map(u=>[u.id,u])),videos=new Map([...base.clips.map(v=>[v.id,{title:v.title,language:v.language,length:v.length,lessons:v.lessons,source:v.source,checked:v.checked,youtube:v.youtube,...(v.captions?{captions:v.captions}:{})}]),...base.library.lessons.map(v=>[v.id,{title:v.title,language:v.language,length:v.length,lessons:[],source:v.source,checked:v.checkedAt,youtube:v.youtubeId}])]),templates=new Map(base.templates.map(t=>[t.id,t])),samples=new Map((base.samples||[]).map(s=>[s.id,s])),cache=new Map();
  // The approval of a level covers both of its units and everything that all levels share.
  function find(kind,ref){
    if(kind==="lesson"){const lesson=library.lesson(ref);return lesson?{title:library.title(ref),content:()=>[lesson,library.keys(ref)],minutes:library.card(ref).minutes,path:`/lesson/${ref}`,team:library.isTeam(ref),flagged:lesson.review==="specialist"}:null;}
    if(kind==="case"){const s=studies.get(ref);return s?{title:s.title,content:()=>s,minutes:s.minutes,path:`/cases/${ref}`,flagged:true}:null;}
    if(kind==="lead"){const [level,unit]=ref.split("."),l=levels.get(level);if(!l||(unit&&!units.has(unit)))return null;const u=units.get(unit);return {title:unit?{en:`${u.title.en} (${l.title.en})`,ar:`${u.title.ar} (${l.title.ar})`}:{en:`KAD LEAD: ${l.title.en}`,ar:`KAD LEAD: ${l.title.ar}`},content:()=>[l,base.lead.units],minutes:unit?u.lesson+u.exercise:base.lead.units.reduce((n,x)=>n+x.lesson+x.exercise,0),path:`/lead/${level}${unit?`/${unit}`:""}`};}
    if(kind==="video"){const v=videos.get(ref);return v?{title:v.title,content:()=>v,minutes:0,path:`/knowledge/video/${ref}`,video:v}:null;}
    if(kind==="template"){const t=templates.get(ref);return t?{title:t.title,content:()=>t,minutes:0,path:`/resources/${ref}`}:null;}
    if(kind==="sample"){const s=samples.get(ref);return s?{title:s.title,content:()=>s,minutes:0,path:`/knowledge/sample/${ref}`}:null;}
    return null;
  }
  function get(kind,ref){
    const item=find(kind,ref);if(!item)return null;const key=`${kind}:${ref}`,stamp=kind==="lesson"&&item.team?null:key;let revision=stamp&&cache.get(stamp);
    if(!revision){revision=print(item.content());if(stamp)cache.set(stamp,revision);}const {content:_,...rest}=item;return {kind,ref,revision,...rest};
  }
  return {
    get,byUnit:unit=>{const {kind,ref}=splitRef(unit);return get(kind,ref);},assignable:unit=>{const {kind,ref}=splitRef(unit);return (kind==="lesson"||kind==="case"||(kind==="lead"&&ref.includes(".")))&&Boolean(find(kind,ref));},
    title:unit=>{const {kind,ref}=splitRef(unit);return find(kind,ref)?.title||{en:ref,ar:ref};},
    list:()=>[...library.catalog.lessons.map(l=>["lesson",l.id]),...[...studies.keys()].map(id=>["case",id]),...[...levels.keys()].map(id=>["lead",id]),...[...videos.keys()].map(id=>["video",id]),...[...templates.keys()].map(id=>["template",id]),...[...samples.keys()].map(id=>["sample",id])].map(([k,r])=>get(k,r)).filter(Boolean),
    study:ref=>studies.get(ref)||null,score(ref,path){const s=studies.get(ref),now=follow(s,path);return now.done&&now.turns.length===path.length?{points:now.points,max:now.turns.reduce((n,t)=>n+Math.max(...t.step.choices.map(c=>c.points)),0),end:now.at}:null;},
    unit:id=>units.get(id)||null,
    // A course, a track, a specialization or a level as a list of single items.
    expand(kind,ref){
      const lessons=a=>a?.modules.filter(m=>m.id!=="advanced").flatMap(m=>m.lessons)||[];
      if(kind==="course")return lessons(library.academy(ref));if(kind==="track")return base.tracks.find(t=>t.id===ref)?.lessons||[];if(kind==="spec")return [...new Set((base.specializations.find(s=>s.id===ref)?.courses||[]).flatMap(c=>lessons(library.academy(c))))];
      if(kind==="lead")return levels.has(ref)?[...units.keys()].map(u=>`lead:${ref}.${u}`):[];return [];
    }
  };
}
