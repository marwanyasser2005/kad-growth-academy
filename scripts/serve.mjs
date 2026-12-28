// Local web server for dist/. "--dev" rebuilds when a source file changes.
import http from "node:http";
import {watch} from "node:fs";
import {readFile,stat} from "node:fs/promises";
import {dirname,extname,resolve,sep} from "node:path";
import {fileURLToPath} from "node:url";
import {gzipSync} from "node:zlib";

const project=resolve(dirname(fileURLToPath(import.meta.url)),".."),dev=process.argv.includes("--dev");
const argument=name=>{const i=process.argv.indexOf(name);return i>=0?process.argv[i+1]:undefined;};
const root=resolve(project,argument("--dir")||"dist"),port=Number(argument("--port")||process.env.PORT||4173);
if(!Number.isInteger(port)||port<1||port>65535)throw new Error("Choose a valid port.");
if(dev){
  const {buildSite}=await import("./build.mjs");
  const rebuild=async()=>{try{const r=await buildSite({minify:false});console.log(`Rebuilt in ${r.milliseconds} ms`);}catch(error){console.error(error.message);}};
  await rebuild();let timer;
  for(const folder of ["src","content","public"])watch(resolve(project,folder),{recursive:true},()=>{clearTimeout(timer);timer=setTimeout(rebuild,150);});
}else await stat(resolve(root,"index.html")).catch(()=>{console.error("dist/ is missing. Run: npm ci && npm run build");process.exit(1);});
const mime={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".json":"application/json; charset=utf-8",".webmanifest":"application/manifest+json; charset=utf-8",".png":"image/png",".woff2":"font/woff2",".svg":"image/svg+xml",".txt":"text/plain; charset=utf-8",".map":"application/json"};
const headers=Object.fromEntries((await readFile(resolve(project,"public/_headers"),"utf8")).split(/\n(?=\S)/)[0].split("\n").slice(1).filter(Boolean).map(line=>{const i=line.indexOf(":");return [line.slice(0,i).trim(),line.slice(i+1).trim()];}));
const server=http.createServer(async(req,res)=>{
  if(!["GET","HEAD"].includes(req.method)){res.writeHead(405,{Allow:"GET, HEAD"});res.end();return;}
  try{
    let path=decodeURIComponent(new URL(req.url,"http://localhost").pathname);if(path.includes("\0"))throw new Error("Invalid path");
    if(path.endsWith("/"))path+="index.html";
    const file=resolve(root,"."+path);if(!file.startsWith(root+sep)){res.writeHead(403);res.end("Forbidden");return;}
    const type=mime[extname(file)]||"application/octet-stream";let data=await readFile(file);
    const zip=/text|json|javascript|svg/.test(type)&&/\bgzip\b/.test(req.headers["accept-encoding"]||"");if(zip)data=gzipSync(data);
    res.writeHead(200,{...headers,"Content-Type":type,"Content-Length":data.length,"Cache-Control":!dev&&/^\/(?:(?:js|css|fonts|content)\/|assets\/icons-)/.test(path)?"public, max-age=31536000, immutable":"no-cache",...(zip?{"Content-Encoding":"gzip",Vary:"Accept-Encoding"}:{})});
    res.end(req.method==="HEAD"?undefined:data);
  }catch{res.writeHead(404,{"Content-Type":"text/plain; charset=utf-8"});res.end("Not found");}
});
server.listen(port,"127.0.0.1",()=>console.log(`KAD ELEVATE Academy: http://localhost:${port}`));
