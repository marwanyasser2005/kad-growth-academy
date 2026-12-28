// For a scheduled check: is the service up, and is there a fresh backup? Ends with 1 if somebody has to look.
// npm run team:status [-- --hours 26]
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {databaseFile} from "./db.mjs";
const args=process.argv.slice(2),at=args.indexOf("--hours"),hours=at>=0?Number(args[at+1])||26:26,port=process.env.KAD_TEAM_PORT||process.env.PORT||3000,problems=[],read=name=>{try{return JSON.parse(readFileSync(resolve(databaseFile(),"..",name),"utf8"));}catch{return null;}};
const health=await fetch(`http://127.0.0.1:${port}/api/health`,{signal:AbortSignal.timeout(5000)}).then(r=>r.json(),()=>null);if(health?.status!=="ok")problems.push(`The service does not answer on port ${port}.`);
const backup=read("last-backup.json"),age=backup?(Date.now()-Date.parse(backup.at))/3600000:Infinity;if(!backup)problems.push("No backup was made yet.");else if(!backup.ok)problems.push(`The last backup failed: ${backup.error}`);else if(age>hours)problems.push(`The last backup is ${Math.round(age)} hours old.`);
const drill=read("last-drill.json");if(drill&&!drill.ok)problems.push("The last restore drill failed.");console.log(problems.length?problems.join("\n"):`Everything is fine. Release ${health.release}, last backup ${backup.at}${drill?`, last drill ${drill.at}`:", no restore drill yet"}.`);process.exit(problems.length?1:0);
