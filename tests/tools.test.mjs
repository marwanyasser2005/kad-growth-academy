// The commands that an administrator types: first account, backup, restore and demo data. And the links in the documents.
import test from "node:test";
import assert from "node:assert/strict";
import {execFile} from "node:child_process";
import {existsSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {dirname,join,resolve} from "node:path";
import {DatabaseSync} from "node:sqlite";
const root=resolve(import.meta.dirname,"..");
const tool=(name,args,env)=>new Promise(done=>execFile(process.execPath,["--disable-warning=ExperimentalWarning",resolve(root,"backend",name),...args],{cwd:root,env:{PATH:process.env.PATH,KAD_TEAM_PORT:"9",...env}},(error,stdout,stderr)=>done({code:error?.code||0,out:stdout+stderr})));
const count=(file,sql="SELECT COUNT(*) n FROM users")=>{const db=new DatabaseSync(file,{readOnly:true}),n=db.prepare(sql).get().n;db.close();return n;};
test("bootstrap, backup, restore",async()=>{
  const dir=mkdtempSync(join(tmpdir(),"kad-tools-")),env={KAD_DATA_DIR:dir},file=join(dir,"kad-elevate.sqlite");
  try{
    assert.equal((await tool("bootstrap.mjs",["not-an-email","X"],env)).code,1);const made=await tool("bootstrap.mjs",["First@Example.com","First Admin"],env);assert.equal(made.code,0,made.out);assert.match(made.out,/Temporary password: \S+/);assert.equal((await tool("bootstrap.mjs",["first@example.com","First Admin"],env)).code,1);
    const password=/Temporary password: (\S+)/.exec(made.out)[1],db=new DatabaseSync(file);assert(!JSON.stringify(db.prepare("SELECT * FROM users").all()).includes(password));db.close();
    for(let i=0;i<3;i++)assert.equal((await tool("backup.mjs",["--keep","2"],env)).code,0);const backups=readdirSync(join(dir,"backups"));assert.equal(backups.length,2);const copy=join(dir,"backups",backups[0]);assert.equal(count(copy),1);
    await tool("bootstrap.mjs",["second@example.com","Second Admin"],env);assert.equal(count(file),2);
    assert.equal((await tool("restore.mjs",[],env)).code,1);assert.match((await tool("restore.mjs",[copy],env)).out,/Nothing was changed/);assert.equal(count(file),2);const back=await tool("restore.mjs",[copy,"--yes"],env);assert.equal(back.code,0,back.out);assert.equal(count(file),1);
    assert.equal(count(join(dir,readdirSync(dir).find(f=>f.includes(".replaced-")))),2,"the replaced database is kept");
    const fake=join(dir,"fake.sqlite");writeFileSync(fake,"hello");assert.equal((await tool("restore.mjs",[fake,"--yes"],env)).code,1);assert.equal(count(file),1);
  }finally{rmSync(dir,{recursive:true,force:true});}
});
test("demo data uses invented people in an empty folder only",async()=>{
  const dir=mkdtempSync(join(tmpdir(),"kad-demo-"));try{const made=await tool("demo.mjs",[dir],{});assert.equal(made.code,0,made.out);const file=join(dir,"kad-elevate.sqlite");assert.equal(count(file),20);assert.equal(count(file,"SELECT COUNT(*) n FROM users WHERE email NOT LIKE '%@example.com' OR name NOT LIKE '%Demo'"),0);assert.notEqual((await tool("demo.mjs",[dir],{})).code,0,"a second run does not touch existing accounts");}finally{rmSync(dir,{recursive:true,force:true});}
});
test("every link between the documents leads to a file and a heading that exist",()=>{
  const files=[...["README.md","CHANGELOG.md","LICENSE-NOTICE.md","backend/README.md"],...readdirSync(resolve(root,"docs")).filter(f=>f.endsWith(".md")).map(f=>`docs/${f}`),...readdirSync(resolve(root,"docs/archive")).filter(f=>f.endsWith(".md")).map(f=>`docs/archive/${f}`)],read=f=>readFileSync(resolve(root,f),"utf8").replace(/```[\s\S]*?```/g,"");
  // The same names that GitHub gives to headings.
  const anchors=text=>{const seen=new Map();return new Set([...text.matchAll(/^#{1,6} (.+)$/gm)].map(([,h])=>{const slug=h.trim().toLowerCase().replace(/[^\p{L}\p{M}\p{Nd}\p{Pc}\- ]/gu,"").replaceAll(" ","-"),n=seen.get(slug)||0;seen.set(slug,n+1);return n?`${slug}-${n}`:slug;}));},broken=[];let count=0;
  for(const file of files)for(const [,target] of read(file).matchAll(/\]\(([^)\s]+)\)/g)){
    if(/^[a-z]+:/i.test(target))continue;count++;const [path,hash]=decodeURIComponent(target).split("#"),to=path?resolve(root,dirname(file),path):resolve(root,file);
    if(!existsSync(to))broken.push(`${file}: ${target}`);else if(hash&&to.endsWith(".md")&&!anchors(readFileSync(to,"utf8")).has(hash))broken.push(`${file}: ${target} (heading)`);
  }
  assert.deepEqual(broken,[]);assert(count>50,String(count));
});
