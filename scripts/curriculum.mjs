// Writes docs/CURRICULUM_MAP.md from the content files: npm run curriculum
// "npm run check" fails when the document no longer matches the content.
import {writeFileSync} from "node:fs";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {loadContent} from "../backend/lib/content-source.mjs";
import {skillTargets} from "../src/core/skills.mjs";
export const MAP_FILE=resolve(import.meta.dirname,"../docs/CURRICULUM_MAP.md");
const both=t=>`${t.en} · ${t.ar}`,cell=text=>String(text).replaceAll("|","/"),row=cells=>`| ${cells.map(cell).join(" | ")} |`,table=(head,rows)=>[row(head),row(head.map(()=>"---")),...rows.map(row)].join("\n");
export function curriculumMap(content=loadContent()){
  const lessons=new Map(content.lessons.map(l=>[l.lesson.id,l.lesson])),skill=new Map(content.skills.map(s=>[s.id,s.title.en])),names=ids=>ids.map(id=>lessons.get(id)?.title.en||id).join("; "),hours=list=>(list.reduce((n,l)=>n+l.minutes,0)/60).toFixed(1);
  const academies=content.academies.map(a=>({...a,list:a.modules.flatMap(m=>m.lessons).map(id=>lessons.get(id))})),special=[...lessons.values()].filter(l=>l.review==="specialist"),stages=[...content.stages].sort((a,b)=>a.rank-b.rank);
  return `# Curriculum map

This file is written by \`npm run curriculum\` from the content folder. Do not edit it by hand.

${academies.length} academies, ${lessons.size} lessons, ${hours([...lessons.values()])} hours, ${[...lessons.values()].reduce((n,l)=>n+l.check.length,0)} lesson questions. Every lesson has ideas, a worked situation, a weak and a better example, steps, an activity, a check, a task at work and three points to remember, in Arabic and English.

Levels: L1 foundation, L2 application, L3 independent practice, L4 advanced. **S** marks a lesson that a technical specialist of the company must review before it is used as guidance for project work.

${table(["Code","Academy","Modules","Lessons","Hours","Questions"],academies.map(a=>[a.code,both(a.title),a.modules.length,a.list.length,hours(a.list),a.list.reduce((n,l)=>n+l.check.length,0)]))}

${academies.map(a=>`## ${a.code} · ${both(a.title)}

${a.summary.en}

${a.modules.map((m,i)=>`**${i+1}. ${both(m.title)}**

${table(["Lesson","Title","Level","Min","Skills",""],m.lessons.map(id=>lessons.get(id)).map(l=>[`\`${l.id}\``,both(l.title),l.level,l.minutes,l.skills.map(s=>skill.get(s)).join(", "),l.review==="specialist"?"S":""]))}`).join("\n\n")}`).join("\n\n")}

## Department paths

${content.departments.length} paths. Each one joins shared core lessons with the technical, digital and AI lessons below. "Published" means that the service is named on the company website. "Proposed" means that the academy suggests it. Neither is a confirmed organisation chart; HR confirms or changes it in Administration.

${table(["Department","Status","Skills","Technical","Digital","AI"],content.departments.map(d=>[both(d.title),d.status==="published"?"Published":"Proposed",d.skills.map(s=>skill.get(s)).join("; "),names(d.technical),names(d.digital),names(d.ai)]))}

## Career stages

${table(["Stage","Used for","Lesson levels","Added lessons"],stages.map(s=>[both(s.title),s.summary.en,s.levels.join(", "),names(s.lessons)]))}

## Career paths

${content.careers.map(c=>`- **${both(c.title)}**: ${c.roles.map(r=>r.title.en).join(" → ")}`).join("\n")}

## Tracks kept from releases 2 and 3

${content.tracks.map(t=>`- **${t.code}** ${both(t.title)}: ${t.lessons.length} lessons`).join("\n")}

## Proposed skill targets

Levels 1 to 5 by career stage for a person in Architecture, as an example. The rule is in \`src/core/skills.mjs\`. The company can replace every number in Administration.

${(()=>{const d=content.departments.find(x=>x.id==="architecture"),by=stages.map(s=>skillTargets({department:d,rank:Number(s.rank)})),ids=content.skills.map(s=>s.id).filter(id=>by.some(t=>t[id]));return table(["Skill",...stages.map(s=>s.title.en)],ids.map(id=>[skill.get(id),...by.map(t=>t[id]?.level||"–")]));})()}

## Skills

${table(["Skill","Group","Lessons"],content.skills.map(s=>[both(s.title),s.group,[...lessons.values()].filter(l=>l.skills.includes(s.id)).length]))}

## Waiting for a specialist

${special.map(l=>`- \`${l.id}\` ${both(l.title)}`).join("\n")}
`;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){writeFileSync(MAP_FILE,curriculumMap());console.log(`Written: ${MAP_FILE}`);}
