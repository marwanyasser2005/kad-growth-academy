import {createServer} from "node:http";
import {createHash} from "node:crypto";
import {gzipSync} from "node:zlib";
import {readFile} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {openDatabase} from "./db.mjs";
import {createApi,ApiError} from "./api.mjs";

const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json; charset=utf-8",".png":"image/png",".svg":"image/svg+xml",".woff2":"font/woff2",".txt":"text/plain; charset=utf-8",".webmanifest":"application/manifest+json; charset=utf-8"};
const csp="default-src 'self'; script-src 'self' 'unsafe-inline' https://www.youtube.com https://s.ytimg.com; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: https://i.ytimg.com; frame-src https://www.youtube-nocookie.com https://www.youtube.com; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
const baseHeaders={"Content-Security-Policy":csp,"Cross-Origin-Opener-Policy":"same-origin","Cross-Origin-Resource-Policy":"same-origin","Permissions-Policy":"camera=(), microphone=(), geolocation=()","Referrer-Policy":"strict-origin-when-cross-origin","X-Content-Type-Options":"nosniff","X-Frame-Options":"DENY","X-Robots-Tag":"noindex, nofollow"};
const distRoot=resolve(fileURLToPath(new URL("../dist",import.meta.url)));

export function createTeamServer({dataDir,secureCookie=false,origin="",trustProxy=false,log=console.error}={}){
 const database=openDatabase(dataDir),api=createApi(database,{secureCookie,origin,trustProxy});
 const headers=secureCookie?{...baseHeaders,"Strict-Transport-Security":"max-age=15552000"}:baseHeaders;
 const files=new Map();
 function sendJson(res,status,data,extra={}){res.writeHead(status,{...headers,"Cache-Control":"no-store","Content-Type":"application/json; charset=utf-8",...extra});res.end(JSON.stringify(data));}
 async function loadFile(relative){
  if(files.has(relative))return files.get(relative);
  const file=resolve(distRoot,relative);if(!file.startsWith(distRoot+sep))return null;
  let data;try{data=await readFile(file);}catch(error){if(["ENOENT","EISDIR"].includes(error.code))return null;throw error;}
  const type=mime[extname(file)]||"application/octet-stream",entry={data,type,etag:`"${createHash("sha256").update(data).digest("base64url").slice(0,22)}"`,gzip:/text|json|javascript|svg/.test(type)?gzipSync(data):null};
  files.set(relative,entry);return entry;
 }
 async function serveStatic(req,res,url){
  if(!["GET","HEAD"].includes(req.method)){res.writeHead(405,{...headers,Allow:"GET, HEAD"});res.end();return;}
  let relative;try{relative=decodeURIComponent(url.pathname.slice(1))||"index.html";}catch{return sendJson(res,400,{error:{code:"PATH",message:"Invalid path"}});}
  if(relative.includes("\0"))return sendJson(res,400,{error:{code:"PATH",message:"Invalid path"}});
  const entry=await loadFile(relative);
  if(!entry)return sendJson(res,404,{error:{code:"NOT_FOUND",message:"Not found"}});
  const cache=relative.startsWith("fonts/")?"public, max-age=31536000, immutable":relative.startsWith("assets/")?"public, max-age=86400":"no-cache";
  const reply={...headers,"Content-Type":entry.type,"Cache-Control":cache,ETag:entry.etag,Vary:"Accept-Encoding"};
  if(req.headers["if-none-match"]===entry.etag){res.writeHead(304,reply);res.end();return;}
  const zipped=entry.gzip&&/\bgzip\b/.test(String(req.headers["accept-encoding"]||"")),body=zipped?entry.gzip:entry.data;
  res.writeHead(200,{...reply,"Content-Length":body.length,...(zipped?{"Content-Encoding":"gzip"}:{})});res.end(req.method==="HEAD"?undefined:body);
 }
 const server=createServer(async(req,res)=>{
  try{
   let url;try{url=new URL(req.url||"/","http://localhost");}catch{return sendJson(res,400,{error:{code:"PATH",message:"Invalid path"}});}
   if(!url.pathname.startsWith("/api/"))return await serveStatic(req,res,url);
   const result=await api.handle(req,url);sendJson(res,result.status||200,result.body,result.headers);
  }catch(error){
   if(res.headersSent){res.end();return;}
   if(error instanceof ApiError)return sendJson(res,error.status,{error:{code:error.code,message:error.message}});
   log(error);sendJson(res,500,{error:{code:"INTERNAL",message:"Unexpected server error"}});
  }
 });
 server.requestTimeout=30000;
 const timer=setInterval(()=>{try{api.housekeeping();}catch(error){log(error);}},10*60000);timer.unref();
 return {server,database,close:()=>new Promise(done=>{clearInterval(timer);server.close(()=>{database.close();done();});server.closeAllConnections();})};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const host=process.env.KAD_TEAM_HOST||"127.0.0.1",port=Number(process.env.KAD_TEAM_PORT||process.env.PORT||3000),secureCookie=process.env.KAD_COOKIE_SECURE==="true";
 const team=createTeamServer({secureCookie,origin:(process.env.KAD_ORIGIN||"").replace(/\/+$/,""),trustProxy:process.env.KAD_TRUST_PROXY==="true"});
 if(!["127.0.0.1","localhost","::1"].includes(host)&&!secureCookie)console.warn("Warning: the service accepts outside connections without secure cookies. Put it behind HTTPS and set KAD_COOKIE_SECURE=true.");
 team.server.listen(port,host,()=>console.log(`KAD ELEVATE Team listening on http://${host}:${port}\nDatabase: ${team.database.databasePath}`));
 for(const signal of ["SIGINT","SIGTERM"])process.once(signal,()=>team.close().then(()=>process.exit(0)));
}
