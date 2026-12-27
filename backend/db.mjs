import {mkdirSync} from "node:fs";
import {resolve} from "node:path";
import {DatabaseSync} from "node:sqlite";

const SCHEMA=`
CREATE TABLE IF NOT EXISTS users(
 id TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE COLLATE NOCASE,name TEXT NOT NULL,
 role TEXT NOT NULL CHECK(role IN ('learner','manager','admin')),manager_id TEXT REFERENCES users(id),
 password_hash TEXT NOT NULL,must_change_password INTEGER NOT NULL DEFAULT 1,active INTEGER NOT NULL DEFAULT 1,
 created_at TEXT NOT NULL,updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions(
 id_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 csrf_hash TEXT NOT NULL,created_at TEXT NOT NULL,last_seen_at TEXT NOT NULL,expires_at TEXT NOT NULL,
 user_agent TEXT NOT NULL DEFAULT '',ip TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS preferences(
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,language TEXT CHECK(language IN ('ar','en')) DEFAULT 'ar',
 reduced_motion INTEGER NOT NULL DEFAULT 0,high_contrast INTEGER NOT NULL DEFAULT 0,updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS unit_progress(
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,unit_id TEXT NOT NULL,
 read_confirmed INTEGER NOT NULL DEFAULT 0,application TEXT NOT NULL DEFAULT '',best_score INTEGER NOT NULL DEFAULT 0,
 completed_at TEXT,updated_at TEXT NOT NULL,PRIMARY KEY(user_id,unit_id)
);
CREATE TABLE IF NOT EXISTS quiz_attempts(
 id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,unit_id TEXT NOT NULL,
 score INTEGER NOT NULL,answer_count INTEGER NOT NULL,created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS assignments(
 id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,unit_id TEXT NOT NULL,
 due_at TEXT,assigned_by TEXT NOT NULL REFERENCES users(id),status TEXT NOT NULL DEFAULT 'assigned',created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS evidence(
 id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,unit_id TEXT NOT NULL,
 summary TEXT NOT NULL,result TEXT NOT NULL,next_step TEXT NOT NULL,shared_with_manager INTEGER NOT NULL DEFAULT 0,
 created_at TEXT NOT NULL,updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS reviews(
 id TEXT PRIMARY KEY,evidence_id TEXT NOT NULL REFERENCES evidence(id) ON DELETE CASCADE,reviewer_id TEXT NOT NULL REFERENCES users(id),
 decision TEXT NOT NULL CHECK(decision IN ('acknowledged','revise')),comment TEXT NOT NULL,created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS audit_events(
 id INTEGER PRIMARY KEY AUTOINCREMENT,actor_id TEXT,event_type TEXT NOT NULL,target_type TEXT NOT NULL,target_id TEXT,
 metadata TEXT NOT NULL DEFAULT '{}',created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_progress_user ON unit_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_users_manager ON users(manager_id);
CREATE INDEX IF NOT EXISTS idx_evidence_user_shared ON evidence(user_id,shared_with_manager);
CREATE INDEX IF NOT EXISTS idx_attempts_user_unit ON quiz_attempts(user_id,unit_id);
CREATE INDEX IF NOT EXISTS idx_reviews_evidence ON reviews(evidence_id);
`;
// Each entry upgrades a database by one version and runs once, inside a transaction.
const MIGRATIONS=[
 db=>{
  const columns=new Set(db.prepare("PRAGMA table_info(users)").all().map(row=>row.name));
  if(!columns.has("department"))db.exec("ALTER TABLE users ADD COLUMN department TEXT NOT NULL DEFAULT ''");
  if(!columns.has("stage"))db.exec("ALTER TABLE users ADD COLUMN stage TEXT NOT NULL DEFAULT ''");
  // One open assignment per person and unit. Keep the earliest when an older database holds duplicates.
  db.exec("UPDATE assignments SET status='cancelled' WHERE status='assigned' AND rowid NOT IN (SELECT MIN(rowid) FROM assignments WHERE status='assigned' GROUP BY user_id,unit_id)");
  db.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_assignments_open ON assignments(user_id,unit_id) WHERE status='assigned'");
 }
];

export const now=()=>new Date().toISOString();
export const id=prefix=>`${prefix}_${crypto.randomUUID()}`;

export function openDatabase(directory=process.env.KAD_DATA_DIR||"backend/data"){
 const dataDir=resolve(directory);
 mkdirSync(dataDir,{recursive:true,mode:0o700});
 const databasePath=resolve(dataDir,"kad-elevate.sqlite");
 const db=new DatabaseSync(databasePath);
 db.exec("PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA synchronous=NORMAL;");
 const transaction=fn=>{db.exec("BEGIN IMMEDIATE");try{const result=fn();db.exec("COMMIT");return result;}catch(error){db.exec("ROLLBACK");throw error;}};
 db.exec(SCHEMA);
 const version=db.prepare("PRAGMA user_version").get().user_version;
 for(let next=version;next<MIGRATIONS.length;next++)transaction(()=>{MIGRATIONS[next](db);db.exec(`PRAGMA user_version=${next+1}`);});
 const audit=(actorId,eventType,targetType,targetId=null,metadata={})=>{
  db.prepare("INSERT INTO audit_events(actor_id,event_type,target_type,target_id,metadata,created_at) VALUES(?,?,?,?,?,?)")
   .run(actorId||null,eventType,targetType,targetId,JSON.stringify(metadata),now());
 };
 return {db,databasePath,transaction,audit,close:()=>db.close()};
}
