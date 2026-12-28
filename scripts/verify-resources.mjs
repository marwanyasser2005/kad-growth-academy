// Looks up the title of every public video through YouTube's oEmbed service, and asks every source page for its
// headers. Needs an internet connection. It shows that an address exists. It does not check playback, captions,
// licences or whether a lesson still fits the page: a person does that.  npm run verify:sources [-- video]
import {mkdirSync,writeFileSync} from "node:fs";
import {resolve} from "node:path";
import {loadContent} from "../backend/lib/content-source.mjs";
const root=resolve(import.meta.dirname,".."),{sources,company,clips,library,lessons}=loadContent(),rows=[];
// The video library, the clips of the courses, and videos inside a lesson.
const videos=[...library.lessons,...clips.map(c=>({id:c.id,youtubeId:c.youtube})),...lessons.map(l=>l.lesson).filter(l=>l.video).map(l=>({id:`${l.id} (lesson)`,youtubeId:l.video.youtubeId}))];
// Links on the company page, each address once.
const links=[...new Set(JSON.stringify(company).match(/https:\/\/[^"\\]+/g))].map(url=>({id:url.replace(/^https:\/\/[^/]+\/?/,"")||"home",url}));
const video=async v=>{const url=new URL("https://www.youtube.com/oembed");url.searchParams.set("url",`https://www.youtube.com/watch?v=${v.youtubeId}`);url.searchParams.set("format","json");const r=await fetch(url,{signal:AbortSignal.timeout(10000)});if(!r.ok)return {status:r.status};const data=await r.json();return {status:200,title:data.title,author:data.author_name};};
const page=async s=>{let r=await fetch(s.url,{method:"HEAD",signal:AbortSignal.timeout(10000),redirect:"follow"});if([403,405,501].includes(r.status))r=await fetch(s.url,{signal:AbortSignal.timeout(10000),redirect:"follow"});return {status:r.status,...(r.url!==s.url?{movedTo:r.url}:{})};};
const only=process.argv[2]||"";for(const [kind,list,look] of [["video",videos,video],["source",sources,page],["company",links,page]].filter(([kind])=>!only||kind===only))for(const item of list){let result;try{result=await look(item);}catch(error){result={status:0,error:error.cause?.code||error.name};}rows.push({kind,id:item.id,...result});console.log(`${result.status===200?"ok   ":"check"} ${kind} ${item.id} ${result.status||result.error}`);}
mkdirSync(resolve(root,"tmp"),{recursive:true});const file=resolve(root,"tmp/source-check.json");writeFileSync(file,JSON.stringify({checkedAt:new Date().toISOString(),rows},null,1));
const open=rows.filter(r=>r.status!==200).length;console.log(`${rows.length-open} of ${rows.length} answered. Details: ${file}`);if(open)process.exitCode=1;
