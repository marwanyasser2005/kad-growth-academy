// Dependency-free build: joins the ES modules in import order into one self-contained page.
import {readFile,writeFile,mkdir,copyFile,cp,rm} from "node:fs/promises";
import {dirname,relative,resolve} from "node:path";
import {fileURLToPath} from "node:url";

const root=resolve(dirname(fileURLToPath(import.meta.url)),".."),entry=resolve(root,"src/app.mjs");
const IMPORT=/^import\s*(?:\{([^}]*)\}\s*from\s*)?["']([^"']+)["'];?[ \t]*\r?\n?/gm;
const order=[],sources=new Map(),visiting=new Set();
async function visit(file){
 if(sources.has(file)||visiting.has(file))return;
 visiting.add(file);const source=await readFile(file,"utf8");
 for(const [,names="",path] of source.matchAll(IMPORT)){
  if(!path.startsWith("."))throw new Error(`${relative(root,file)}: only local modules can be bundled (${path})`);
  if(/\sas\s/.test(names))throw new Error(`${relative(root,file)}: renamed imports are not supported`);
  await visit(resolve(dirname(file),path));
 }
 sources.set(file,source);order.push(file);
}
await visit(entry);
// All modules share one scope in the bundle, so a repeated top-level name would break it.
const owners=new Map();
for(const file of order)for(const [,name] of sources.get(file).matchAll(/^(?:export\s+)?(?:async\s+)?(?:const|let|var|class|function)\s+([\w$]+)/gm)){
 if(owners.has(name))throw new Error(`Top-level name "${name}" is declared in ${relative(root,owners.get(name))} and ${relative(root,file)}`);
 owners.set(name,file);
}
const bundle=order.map(file=>`\n// ${relative(root,file)}\n${sources.get(file).replace(IMPORT,"").replace(/^export\s+(?=(?:async|const|let|var|class|function)\b)/gm,"")}`).join("");
if(/^(?:import|export)\s/m.test(bundle))throw new Error("An import or export statement was not bundled");
const css=`${await readFile(resolve(root,"public/fonts.css"),"utf8")}\n${await readFile(resolve(root,"src/styles.css"),"utf8")}`.replace(/\/\*[\s\S]*?\*\//g,"").replace(/\n\s*\n+/g,"\n");
const page=(await readFile(resolve(root,"index.html"),"utf8"))
 .replace(/ ?<link rel="stylesheet"[^>]*>\r?\n/g,"").replace(/(href|content)="\/(?!\/)/g,'$1="./')
 .replace("</head>",()=>`<style>${css}</style>\n</head>`)
 .replace(/<script type="module"[^>]*><\/script>/,()=>`<script type="module">${bundle.replace(/<\/script/gi,"<\\/script")}</script>\n <script>if("serviceWorker" in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register("./sw.js").catch(function(){});</script>`);
const dist=resolve(root,"dist");
await rm(dist,{recursive:true,force:true});await mkdir(dist,{recursive:true});
await cp(resolve(root,"public/fonts"),resolve(dist,"fonts"),{recursive:true});await cp(resolve(root,"public/assets"),resolve(dist,"assets"),{recursive:true});
for(const file of ["robots.txt","_headers","manifest.webmanifest"])await copyFile(resolve(root,"public",file),resolve(dist,file));
await writeFile(resolve(dist,"index.html"),page);
// The cache name follows the content, so every release replaces the previous offline copy.
const {createHash}=await import("node:crypto"),version=createHash("sha256").update(page).digest("hex").slice(0,12);
await writeFile(resolve(dist,"sw.js"),(await readFile(resolve(root,"public/sw.js"),"utf8")).replace("__VERSION__",version));
console.log(`Built dist/index.html from ${order.length} modules: ${(Buffer.byteLength(page)/1024).toFixed(0)} KiB`);
