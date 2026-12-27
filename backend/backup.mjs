// Creates a consistent copy of the live database. Safe to run while the service is working.
import {mkdirSync,chmodSync} from "node:fs";
import {resolve} from "node:path";
import {openDatabase} from "./db.mjs";
const target=resolve(process.argv[2]||"backend/data/backups");
mkdirSync(target,{recursive:true,mode:0o700});
const file=resolve(target,`kad-elevate-${new Date().toISOString().replace(/[:.]/g,"-")}.sqlite`);
const {db,close}=openDatabase();
db.prepare("VACUUM INTO ?").run(file);chmodSync(file,0o600);close();
console.log(`Backup created: ${file}\nIt contains personal data. Move it to encrypted storage and test a restore.`);
