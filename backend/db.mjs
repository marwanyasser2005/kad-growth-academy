import {chmodSync,existsSync,mkdirSync,renameSync,rmSync} from "node:fs";
import {resolve} from "node:path";
import {DatabaseSync} from "node:sqlite";
import {BASE_SCHEMA,MIGRATIONS} from "./migrations.mjs";
import {shown} from "./lib/language.mjs";

export const SCHEMA_VERSION=MIGRATIONS.length;
export const now=()=>new Date().toISOString();
export const id=prefix=>`${prefix}_${crypto.randomUUID()}`;
export const databaseFile=(directory=process.env.KAD_DATA_DIR||"backend/data")=>resolve(directory,"kad-elevate.sqlite");

export function openDatabase(directory=process.env.KAD_DATA_DIR||"backend/data"){
  const dataDir=resolve(directory);mkdirSync(dataDir,{recursive:true,mode:0o700});
  const databasePath=databaseFile(directory),db=new DatabaseSync(databasePath);
  db.exec("PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA synchronous=NORMAL;");
  db.function("shown_name",{directOnly:true},(name,ar,en)=>shown(name,ar,en)||null);
  let depth=0;
  const transaction=fn=>{if(depth)return fn();db.exec("BEGIN IMMEDIATE");depth++;try{const result=fn();db.exec("COMMIT");return result;}catch(error){db.exec("ROLLBACK");throw error;}finally{depth--;}};
  const version=db.prepare("PRAGMA user_version").get().user_version,used=db.prepare("SELECT COUNT(*) n FROM sqlite_master WHERE type='table' AND name='users'").get().n>0;
  if(version>MIGRATIONS.length){db.close();throw new Error(`This database has version ${version}, but the program knows only version ${MIGRATIONS.length}. Start the newer release, or restore the backup that was made before the upgrade.`);}
  let upgradeCopy=null;
  if(used&&version<MIGRATIONS.length){
    // A complete copy before every upgrade. To go back, stop the service and put this file in place of the database.
    upgradeCopy=resolve(dataDir,`kad-elevate.before-v${MIGRATIONS.length}.sqlite`);
    // It gets its name only when it is complete, so that a copy that broke off is never taken for a good one.
    if(!existsSync(upgradeCopy)){const part=`${upgradeCopy}.part`;rmSync(part,{force:true});db.prepare("VACUUM INTO ?").run(part);chmodSync(part,0o600);renameSync(part,upgradeCopy);}
  }
  db.exec(BASE_SCHEMA);
  for(let next=version;next<MIGRATIONS.length;next++)transaction(()=>{MIGRATIONS[next](db);db.exec(`PRAGMA user_version=${next+1}`);});
  const statements=new Map(),prepare=sql=>{let s=statements.get(sql);if(!s){s=db.prepare(sql);statements.set(sql,s);}return s;};
  const one=(sql,...args)=>prepare(sql).get(...args),all=(sql,...args)=>prepare(sql).all(...args),run=(sql,...args)=>prepare(sql).run(...args);
  const audit=(actorId,type,targetType,targetId=null,metadata={})=>{run("INSERT INTO audit_events(actor_id,event_type,target_type,target_id,metadata,created_at) VALUES(?,?,?,?,?,?)",actorId||null,type,targetType,targetId,JSON.stringify(metadata),now());};
  return {db,one,all,run,databasePath,dataDir,transaction,audit,upgradedFrom:used&&version<MIGRATIONS.length?version:null,upgradeCopy,close:()=>{statements.clear();db.close();}};
}
