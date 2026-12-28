// A fire drill for backups: copies the live database, restores the copy into an empty folder, starts the service on it,
// restarts it, and compares everything. The live database is only read.  npm run team:drill [-- backup.sqlite] [--keep]
import {existsSync,mkdtempSync,rmSync,statSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import {DatabaseSync} from "node:sqlite";
import {pathToFileURL} from "node:url";
import {databaseFile,openDatabase} from "./db.mjs";
import {createTeamServer} from "./server.mjs";
const quote=name=>`"${name.replaceAll('"','""')}"`;
// Schema, rows of every table, and links between tables. No content of a row is read into the report.
export function describe(file){
  const db=new DatabaseSync(file,{readOnly:true});
  try{
    const tables=db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map(t=>t.name);
    return {version:db.prepare("PRAGMA user_version").get().user_version,integrity:db.prepare("PRAGMA integrity_check").get().integrity_check,brokenLinks:db.prepare("PRAGMA foreign_key_check").all().length,schema:db.prepare("SELECT type,name,sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type,name").all().map(r=>`${r.type} ${r.name} ${String(r.sql||"").replace(/\s+/g," ")}`),counts:Object.fromEntries(tables.map(t=>[t,db.prepare(`SELECT COUNT(*) n FROM ${quote(t)}`).get().n]))};
  }finally{db.close();}
}
// Session rows and queues change while a service runs, so they are not part of the comparison after the start.
const MOVING=new Set(["sessions","audit_events","deliveries"]);
export function differences(a,b,{ignore=new Set()}={}){
  const out=[];if(a.version!==b.version)out.push(`version ${a.version} became ${b.version}`);const left=new Set(a.schema),right=new Set(b.schema);for(const s of left)if(!right.has(s))out.push(`missing: ${s.slice(0,60)}`);
  for(const t of new Set([...Object.keys(a.counts),...Object.keys(b.counts)]))if(!ignore.has(t)&&a.counts[t]!==b.counts[t])out.push(`${t}: ${a.counts[t]??"no table"} rows became ${b.counts[t]??"no table"}`);return out;
}
export async function drill({source=databaseFile(),live=true,keep=false}={}){
  if(!existsSync(source))throw new Error(`There is no database at ${source}`);
  const folder=mkdtempSync(join(tmpdir(),"kad-drill-")),target=databaseFile(folder),started=Date.now(),problems=[],steps=[];
  try{
    const from=new DatabaseSync(resolve(source),{readOnly:true});from.exec("PRAGMA busy_timeout=10000");from.prepare("VACUUM INTO ?").run(target);from.close();const copy=describe(target);
    if(copy.integrity!=="ok")problems.push(`The copy is damaged: ${copy.integrity}`);if(copy.brokenLinks)problems.push(`${copy.brokenLinks} rows point to something that is gone`);
    if(!live){const was=describe(resolve(source));problems.push(...differences(was,copy));}
    steps.push(["copy",Date.now()-started]);const before=copy.version;
    // Twice: the first start may upgrade an old backup, the second one must change nothing.
    let first=null;for(const round of [1,2]){
      const begin=Date.now(),team=createTeamServer({dataDir:folder,log:error=>problems.push(`The service reported: ${error.message}`)});await new Promise(done=>team.server.listen(0,"127.0.0.1",done));
      try{const base=`http://127.0.0.1:${team.server.address().port}`,health=await fetch(`${base}/api/health`).then(r=>r.json()),closed=(await fetch(`${base}/api/notifications`)).status;if(health.status!=="ok")problems.push("The health check failed");if(closed!==401)problems.push(`Without signing in the answer was ${closed} instead of 401`);}finally{await team.close();}
      const now=describe(target);if(now.integrity!=="ok"||now.brokenLinks)problems.push(`After start ${round} the database is not whole`);
      if(round===1){first=now;if(before===now.version)problems.push(...differences(copy,now,{ignore:MOVING}));else for(const [t,n] of Object.entries(copy.counts))if(!MOVING.has(t)&&now.counts[t]<n)problems.push(`${t} lost rows in the upgrade`);}else problems.push(...differences(first,now,{ignore:MOVING}));steps.push([`start ${round}`,Date.now()-begin]);
    }
    // Every account still has its password hash, and there is somebody who can administer the service.
    const db=openDatabase(folder),people=db.one("SELECT COUNT(*) n FROM users WHERE active=1").n,admins=db.one("SELECT COUNT(*) n FROM user_roles r JOIN users u ON u.id=r.user_id WHERE r.role='admin' AND u.active=1").n,empty=db.one("SELECT COUNT(*) n FROM users WHERE active=1 AND password_hash=''").n;db.close();if(!admins)problems.push("No active administrator in the backup");if(empty)problems.push(`${empty} accounts without a password`);
    return {ok:!problems.length,problems,version:first.version,upgradedFrom:before===first.version?null:before,tables:Object.keys(first.counts).length,rows:Object.values(copy.counts).reduce((a,b)=>a+b,0),people,size:statSync(target).size,seconds:Math.round((Date.now()-started)/100)/10,steps,folder:keep?folder:null};
  }finally{if(!keep)rmSync(folder,{recursive:true,force:true});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2),file=args.find(a=>!a.startsWith("--"));
  try{
    const r=await drill({source:file||databaseFile(),live:!file,keep:args.includes("--keep")});console.log(`${r.ok?"The backup can be restored.":"The drill FAILED."}\nDatabase version ${r.version}${r.upgradedFrom===null?"":` (upgraded from ${r.upgradedFrom})`}, ${r.tables} tables, ${r.rows} rows, ${r.people} active accounts, ${r.seconds} seconds${r.folder?`\nKept for a look: ${r.folder}. It holds personal data. Delete it afterwards.`:""}`);for(const p of r.problems)console.error(`- ${p}`);
    if(!file)writeFileSync(resolve(databaseFile(),"..","last-drill.json"),JSON.stringify({at:new Date().toISOString(),ok:r.ok,seconds:r.seconds}));process.exit(r.ok?0:1);
  }catch(error){console.error(`The drill could not run: ${error.message}`);process.exit(1);}
}
