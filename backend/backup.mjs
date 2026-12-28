// Creates a consistent copy of the live database. Safe to run while the service is working.
// npm run team:backup -- [folder] [--keep 30]
import {chmodSync,mkdirSync,readdirSync,rmSync,statSync,writeFileSync} from "node:fs";
import {resolve} from "node:path";
import {DatabaseSync} from "node:sqlite";
import {databaseFile} from "./db.mjs";
const args=process.argv.slice(2),keepAt=args.indexOf("--keep"),keep=keepAt>=0?Number(args.splice(keepAt,2)[1]):0,target=resolve(args[0]||process.env.KAD_BACKUP_DIR||resolve(databaseFile(),"..","backups"));
// The result stands beside the database, where the administration page and "npm run team:status" look for it.
const note=result=>{try{writeFileSync(resolve(databaseFile(),"..","last-backup.json"),JSON.stringify({at:new Date().toISOString(),...result}),{mode:0o600});}catch{}};
try{
  mkdirSync(target,{recursive:true,mode:0o700});const file=resolve(target,`kad-elevate-${new Date().toISOString().replace(/[:.]/g,"-")}.sqlite`);
  const db=new DatabaseSync(databaseFile(),{readOnly:true});db.exec("PRAGMA busy_timeout=10000");db.prepare("VACUUM INTO ?").run(file);db.close();chmodSync(file,0o600);
  const copy=new DatabaseSync(file,{readOnly:true}),state=copy.prepare("PRAGMA integrity_check").get().integrity_check;copy.close();if(state!=="ok")throw new Error(`The copy is damaged: ${state}`);
  if(keep>0)for(const old of readdirSync(target).filter(f=>/^kad-elevate-\d{4}.*\.sqlite$/.test(f)).sort().slice(0,-keep))rmSync(resolve(target,old));
  note({ok:true,size:statSync(file).size});console.log(`Backup created and checked: ${file}\nIt contains personal data. Move it to encrypted storage and test a restore from time to time.`);
}catch(error){note({ok:false,error:String(error.code||error.message).slice(0,120)});console.error(`No backup was made: ${error.message}`);process.exit(1);}
