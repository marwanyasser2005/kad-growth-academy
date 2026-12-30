// Builds the application into dist/: checked content as JSON, one JavaScript entry with lazy page chunks,
// one style sheet, hashed fonts and a service worker that knows the exact file list.
import {createHash} from "node:crypto";
import {cp,mkdir,readFile,readdir,rm,writeFile} from "node:fs/promises";
import {dirname,relative,resolve} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {build} from "esbuild";
import {contentFiles} from "../backend/lib/content-output.mjs";

const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const VERSION=JSON.parse(await readFile(resolve(root,"package.json"),"utf8")).version;
const hash=data=>createHash("sha256").update(data).digest("hex").slice(0,8);

export async function buildSite({outdir=resolve(root,"dist"),minify=true}={}){
  const started=Date.now();
  await rm(outdir,{recursive:true,force:true});await mkdir(resolve(outdir,"assets"),{recursive:true});
  // Content first: a mistake in a lesson must stop the build.
  const files=contentFiles({fresh:true}),written=[];
  const contentHash=hash(JSON.stringify(files));
  for(const [name,data] of Object.entries(files)){
    const path=`content/${contentHash}/${name}`;
    await mkdir(dirname(resolve(outdir,path)),{recursive:true});await writeFile(resolve(outdir,path),JSON.stringify(data));written.push(path);
  }
  // Icons: the sprite is versioned by name, and every icon that the source uses must exist.
  const sprite=await readFile(resolve(root,"public/assets/icons.svg"),"utf8"),iconPath=`assets/icons-${hash(sprite)}.svg`;
  await writeFile(resolve(outdir,iconPath),sprite);
  const known=new Set([...sprite.matchAll(/<symbol id="([^"]+)"/g)].map(m=>m[1])),missing=new Set();
  for(const folder of ["src","src/ui","src/pages","src/core"]){
    for(const file of await readdir(resolve(root,folder)).catch(()=>[]))if(file.endsWith(".mjs")){
      const source=await readFile(resolve(root,folder,file),"utf8");
      for(const [,name] of source.matchAll(/\bicon\("([a-z0-9-]+)"/g))if(!known.has(name))missing.add(`${name} (${folder}/${file})`);
      for(const [,name] of source.matchAll(/\b(?:icon:|iconButton\(|empty\()"([a-z0-9-]+)"/g))if(!known.has(name))missing.add(`${name} (${folder}/${file})`);
    }
  }
  for(const list of [files["catalog.json"].academies,files["catalog.json"].tracks,files["catalog.json"].departments,files["catalog.json"].sectors,files["catalog.json"].specializations,files["catalog.json"].lessons])for(const item of list)if(item.icon&&!known.has(item.icon))missing.add(`${item.icon} (content: ${item.id})`);
  if(missing.size)throw new Error(`Icons that are not in public/assets/icons.svg: ${[...missing].join(", ")}`);

  const host=process.env.VITE_SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL||"";
  const key=process.env.VITE_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||"";
  if(key&&!key.startsWith("sb_publishable_"))throw Error("Expected publishable key only");
  const define={"import.meta.env.VITE_SUPABASE_URL":JSON.stringify(host),"import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY":JSON.stringify(key),__VERSION__:JSON.stringify(VERSION),__CONTENT__:JSON.stringify(`content/${contentHash}/`),__ICONS__:JSON.stringify(iconPath)};
  const common={absWorkingDir:root,bundle:true,minify,metafile:true,logLevel:"warning",define,sourcemap:minify?false:"linked"};
  const js=await build({...common,entryPoints:{app:"src/app.mjs"},outdir:resolve(outdir,"js"),format:"esm",splitting:true,target:"es2022",entryNames:"[name]-[hash]",chunkNames:"[name]-[hash]"});
  const css=await build({...common,entryPoints:{app:"src/styles/index.css"},outdir:resolve(outdir,"css"),entryNames:"[name]-[hash]",assetNames:"../fonts/[name]-[hash]",loader:{".woff2":"file"},target:["chrome111","firefox115","safari16.4"]});
  const outputs=meta=>Object.entries(meta.outputs).map(([path,info])=>({path:relative(outdir,resolve(root,path)).replaceAll("\\","/"),...info}));
  const jsOut=outputs(js.metafile),entry=jsOut.find(o=>o.entryPoint==="src/app.mjs"),byPath=new Map(jsOut.map(o=>[o.path,o]));
  const firstLoad=new Set();const follow=path=>{if(firstLoad.has(path))return;firstLoad.add(path);for(const i of byPath.get(path)?.imports||[])if(i.kind==="import-statement")follow(relative(outdir,resolve(root,i.path)).replaceAll("\\","/"));};follow(entry.path);
  // The page of the very first visit is small and loads together with the frame, so that nothing waits in a row.
  follow(jsOut.find(o=>o.entryPoint==="src/pages/welcome.mjs").path);
  const styles=outputs(css.metafile).find(o=>o.path.endsWith(".css")).path,fonts=outputs(css.metafile).filter(o=>o.path.endsWith(".woff2")).map(o=>o.path);
  const font=name=>fonts.find(path=>path.includes(name));

  for(const name of ["icon-192.png","icon-512.png","kad-logo.png","kad-wordmark.png"])await cp(resolve(root,"public/assets",name),resolve(outdir,"assets",name));
  for(const name of ["robots.txt","manifest.webmanifest","_headers"])await cp(resolve(root,"public",name),resolve(outdir,name));
  await writeFile(resolve(outdir,"fonts/LICENSES.txt"),`Plus Jakarta Sans\n\n${await readFile(resolve(root,"src/styles/fonts/LICENSE-Plus-Jakarta-Sans.txt"),"utf8")}\n\nAlexandria\n\n${await readFile(resolve(root,"src/styles/fonts/LICENSE-Alexandria.txt"),"utf8")}\n\nIBM Plex Sans Arabic\n\n${await readFile(resolve(root,"src/styles/fonts/LICENSE-IBM-Plex-Sans-Arabic.txt"),"utf8")}`);

  const head=[
    `<link rel="stylesheet" href="${styles}">`,
    `<link rel="modulepreload" href="${entry.path}">`,
    ...[...firstLoad].filter(path=>path!==entry.path).map(path=>`<link rel="modulepreload" href="${path}">`),
    `<link rel="preload" href="content/${contentHash}/catalog.json" as="fetch" crossorigin="anonymous">`
  ].join("\n  ");
  const page=(await readFile(resolve(root,"index.html"),"utf8")).replace("<!--build:head-->",head).replace("<!--build:script-->",`<script type="module" src="${entry.path}"></script>`)
    .replace("%FONT_AR%",font("alexandria-arabic")).replace("%FONT_EN%",font("jakarta-latin-")||font("jakarta-latin"));
  await writeFile(resolve(outdir,"index.html"),page);

  // Offline copy: the shell and every page chunk are stored at install, lessons when they are first opened.
  const shell=["./",styles,...jsOut.filter(o=>o.path.endsWith(".js")).map(o=>o.path),...fonts.filter(path=>!path.includes("latin-ext")),iconPath,"assets/kad-wordmark.png",`content/${contentHash}/catalog.json`,`content/${contentHash}/details.json`,"manifest.webmanifest"];
  const worker=(await readFile(resolve(root,"public/sw.js"),"utf8")).replace("__CACHE__",`kad-${hash(page+shell.join())}`).replace("[/*__FILES__*/]",JSON.stringify(shell));
  await writeFile(resolve(outdir,"sw.js"),worker);
  const size=paths=>paths.reduce((sum,path)=>sum+(byPath.get(path)?.bytes||0),0);
  return {outdir,milliseconds:Date.now()-started,contentHash,entry:entry.path,firstLoadBytes:size([...firstLoad]),chunks:jsOut.length,contentFiles:written.length};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const result=await buildSite({minify:!process.argv.includes("--dev")});
  console.log(`Built dist/ in ${result.milliseconds} ms: ${result.contentFiles} content files, ${result.chunks} script files, ${(result.firstLoadBytes/1024).toFixed(0)} KiB of script on first load`);
}
