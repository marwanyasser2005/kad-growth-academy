// Every page in both languages: one heading, no broken text, no sideways scrolling at any width, real icons,
// links that lead somewhere, and the automated accessibility rules in light and dark.
import {readFileSync,readdirSync} from "node:fs";
import {resolve} from "node:path";
import {accessible,assert,content,go,lessons,root,settle,staticSite} from "./kit.mjs";
import {PASSWORD,demoTeam} from "./team.mjs";
import {wrongCounts} from "../helpers/arabic.mjs";
let site,team;export const start=async()=>{[site,team]=await Promise.all([staticSite(),demoTeam()]);},stop=()=>Promise.all([site.close(),team.close()]);
const WIDTHS=[320,360,375,390,414,768,1024,1280,1366,1440,1920],sim=content.simulations[0].id,video=content.library.lessons[0].id;
export const PERSONAL=["/","/learning","/learning?tab=saved","/academies","/academies/soft","/academies/ai","/tracks/lead","/specializations","/specializations/team-leadership","/lesson/connect-listen","/lesson/aie-rfi","/play/connect-listen","/play/inv-prototype","/test/module/soft.communicate","/test/final/ai","/test/base/ai","/plan","/plan/idp","/plan?tab=goals","/plan?tab=list","/career","/onboarding","/mentoring","/skills","/skills?tab=rate","/skills?tab=about","/skills/communication","/practice",`/practice/sim/${sim}`,"/practice/case/case-1","/practice/challenge","/cases","/cases/dd-freeze","/cases/last-48-hours","/lead","/lead/principal","/lead/support","/lead/team-leader/handover","/lead/principal/delegation","/lead/workshop/delegation","/lead/workshop/flagship","/lead/experiment","/ai","/ai/prompts","/ai/prompts/rfi-draft","/ai/checker","/ai/documents",
  "/knowledge","/knowledge/glossary","/knowledge/sectors","/knowledge/sectors/healthcare","/knowledge/departments","/knowledge/departments/mep","/knowledge/videos",`/knowledge/video/${video}`,"/knowledge/video/hyatt-regency",`/knowledge/guide/${content.articles[0].id}`,"/knowledge/people","/knowledge/workshops","/resources","/resources/rfi","/innovation","/innovation?new=1","/progress","/achievements","/certificate/soft","/certificate/track.lead","/certificate/spec.team-leadership","/notes","/search?q=BIM","/notifications","/profile","/settings","/help","/about","/company","/sources","/privacy","/terms","/signin","/nothing-here"];
const TEAM={employee:["/","/learning","/plan","/onboarding","/mentoring","/skills","/skills/coordination","/knowledge","/knowledge/write","/knowledge/workshops","/knowledge/people","/innovation","/ai/documents","/achievements","/profile","/notifications","/notifications?tab=settings","/team/evidence?mine=1","/learning?tab=assigned"],manager:["/team","/team/evidence","/team/assign"],hr:["/analytics","/analytics?tab=overview","/analytics?tab=results","/analytics?tab=rows","/analytics?tab=definitions","/studio","/studio?tab=library","/studio?tab=reports","/studio?tab=files","/studio/lesson/connect-listen","/studio/approvals","/insights","/insights?tab=skills","/insights?tab=quality","/insights?tab=successors","/insights?tab=meaning","/pilot","/admin/company","/admin/departments","/admin/targets","/admin/rules"],admin:["/admin","/admin/people","/admin/features","/admin/audit"]};
const sprite=readdirSync(resolve(root,"dist/assets")).find(f=>/^icons-.*\.svg$/.test(f)),icons=new Set([...readFileSync(resolve(root,"dist/assets",sprite),"utf8").matchAll(/<symbol id="([^"]+)"/g)].map(m=>m[1]));
// Looks at the open page as a whole. Returns the addresses that it links to.
async function inspect(page,where){
  const p=await page.evaluate(()=>({h1:document.querySelectorAll("#main h1").length,text:document.querySelector("#main").innerText,uses:[...document.querySelectorAll("use")].map(u=>u.getAttribute("href").split("#")[1]),links:[...document.querySelectorAll('a[href^="#/"]')].map(a=>a.getAttribute("href").slice(1)),unnamed:[...document.querySelectorAll("button,a[href]")].filter(e=>e.offsetParent&&!(e.textContent.trim()||e.getAttribute("aria-label")||e.getAttribute("aria-labelledby")||e.title||e.querySelector("img[alt]:not([alt=''])"))).map(e=>e.outerHTML.slice(0,120)),images:[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src),dir:document.documentElement.dir,lang:document.documentElement.lang}));
  if(p.lang==="ar")assert.deepEqual(wrongCounts(p.text),[],`${where}: number and noun`);
  assert.equal(p.h1,1,`${where}: one main heading`);assert(!/undefined|\[object |NaN|Infinity|\$\{|null%/.test(p.text),`${where}: broken text ${/.{0,30}(undefined|\[object |NaN|Infinity|\$\{|null%).{0,30}/.exec(p.text)?.[0]}`);assert.deepEqual([...new Set(p.uses)].filter(i=>!icons.has(i)),[],`${where}: icons`);assert.deepEqual(p.unnamed,[],`${where}: controls without a name`);assert.deepEqual(p.images,[],`${where}: images`);assert.equal(p.dir,p.lang==="ar"?"rtl":"ltr");return p.links;
}
async function fits(page,where,widths=WIDTHS){
  for(const width of widths){await page.setViewportSize({width,height:820});const over=await page.evaluate(()=>{const wide=document.documentElement.scrollWidth-document.documentElement.clientWidth;if(wide<=1)return "";const rtl=document.documentElement.dir==="rtl";return `${wide}px, ${[...document.querySelectorAll("#main *,.head *")].filter(e=>{const r=e.getBoundingClientRect();if(!r.width||!(rtl?r.left<-1:r.right>innerWidth+1))return false;for(let up=e.parentElement;up&&up.id!=="main";up=up.parentElement)if(getComputedStyle(up).overflowX!=="visible")return false;return true;}).slice(0,3).map(e=>`${e.tagName}.${e.className}`).join(" ")}`;});assert.equal(over,"",`${where} at ${width} px`);}
}
const known=new Set();
export const checks={
  ...Object.fromEntries(["ar","en"].map(language=>[`every page of personal mode is whole and fits eleven widths (${language})`,async({open})=>{
    const page=await open(site.url,{language});for(const route of PERSONAL){await page.setViewportSize({width:1366,height:900});await go(page,route);for(const l of await inspect(page,`${language} ${route}`))known.add(l);await fits(page,`${language} ${route}`);}
  }])),
  ...Object.fromEntries([["ar","light",1366],["en","dark",1366],["ar","dark",390],["en","light",390]].map(([language,colorScheme,width])=>[`accessibility rules: ${language}, ${colorScheme}, ${width} px`,async({open})=>{
    const page=await open(site.url,{language,colorScheme,viewport:{width,height:860},hasTouch:width<800,isMobile:width<800});const found=[];for(const route of PERSONAL){await go(page,route);await accessible(page,route,found);}assert.deepEqual(found,[]);
  }])),
  ...Object.fromEntries(["ar","en"].map((language,i)=>[`every lesson is whole and fits a phone and a desktop (${language})`,async({open})=>{
    const page=await open(site.url,{language});for(const [n,l] of lessons.entries()){await go(page,`/lesson/${l.id}`);await inspect(page,`${language} ${l.id}`);await fits(page,`${language} ${l.id}`,n%2===i?[320,1280]:[390,1024]);}
  }])),
  ...Object.fromEntries(Object.entries(TEAM).map(([user,routes],i)=>[`team pages of the role ${user} are whole, fit and pass the rules`,async({open})=>{
    const language=i%2?"en":"ar",page=await open(team.url,{user,password:PASSWORD,language,colorScheme:i%2?"dark":"light"}),found=[];for(const route of routes){await page.setViewportSize({width:1366,height:900});await go(page,route);await inspect(page,`${user} ${route}`);await accessible(page,route,found);await fits(page,`${user} ${route}`);await accessible(page,`${route} at 1920 px`,found);await page.setViewportSize({width:390,height:820});await settle(page);await accessible(page,`${route} at 390 px`,found);}assert.deepEqual([...new Set(found)],[]);
    await page.click('.head [data-action="language"]').catch(()=>{});await settle(page);
  }])),
  async "the fonts load, and sizes and line heights follow the type scale"({open}){
    const between=(value,[low,high],what)=>assert(value>=low&&value<=high,`${what}: ${value}, expected ${low} to ${high}`);
    for(const language of ["ar","en"])for(const width of [1366,390]){
      const page=await open(site.url,{language,viewport:{width,height:900},...(width<800?{isMobile:true,hasTouch:true}:{})}),phone=width<800,where=`${language} ${width}`;await go(page,"/lesson/connect-listen");await page.evaluate(()=>document.fonts.ready);
      const m=await page.evaluate(()=>{const px=(s,p="fontSize")=>{const e=[...document.querySelectorAll(s)].find(x=>x.offsetParent);return e?parseFloat(getComputedStyle(e)[p]):null;},text=[...document.querySelectorAll("#main *")].filter(e=>e.offsetParent&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()));
        return {fonts:[...document.fonts].filter(f=>f.status==="loaded").map(f=>`${f.family.replace(/"/g,"")} ${f.weight}`),h1:px("#main h1"),h2:px("#main .lesson-body h2"),body:px("#main .prose"),line:px("#main .prose","lineHeight")/px("#main .prose"),field:px("#main textarea"),small:Math.min(...text.map(e=>parseFloat(getComputedStyle(e).fontSize))),spaced:text.filter(e=>getComputedStyle(e).letterSpacing!=="normal").length};});
      const need=language==="ar"?["Alexandria 100 900","IBM Plex Sans Arabic 100 500"]:["Plus Jakarta Sans 200 800"];for(const f of need)assert(m.fonts.some(x=>x.startsWith(f)),`${where}: ${f} did not load, only ${m.fonts}`);
      between(m.h1,phone?[24,30]:[30,44],`${where} page heading`);between(m.h2,phone?[20,22]:[22,26],`${where} section heading`);between(m.body,[16,18],`${where} body`);between(m.line,language==="ar"?[1.75,2]:[1.5,1.7],`${where} line height`);between(m.field,[16,18],`${where} form text`);between(m.small,[12.5,18],`${where} smallest text`);if(language==="ar")assert.equal(m.spaced,0,`${where}: letter spacing breaks Arabic`);
    }
  },
  async "every link inside the academy leads to a page"({open}){
    const page=await open(site.url);for(const route of ["/","/academies","/academies/soft","/tracks/lead","/knowledge","/resources","/practice","/skills","/career","/help","/about","/lesson/connect-listen","/lesson/aie-rfi","/knowledge/sectors/healthcare","/knowledge/departments/mep","/onboarding"]){await go(page,route);for(const l of await inspect(page,route))known.add(l);}
    for(const s of content.specializations)known.add(`/specializations/${s.id}`);for(const t of content.tracks)known.add(`/certificate/track.${t.id}`);for(const id of ["lead","digital","ai","aieng","practice","pm","data","security","business","innovation","onboarding"])known.add(`/academies/${id}`);
    for(const link of [...known]){await go(page,link);assert(!/This page does not exist/.test(await page.locator("#main").innerText()),link);}assert(known.size>80,String(known.size));
  },
  async "large text, strong contrast and zoom to 200 percent keep the layout"({open}){
    const page=await open(site.url,{language:"ar"});await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem("kad-growth.open.v4"));s.prefs.textSize="large";s.highContrast=true;localStorage.setItem("kad-growth.open.v1",JSON.stringify(s));});await page.reload();await page.waitForSelector("#side");for(const route of ["/","/lesson/connect-listen","/skills","/plan","/ai/prompts/rfi-draft","/settings"]){await go(page,route);await fits(page,`large ${route}`,[320,390,683,1366]);await accessible(page,`large ${route}`);}
  }
};
