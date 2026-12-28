// A small static check: files that do not parse, imports that do not exist, that nobody uses or that are missing. Run by "npm run check"; "--fix" removes unused imports.
import {readFileSync,readdirSync,writeFileSync} from "node:fs";
import {dirname,resolve} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {transformSync} from "esbuild";
const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const FOLDERS=["src","src/core","src/ui","src/pages","backend","backend/lib","backend/routes","scripts","tests","tests/helpers","tests/e2e"];
export function lint({fix=false}={}){
  const files=FOLDERS.flatMap(d=>{try{return readdirSync(resolve(root,d)).filter(f=>f.endsWith(".mjs")).map(f=>`${d}/${f}`);}catch{return [];}}),text=new Map(files.map(f=>[f,readFileSync(resolve(root,f),"utf8")])),problems=[];
  for(const [file,source] of text)try{transformSync(source,{format:"esm",target:"es2022",logLevel:"silent"});}catch(error){for(const e of error.errors||[error])problems.push(`${file}:${e.location?.line||"?"}: ${e.text||e.message}`);}
  const exported=new Map([...text].map(([f,s])=>{
    const names=new Set([...s.matchAll(/^export (?:async )?(?:function\*?|class) (\w+)/gm)].map(m=>m[1]));
    for(const m of s.matchAll(/^export (?:const|let) (.+)$/gm)){names.add(/^\w+/.exec(m[1])?.[0]);let depth=0,quote="";const line=m[1];for(let i=0;i<line.length;i++){const c=line[i];if(quote){if(c==="\\")i++;else if(c===quote)quote="";continue;}if("\"'`/".includes(c)&&(c!=="/"||/[=(,:]/.test(line[i-1]||""))){quote=c;continue;}if("([{".includes(c))depth++;else if(")]}".includes(c))depth--;else if(c===";"&&depth===0)break;else if(c===","&&depth===0){const n=/^,\s*(\w+)\s*=/.exec(line.slice(i));if(n)names.add(n[1]);}}}
    for(const m of s.matchAll(/^export \{([^}]+)\}/gm))for(const x of m[1].split(","))names.add(x.trim().split(" as ").at(-1));
    if(/^export default/m.test(s))names.add("default");return [f,names];
  }));
  // Shortening renames every declared and imported name. A name of our own modules that survives was never imported.
  const names=[...new Set([...exported.values()].flatMap(set=>[...set]))].filter(n=>n.length>2&&n!=="default"&&!(n in globalThis)&&!["alert","input","select","stop","textarea","url"].includes(n)),free=new RegExp(`(?:(?<![\\w$.<"'/ -])|(?<=\\b(?:return|await|typeof|in|of|case|new|throw|else) ))(${names.join("|")})(?=\\(|\\.[a-zA-Z]|\\?\\.)`,"g");
  const isMethod=(code,at)=>{let depth=0;for(let i=at;i<code.length;i++){if(code[i]==="(")depth++;else if(code[i]===")"&&!--depth)return code[i+1]==="{";}return false;};
  for(const [file,source] of text)try{const {code}=transformSync(source,{format:"esm",target:"es2022",minify:true,charset:"utf8",logLevel:"silent"});for(const name of new Set([...code.matchAll(free)].filter(m=>code[m.index+m[1].length]!=="("||!isMethod(code,m.index+m[1].length)).map(m=>m[1])))problems.push(`${file}: ${name} is used but not imported`);}catch{}
  // All pages share one list of actions. A second file with the same name would silently take over the button of the first.
  const owners=new Map();for(const [file,source] of text)if(file.startsWith("src/"))for(const m of source.matchAll(/"((?:click|input|change|submit) [\w-]+)":/g)){if(owners.has(m[1]))problems.push(`${file}: "${m[1]}" is already registered in ${owners.get(m[1])}`);else owners.set(m[1],file);}
  const path=(from,rel)=>{const p=from.split("/").slice(0,-1);for(const part of rel.split("/")){if(part==="..")p.pop();else if(part!==".")p.push(part);}return p.join("/");};
  for(const [file,source] of text){
    const body=source.replace(/^import .*$/gm,"");let next=source;
    for(const m of source.matchAll(/^import (?:(\w+)(?:,\s*)?)?(?:\{([^}]*)\})? from "([^"]+)";$/gm)){
      const target=m[3].startsWith(".")?path(file,m[3]):null,keep=[];
      if(target&&!exported.has(target))problems.push(`${file}: the file ${target} does not exist`);
      for(const raw of (m[2]||"").split(",").map(x=>x.trim()).filter(Boolean)){
        const [name,alias]=raw.split(" as ").map(x=>x.trim()),used=new RegExp(`(?:^|[^\\w$.]|\\.\\.\\.)${alias||name}(?![\\w$])`,"m").test(body);
        if(target&&exported.has(target)&&!exported.get(target).has(name))problems.push(`${file}: ${name} is not exported by ${target}`);
        if(used)keep.push(raw);else if(!fix)problems.push(`${file}: ${name} is imported but never used`);
      }
      if(fix&&m[2]!==undefined){const line=keep.length||m[1]?`import ${m[1]?`${m[1]}${keep.length?",":""}`:""}${keep.length?`{${keep.join(",")}}`:""} from "${m[3]}";`:"";next=next.replace(m[0],line);}
    }
    if(fix&&next!==source)writeFileSync(resolve(root,file),next.replace(/^\n+(?=import)/gm,"").replace(/\n{3,}/g,"\n\n"));
  }
  return problems;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const list=lint({fix:process.argv.includes("--fix")});console.log(list.length?list.join("\n"):"No problems found.");if(list.length)process.exitCode=1;}
