// Team mode: serves the built application and the API from one address.
import {deliveryConfig} from "./lib/delivery.mjs";
import {createServer} from "node:http";
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {extname,resolve,sep} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {gzipSync} from "node:zlib";
import {ApiError,createApi} from "./api.mjs";
import {openDatabase} from "./db.mjs";
import {aiConfig} from "./lib/ai.mjs";
import {checkEnvironment,fileLog} from "./lib/environment.mjs";
import {createOidc,oidcConfig} from "./lib/oidc.mjs";

const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json; charset=utf-8",".png":"image/png",".svg":"image/svg+xml",".woff2":"font/woff2",".txt":"text/plain; charset=utf-8",".webmanifest":"application/manifest+json; charset=utf-8"};
const csp="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; frame-src https://www.youtube-nocookie.com; connect-src 'self' https://medyprhhhivwbfupfrha.supabase.co wss://medyprhhhivwbfupfrha.supabase.co; manifest-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
const baseHeaders={"Content-Security-Policy":csp,"Cross-Origin-Opener-Policy":"same-origin","Cross-Origin-Resource-Policy":"same-origin","Permissions-Policy":"camera=(), microphone=(), geolocation=()","Referrer-Policy":"strict-origin-when-cross-origin","X-Content-Type-Options":"nosniff","X-Frame-Options":"DENY","X-Robots-Tag":"noindex, nofollow"};
const defaultDist=resolve(fileURLToPath(new URL("../dist",import.meta.url)));

export function createTeamServer({dataDir,dist=defaultDist,secureCookie=false,origin="",trustProxy=false,ai,oidc=null,delivery,deliveryDelay,environment="",log=error=>console.error(error),access=null}={}){
  const database=openDatabase(dataDir),api=createApi(database,{secureCookie,origin,trustProxy,ai,oidc,delivery,deliveryDelay,environment,log}),distRoot=resolve(dist),files=new Map(),hits=new Map();
  const headers=secureCookie?{...baseHeaders,"Strict-Transport-Security":"max-age=15552000"}:baseHeaders;let active=0,closing=false;
  function sendJson(res,status,data,extra={}){res.writeHead(status,{...headers,"Cache-Control":"no-store","Content-Type":"application/json; charset=utf-8",Vary:"Accept-Language, Cookie",...extra});res.end(status===204?undefined:JSON.stringify(data));}
  const sendError=(res,status,code,message,details=null)=>sendJson(res,status,{error:{code,message,...(details?{details}:{})}});
  async function loadFile(name){
    if(files.has(name))return files.get(name);const file=resolve(distRoot,name);if(!file.startsWith(distRoot+sep))return null;
    let data;try{data=await readFile(file);}catch(error){if(["ENOENT","EISDIR","ENOTDIR"].includes(error.code))return null;throw error;}
    // The browser talks to an API only when the page says that there is one.
    if(name==="index.html")data=Buffer.from(data.toString("utf8").replace('name="kad-mode" content="personal"','name="kad-mode" content="team"'));
    if(name==="index.html"&&api.context.staff.enabled)data=Buffer.from(data.toString().replace("</head>",'<meta name="kad-staff" content="yes"></head>'));
    const type=mime[extname(file)]||"application/octet-stream",entry={data,type,etag:`"${createHash("sha256").update(data).digest("base64url").slice(0,22)}"`,gzip:/text|json|javascript|svg/.test(type)?gzipSync(data):null};files.set(name,entry);return entry;
  }
  async function serveStatic(req,res,url){
    if(!["GET","HEAD"].includes(req.method)){res.writeHead(405,{...headers,Allow:"GET, HEAD"});res.end();return;}
    let name;try{name=decodeURIComponent(url.pathname.slice(1))||"index.html";}catch{return sendError(res,400,"PATH","Invalid path");}
    // Answer keys never leave a team server: tests are graded here. Source maps are not served either.
    if(name.includes("\0")||/(^|\/)keys\//.test(name)||name.endsWith(".map"))return sendError(res,404,"NOT_FOUND","Not found");
    if(api.context.staff.enabled){
      if(name.includes("\\")||name.split("/").some(x=>!x||x==="."||x===".."))return sendError(res,404,"PATH","Invalid path");
      if(name.startsWith("content/")&&!["catalog.json","details.json"].includes(name.split("/").at(-1))){
        const session=api.currentSession(req);
        if(!session||session.user.must_change_password)return sendError(res,401,"AUTH_REQUIRED","Sign in");
        if(name.includes("/lessons/")){
          const path=await api.context.staff.info(session);
          if(!path.courses.includes(name.split("/").at(-1).split(".")[0]))return sendError(res,403,"OUT_OF_PATH","Outside your path");
        }
        const file=await loadFile(name);if(!file)return sendError(res,404,"PATH","Not found");
        res.writeHead(200,{...headers,"Cache-Control":"private, no-store","Content-Type":file.type});res.end(req.method==="HEAD"?undefined:file.data);return;
      }
    }
    const entry=await loadFile(name);if(!entry)return sendError(res,404,"NOT_FOUND","Not found");
    const cache=/^(?:(?:js|css|fonts|content)\/|assets\/icons-)/.test(name)?"public, max-age=31536000, immutable":name.startsWith("assets/")?"public, max-age=86400":"no-cache",reply={...headers,"Content-Type":entry.type,"Cache-Control":cache,ETag:entry.etag,Vary:"Accept-Encoding"};
    if(req.headers["if-none-match"]===entry.etag){res.writeHead(304,reply);res.end();return;}
    const zipped=entry.gzip&&/\bgzip\b/.test(String(req.headers["accept-encoding"]||"")),body=zipped?entry.gzip:entry.data;
    res.writeHead(200,{...reply,"Content-Length":body.length,...(zipped?{"Content-Encoding":"gzip"}:{})});res.end(req.method==="HEAD"?undefined:body);
  }
  // A simple brake against runaway scripts: 1,500 API calls a minute from one address. The minute begins with the
  // first call, not with the clock, so that a flood gets no second allowance at the change of the minute.
  function flooded(ip){const time=Date.now(),h=hits.get(ip);if(h&&time<h.end)return ++h.count>1500;if(hits.size>10000)hits.clear();hits.set(ip,{end:time+60000,count:1});return false;}
  const server=createServer(async(req,res)=>{
    const started=Date.now();active++;res.on("close",()=>{active--;if(access&&req.url?.startsWith("/api/"))access({time:new Date().toISOString(),method:req.method,path:req.url.split("?")[0].replace(/[a-z]+_[0-9a-f-]{36}/g,":id"),status:res.statusCode,ms:Date.now()-started});});
    try{
      let url;try{url=new URL(req.url||"/","http://localhost");}catch{return sendError(res,400,"PATH","Invalid path");}
      if(!url.pathname.startsWith("/api/"))return await serveStatic(req,res,url);
      if(flooded(api.context.address(req)))return sendJson(res,429,{error:{code:"RATE_LIMIT",message:"Too many requests"}},{"Retry-After":"60"});
      const result=await api.handle(req,url);
      if(result.raw){res.writeHead(200,{...headers,"Cache-Control":"no-store","Content-Type":result.type,"Content-Length":result.raw.length,"Content-Disposition":`attachment; filename="${result.file.replace(/[^\w.-]+/g,"_")}"; filename*=UTF-8''${encodeURIComponent(result.file)}`});res.end(result.raw);return;}
      sendJson(res,result.status||200,result.body,result.headers);
    }catch(error){
      if(res.headersSent){res.end();return;}
      if(error instanceof ApiError){if(error.status===413)res.setHeader("Connection","close");return sendError(res,error.status,error.code,error.message,error.details);}
      log(error);sendError(res,500,"INTERNAL","Unexpected server error");
    }
  });
  server.requestTimeout=60000;server.headersTimeout=20000;
  const timer=setInterval(()=>{try{api.housekeeping();}catch(error){log(error);}},10*60000);timer.unref();const post=setInterval(()=>api.deliver().catch(log),30000);post.unref();
  // Stops new requests, lets running ones finish, then closes the database.
  async function close(patience=10000){
    if(closing)return;closing=true;clearInterval(timer);clearInterval(post);const done=new Promise(resolve=>server.close(resolve));server.closeIdleConnections();
    const end=Date.now()+patience;while(active>0&&Date.now()<end)await new Promise(r=>setTimeout(r,25));server.closeAllConnections();await done;database.close();
  }
  return {server,database,api,close};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const env=process.env,host=env.KAD_TEAM_HOST||"127.0.0.1",port=Number(env.KAD_TEAM_PORT||env.PORT||3000),secureCookie=env.KAD_COOKIE_SECURE==="true",origin=(env.KAD_ORIGIN||"").replace(/\/+$/,"");
  const place=checkEnvironment(env);if(place.problems.length){console.error(`The service did not start:\n- ${place.problems.join("\n- ")}`);process.exit(1);}for(const w of place.warnings)console.warn(`Warning: ${w}`);
  const file=env.KAD_LOG_DIR?fileLog(env.KAD_LOG_DIR,Number(env.KAD_LOG_DAYS)||30):null,line=text=>file?file(text):console.log(text),fault=error=>{console.error(error);file?.(JSON.stringify({time:new Date().toISOString(),error:String(error.message).slice(0,300)}));};
  await readFile(resolve(defaultDist,"index.html")).catch(()=>{console.error("dist/ is missing. Run: npm ci && npm run build");process.exit(1);});
  const oidc=await createOidc(oidcConfig(env,origin)),team=createTeamServer({secureCookie,origin,trustProxy:env.KAD_TRUST_PROXY==="true",ai:aiConfig(env),oidc,delivery:deliveryConfig(env),environment:place.name,log:fault,access:env.KAD_LOG==="off"?null:entry=>line(JSON.stringify(entry))});
  if(team.database.upgradedFrom!==null)console.log(`The database was upgraded from version ${team.database.upgradedFrom}. The copy from before the upgrade is ${team.database.upgradeCopy}`);
  team.server.listen(port,host,()=>console.log(`KAD ELEVATE Team: http://${host}:${port}\nDatabase: ${team.database.databasePath}`));
  for(const signal of ["SIGINT","SIGTERM"])process.once(signal,()=>team.close().then(()=>process.exit(0)));
}
