// Fast checks without a browser: code, content and configuration. Run before every commit: npm run check
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {contentFiles} from "../backend/lib/content-output.mjs";
import {loadContent} from "../backend/lib/content-source.mjs";
import {MAP_FILE,curriculumMap} from "./curriculum.mjs";
import {lint} from "./lint.mjs";
const root=resolve(import.meta.dirname,".."),read=name=>readFileSync(resolve(root,name),"utf8"),problems=[...lint()];
let content=null;try{content=loadContent({fresh:true});contentFiles();}catch(error){problems.push(error.message);}
if(content&&readFileSync(MAP_FILE,"utf8").replaceAll("\r\n","\n")!==curriculumMap(content))problems.push("docs/CURRICULUM_MAP.md does not match the content. Run: npm run curriculum");
// The same security headers must stand in every place that serves the site.
const csp=/default-src 'self'[^"\n]*/,policies={"public/_headers":read("public/_headers").match(csp)?.[0]?.trim(),"vercel.json":JSON.parse(read("vercel.json")).headers[0].headers.find(h=>h.key==="Content-Security-Policy")?.value,"backend/server.mjs":read("backend/server.mjs").match(/csp="([^"]+)"/)?.[1]};
if(new Set(Object.values(policies)).size!==1)problems.push(`The Content-Security-Policy differs between ${Object.keys(policies).join(", ")}`);
// Settings that the program reads must be explained in the example file.
const example=read(".env.example"),used=new Set();for(const file of ["backend/server.mjs","backend/db.mjs","backend/backup.mjs","backend/restore.mjs","backend/bootstrap.mjs","backend/lib/ai.mjs","backend/lib/oidc.mjs","backend/lib/delivery.mjs"])for(const [name] of read(file).matchAll(/\bKAD_[A-Z_]+\b/g))used.add(name);
for(const name of used)if(!new RegExp(`^#? ?${name}=`,"m").test(example))problems.push(`.env.example does not mention ${name}`);
for(const [name] of example.matchAll(/^KAD_[A-Z_]*(?:KEY|SECRET|PASSWORD|SMTP_URL|WEBHOOK)=\S+/gm))problems.push(`.env.example holds a value for ${name.split("=")[0]}`);
if(problems.length){console.error(problems.join("\n"));console.error(`\n${problems.length} problems`);process.exit(1);}
const lessons=content.lessons.map(l=>l.lesson),count=list=>list.length;
console.log(JSON.stringify({release:JSON.parse(read("package.json")).version,academies:count(content.academies),lessons:count(lessons),lessonHours:Math.round(lessons.reduce((n,l)=>n+l.minutes,0)/60),lessonQuestions:lessons.reduce((n,l)=>n+l.check.length,0),videos:count(content.clips)+count(content.library.lessons),videoQuestions:Object.values(content.libraryQuestions).flat().length,sectorQuestions:content.sectors.reduce((n,s)=>n+s.check.length,0),simulations:count(content.simulations),cases:count(content.cases),prompts:count(content.prompts),templates:count(content.templates),glossary:count(content.glossary),guides:count(content.articles),skills:count(content.skills),departments:count(content.departments),stages:count(content.stages),careers:count(content.careers),journeys:count(content.journeys),sectors:count(content.sectors),specializations:count(content.specializations),sources:count(content.sources),studies:count(content.studies),leadLevels:count(content.lead.levels),samples:count(content.samples),rehearsals:count(content.talks),specialistReview:lessons.filter(l=>l.review==="specialist").length,status:"ok"},null,1));
