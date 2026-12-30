// Browser tests against the built site. Run "npm run build" first, then: npm run test:e2e [-- part of a name]
// They need the package "playwright" and, for the accessibility rules, "axe-core". See .github/workflows/ci.yml.
import {existsSync} from "node:fs";
import {cpus} from "node:os";
import {resolve} from "node:path";
import {browserKit,chromium,root} from "./kit.mjs";
import * as pages from "./pages.mjs";
import * as personal from "./personal.mjs";
import * as team from "./team.mjs";
if(!existsSync(resolve(root,"dist/index.html"))){console.error("dist/ is missing. Run: npm run build");process.exit(1);}
const args=process.argv.slice(2).filter(a=>!a.startsWith("--")),only=args[0]||"",browser=await chromium.launch(process.env.KAD_TEST_CHROMIUM?{executablePath:process.env.KAD_TEST_CHROMIUM,args:["--no-sandbox","--disable-dev-shm-usage"]}:{}),started=Date.now(),queue=[],failed=[];
for(const [group,module] of Object.entries({personal,team,pages}))for(const [name,run] of Object.entries(module.checks))if(`${group}: ${name}`.toLowerCase().includes(only.toLowerCase()))queue.push({name:`${group}: ${name}`,run,module});
const modules=[...new Set(queue.map(q=>q.module))];await Promise.all(modules.map(m=>m.start()));
async function worker(){
  for(let job=queue.shift();job;job=queue.shift()){
    const problems=[],begin=Date.now(),contexts=[],kit=browserKit({newContext:async options=>{const c=await browser.newContext(options);contexts.push(c);return c;}},problems);
    try{await job.run(kit);if(problems.length)throw new Error([...new Set(problems)].slice(0,12).join("\n      "));console.log(`ok    ${job.name} (${((Date.now()-begin)/1000).toFixed(1)}s)`);}
    catch(error){failed.push(job.name);console.log(`FAIL  ${job.name}\n      ${String(error.message).slice(0,1600)}${problems.length?`\n      also: ${[...new Set(problems)].slice(0,5).join("\n      ")}`:""}\n      ${String(error.stack).split("\n").find(l=>/tests\/e2e\/(personal|team|pages)/.test(l))?.trim()||""}`);}
    await Promise.all(contexts.map(c=>c.close().catch(()=>{})));
  }
}
await Promise.all(Array.from({length:Math.max(2,Math.min(6,cpus().length))},worker));
await browser.close();await Promise.all(modules.map(m=>m.stop()));
console.log(failed.length?`\n${failed.length} failed`:`\nAll browser tests passed in ${((Date.now()-started)/1000).toFixed(0)} s`);process.exit(failed.length?1:0);
