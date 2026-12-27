// Puts a backup in place of the database. Stop the service first: npm run team:restore -- <file.sqlite> --yes
import {copyFileSync,chmodSync,existsSync,mkdirSync,renameSync,rmSync} from "node:fs";
import {dirname,resolve} from "node:path";
import {DatabaseSync} from "node:sqlite";
import {SCHEMA_VERSION,databaseFile} from "./db.mjs";
const args=process.argv.slice(2),source=args.find(a=>!a.startsWith("--")),target=databaseFile(),stop=text=>{console.error(text);process.exit(1);};
if(!source||!existsSync(source))stop("Usage: npm run team:restore -- <backup.sqlite> --yes");
const db=new DatabaseSync(resolve(source),{readOnly:true}),check=db.prepare("PRAGMA integrity_check").get().integrity_check,version=db.prepare("PRAGMA user_version").get().user_version;let people=0;
try{people=db.prepare("SELECT COUNT(*) n FROM users").get().n;}catch{stop("This file is not a KAD ELEVATE database.");}finally{db.close();}
if(check!=="ok")stop(`The backup is damaged: ${check}`);if(version>SCHEMA_VERSION)stop(`The backup comes from a newer release (version ${version}). Install that release first.`);
const port=process.env.KAD_TEAM_PORT||process.env.PORT||3000;if(await fetch(`http://127.0.0.1:${port}/api/health`,{signal:AbortSignal.timeout(1500)}).then(r=>r.ok,()=>false))stop(`The service still answers on port ${port}. Stop it first.`);
console.log(`Backup: ${resolve(source)}\nVersion ${version}, ${people} accounts\nTarget: ${target}`);if(!args.includes("--yes"))stop("Nothing was changed. Add --yes to replace the database.");
mkdirSync(dirname(target),{recursive:true,mode:0o700});
if(existsSync(target)){const kept=`${target}.replaced-${new Date().toISOString().replace(/[:.]/g,"-")}`,old=new DatabaseSync(target);old.exec("PRAGMA wal_checkpoint(TRUNCATE)");old.close();renameSync(target,kept);console.log(`The previous database was kept: ${kept}`);}
for(const end of ["-wal","-shm"])rmSync(`${target}${end}`,{force:true});copyFileSync(resolve(source),target);chmodSync(target,0o600);
console.log("Restored. Start the service again. Everybody has to sign in once more if their session is not part of the backup.");
