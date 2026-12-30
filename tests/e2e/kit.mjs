// Shared tools of the browser tests: servers, pages and small helpers.
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";
import {readFile} from "node:fs/promises";
import {createServer} from "node:http";
import {extname,resolve,sep} from "node:path";
import assert from "node:assert/strict";
import {loadContent} from "../../backend/lib/content-source.mjs";
import {answerFor} from "../helpers/answers.mjs";
const require=createRequire(import.meta.url);const {chromium}=require("playwright");
export {assert,chromium};
export const root=resolve(import.meta.dirname,"../.."),content=loadContent(),lessons=content.lessons.map(l=>l.lesson),keys=Object.assign({},...content.lessons.map(l=>l.keys));
export let axeSource="";try{axeSource=readFileSync(require.resolve("axe-core/axe.min.js"),"utf8");}catch{console.log("axe-core is not installed: the accessibility rules are skipped");}
const mime={".txt":"text/plain; charset=utf-8",".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json",".svg":"image/svg+xml",".png":"image/png",".woff2":"font/woff2",".webmanifest":"application/manifest+json"};
// The built site as a plain web server without an API: personal mode.
export async function staticSite(){
  const dist=resolve(root,"dist");let down=false;
  const server=createServer(async(req,res)=>{
    if(down){req.socket.destroy();return;}
    const path=decodeURIComponent(new URL(req.url,"http://x").pathname),file=resolve(dist,`.${path==="/"?"/index.html":path}`);
    try{if(!file.startsWith(dist+sep))throw new Error("outside");const data=await readFile(file);res.writeHead(200,{"content-type":mime[extname(file)]||"application/octet-stream","cache-control":"no-cache"});res.end(data);}catch{res.writeHead(404);res.end();}
  });
  await new Promise(done=>server.listen(0,"127.0.0.1",done));return {url:`http://127.0.0.1:${server.address().port}`,down:value=>{down=value;},close:()=>new Promise(done=>{server.closeAllConnections();server.close(done);})};
}
// Opens a page and collects everything that goes wrong in it. expected: patterns of errors that a test provokes.
export function browserKit(browser,problems){
  async function open(base,{language="en",setup=false,user=null,password="",path="",state=null,expected=[],workers="block",...options}={}){
    const context=await browser.newContext({viewport:{width:1366,height:900},reducedMotion:"reduce",serviceWorkers:workers,acceptDownloads:true,...options});context.setDefaultTimeout(8000);
    if(state)await context.addInitScript(([key,value])=>{if(!localStorage.getItem(key))localStorage.setItem(key,value);},["kad-growth.open.v1",typeof state==="string"?state:JSON.stringify(state)]);
    const page=await context.newPage();watch(page);const note=text=>{if(!expected.some(p=>p.test(text)))problems.push(`${user||"personal"} ${page.url().split("#")[1]||"/"}: ${text}`);};
    page.on("pageerror",error=>note(`page error: ${error.message}`));page.on("console",message=>{if(message.type()==="error"&&!/Failed to load resource/.test(message.text()))note(`console: ${message.text().slice(0,300)}`);});
    page.on("response",r=>{if(r.status()>=400)note(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`);});
    await page.goto(`${base}/${path?`#${path}`:""}`);await page.waitForSelector("#main h1");
    if(!state&&await page.locator('[data-action="pick-language"]').count()){await page.click(`[data-action="pick-language"][data-value="${language}"]`);await page.waitForSelector('[data-action="setup-skip"],form');if(!setup&&await page.locator('[data-action="setup-skip"]').count())await page.click('[data-action="setup-skip"]');await settle(page);}
    if(user){await go(page,"/signin");await page.fill("#si-email",`${user}@example.com`);await page.fill("#si-password",password);await page.click('form[data-form="signin"] [type="submit"]');await page.waitForFunction(()=>!location.hash.includes("signin"));await settle(page);}
    return page;
  }
  return {open};
}
// Waits until no request is on its way and the page has stopped changing for a moment.
const running=new WeakMap();
export function watch(page){const open=new Set();running.set(page,open);page.on("request",r=>{if(/^http/.test(r.url()))open.add(r);});for(const name of ["requestfinished","requestfailed"])page.on(name,r=>open.delete(r));}
export async function settle(page){
  for(const end=Date.now()+6000;Date.now()<end;){
    await page.evaluate(()=>new Promise(done=>{let quiet;const wait=()=>{clearTimeout(quiet);quiet=setTimeout(()=>{watch.disconnect();done();},50);},watch=new MutationObserver(wait);watch.observe(document.body,{childList:true,subtree:true});wait();setTimeout(()=>{watch.disconnect();done();},3000);}));
    if(!running.get(page)?.size)return;await new Promise(r=>setTimeout(r,20));
  }
}
export async function go(page,path){await page.evaluate(p=>{location.hash=`#${p}`;},path);await page.waitForFunction(()=>document.getElementById("app")?.dataset.renderedHash===location.hash);await settle(page);}
export const text=(page,selector)=>page.locator(selector).first().innerText();
export const saved=page=>page.evaluate(()=>{const id=localStorage.getItem("kad-growth.active-account"),base="kad-growth.open.v4";return JSON.parse(localStorage.getItem(id?`${base}.account.${id}`:base)||"null");});
export const toast=async page=>{await page.waitForSelector(".toast");return page.locator(".toast").first().innerText();};
// Answers the questions that are on the page, the way a person would: clicks, menus and arrows.
export async function answer(page,scope,questions,right=questions.length){
  for(const [i,q] of questions.entries()){
    const key=keys[q.id]||content.sectorKeys[q.id]||Object.values(content.libraryQuestions).flat().find(x=>x.question.id===q.id)?.key,value=answerFor(q,key,i<right),box=page.locator(`[id="${scope}-${q.id}"]`);
    const pick=id=>box.locator("label",{has:page.locator(`input[value="${id}"]`)}).click();
    if(q.type==="single")await pick(value);
    else if(q.type==="multi"){for(const o of q.options)if(await box.locator(`input[value="${o.id}"]`).isChecked()!==value.includes(o.id))await pick(o.id);}
    else if(q.type==="match"){for(const [n,l] of q.left.entries())await box.locator("select").nth(n).selectOption(value[l.id]);}
    else for(let target=0;target<value.length;target++)for(let guard=0;guard<10;guard++){
      const now=await box.locator('[data-dir="-1"]').evaluateAll(list=>list.map(b=>b.dataset.value));if(now[target]===value[target])break;await box.locator(`[data-dir="-1"][data-value="${value[target]}"]`).click();await settle(page);
    }
  }
}
export async function accessible(page,where,list=null){
  if(!axeSource)return;if(!await page.evaluate(()=>Boolean(globalThis.axe)))await page.evaluate(axeSource);
  const found=await page.evaluate(()=>globalThis.axe.run(document,{runOnly:["wcag2a","wcag2aa","wcag21a","wcag21aa","wcag22aa","best-practice"],resultTypes:["violations"],rules:{region:{enabled:false}}}).then(r=>r.violations.map(v=>`${v.id}: ${v.nodes.slice(0,2).map(n=>n.target.join(" ")).join(" | ")}`)));
  if(list)list.push(...found.map(f=>`${where}: ${f}`));else assert.deepEqual(found,[],where);
}
