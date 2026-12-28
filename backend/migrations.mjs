// Each entry upgrades a database by one version. It runs once, inside a transaction, and only adds things:
// no table or column of an earlier release is removed or renamed.
import {rolesFromLegacy} from "./lib/roles.mjs";
import {namesOf} from "../src/core/names.mjs";

export const BASE_SCHEMA=`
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
const columns=(db,table)=>new Set(db.prepare(`PRAGMA table_info(${table})`).all().map(row=>row.name));
const addColumn=(db,table,name,definition)=>{if(!columns(db,table).has(name))db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${definition}`);};
const user="TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE";

export const MIGRATIONS=[
  // 1 (release 3.0): department and career stage, one open assignment per person and lesson.
  db=>{
    addColumn(db,"users","department","TEXT NOT NULL DEFAULT ''");addColumn(db,"users","stage","TEXT NOT NULL DEFAULT ''");
    db.exec("UPDATE assignments SET status='cancelled' WHERE status='assigned' AND rowid NOT IN (SELECT MIN(rowid) FROM assignments WHERE status='assigned' GROUP BY user_id,unit_id)");
    db.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_assignments_open ON assignments(user_id,unit_id) WHERE status='assigned'");
  },
  // 2 (release 4.0): roles, profile, settings, notices.
  db=>{
    db.exec(`CREATE TABLE user_roles(user_id ${user},role TEXT NOT NULL CHECK(role IN ('employee','mentor','manager','head','author','reviewer','hr','admin')),PRIMARY KEY(user_id,role)) WITHOUT ROWID;
    CREATE TABLE settings(key TEXT PRIMARY KEY,value TEXT NOT NULL,updated_by TEXT,updated_at TEXT NOT NULL) WITHOUT ROWID;
    CREATE TABLE notifications(id TEXT PRIMARY KEY,user_id ${user},kind TEXT NOT NULL,title_en TEXT NOT NULL,title_ar TEXT NOT NULL,body_en TEXT NOT NULL DEFAULT '',body_ar TEXT NOT NULL DEFAULT '',link TEXT NOT NULL DEFAULT '/',created_at TEXT NOT NULL,read_at TEXT);
    CREATE INDEX idx_notifications_user ON notifications(user_id,read_at,created_at);`);
    for(const [name,definition] of [["title","TEXT NOT NULL DEFAULT ''"],["about","TEXT NOT NULL DEFAULT ''"],["topics","TEXT NOT NULL DEFAULT '[]'"],["visible","INTEGER NOT NULL DEFAULT 0"],["external_id","TEXT"],["last_login_at","TEXT"]])addColumn(db,"users",name,definition);
    db.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_users_external ON users(external_id) WHERE external_id IS NOT NULL");
    const insert=db.prepare("INSERT OR IGNORE INTO user_roles(user_id,role) VALUES(?,?)");
    for(const row of db.prepare("SELECT id,role FROM users").all())for(const role of rolesFromLegacy(row.role))insert.run(row.id,role);
  },
  // 3: tests, verified skills, shared plans, certificates, feedback.
  db=>{
    addColumn(db,"quiz_attempts","request_id","TEXT");
    db.exec(`CREATE UNIQUE INDEX idx_attempts_request ON quiz_attempts(user_id,request_id) WHERE request_id IS NOT NULL;
    CREATE TABLE test_sessions(id TEXT PRIMARY KEY,user_id ${user},kind TEXT NOT NULL,ref TEXT NOT NULL,questions TEXT NOT NULL,started_at TEXT NOT NULL,submitted_at TEXT,percent INTEGER,correct INTEGER,total INTEGER,passed INTEGER,wrong TEXT NOT NULL DEFAULT '[]',result TEXT);
    CREATE INDEX idx_tests_user ON test_sessions(user_id,kind,ref,submitted_at);
    CREATE TABLE skill_records(id TEXT PRIMARY KEY,user_id ${user},skill TEXT NOT NULL,level INTEGER NOT NULL CHECK(level BETWEEN 1 AND 5),source TEXT NOT NULL CHECK(source IN ('manager','evidence','certificate')),note TEXT NOT NULL DEFAULT '',ref TEXT,by_user TEXT NOT NULL REFERENCES users(id),created_at TEXT NOT NULL);
    CREATE INDEX idx_skill_records ON skill_records(user_id,skill,created_at);
    CREATE TABLE plans(user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,data TEXT NOT NULL,shared_at TEXT NOT NULL,updated_at TEXT NOT NULL);
    CREATE TABLE plan_comments(id TEXT PRIMARY KEY,user_id ${user},author_id TEXT NOT NULL REFERENCES users(id),text TEXT NOT NULL,created_at TEXT NOT NULL);
    CREATE TABLE certificates(id TEXT PRIMARY KEY,user_id ${user},academy TEXT NOT NULL,code TEXT NOT NULL UNIQUE,score INTEGER NOT NULL,issued_at TEXT NOT NULL,revoked_at TEXT,revoked_by TEXT);
    CREATE UNIQUE INDEX idx_certificates_open ON certificates(user_id,academy) WHERE revoked_at IS NULL;
    CREATE TABLE certifications(id TEXT PRIMARY KEY,user_id ${user},name TEXT NOT NULL,issuer TEXT NOT NULL,issued_on TEXT NOT NULL,expires_on TEXT NOT NULL DEFAULT '',link TEXT NOT NULL DEFAULT '',skill TEXT NOT NULL DEFAULT '',status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','confirmed','rejected')),decided_by TEXT,decided_at TEXT,created_at TEXT NOT NULL);
    CREATE INDEX idx_certifications_user ON certifications(user_id,status);
    CREATE TABLE feedback(id TEXT PRIMARY KEY,user_id ${user},kind TEXT NOT NULL DEFAULT 'lesson',lesson_id TEXT NOT NULL DEFAULT '',text TEXT NOT NULL,reply TEXT NOT NULL DEFAULT '',status TEXT NOT NULL DEFAULT 'open',closed_by TEXT,closed_at TEXT,created_at TEXT NOT NULL);`);
  },
  // 4: onboarding, mentoring, workshops.
  db=>{
    db.exec(`CREATE TABLE onboarding(id TEXT PRIMARY KEY,user_id ${user},journey TEXT NOT NULL,start_on TEXT NOT NULL,mentor_id TEXT REFERENCES users(id) ON DELETE SET NULL,status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','ended')),created_by TEXT NOT NULL,created_at TEXT NOT NULL);
    CREATE UNIQUE INDEX idx_onboarding_open ON onboarding(user_id) WHERE status='active';
    CREATE TABLE onboarding_tasks(onboarding_id TEXT NOT NULL REFERENCES onboarding(id) ON DELETE CASCADE,task_id TEXT NOT NULL,done_at TEXT NOT NULL,done_by TEXT NOT NULL,PRIMARY KEY(onboarding_id,task_id)) WITHOUT ROWID;
    CREATE TABLE onboarding_notes(id TEXT PRIMARY KEY,onboarding_id TEXT NOT NULL REFERENCES onboarding(id) ON DELETE CASCADE,author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,text TEXT NOT NULL,created_at TEXT NOT NULL);
    CREATE TABLE mentorships(id TEXT PRIMARY KEY,mentee_id ${user},mentor_id ${user},goal TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'requested' CHECK(status IN ('requested','active','declined','ended')),created_at TEXT NOT NULL,updated_at TEXT NOT NULL);
    CREATE UNIQUE INDEX idx_mentorships_open ON mentorships(mentee_id,mentor_id) WHERE status IN ('requested','active');
    CREATE TABLE mentor_sessions(id TEXT PRIMARY KEY,mentorship_id TEXT NOT NULL REFERENCES mentorships(id) ON DELETE CASCADE,at TEXT NOT NULL,topic TEXT NOT NULL,notes TEXT NOT NULL DEFAULT '',created_at TEXT NOT NULL);
    CREATE TABLE workshops(id TEXT PRIMARY KEY,title TEXT NOT NULL,description TEXT NOT NULL,speaker TEXT NOT NULL DEFAULT '',place TEXT NOT NULL DEFAULT '',at TEXT NOT NULL,minutes INTEGER NOT NULL,seats INTEGER NOT NULL DEFAULT 0,lesson TEXT NOT NULL DEFAULT '',cancelled INTEGER NOT NULL DEFAULT 0,created_by TEXT NOT NULL,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);
    CREATE TABLE workshop_registrations(workshop_id TEXT NOT NULL REFERENCES workshops(id) ON DELETE CASCADE,user_id ${user},created_at TEXT NOT NULL,attended INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(workshop_id,user_id)) WITHOUT ROWID;`);
  },
  // 5: company knowledge and searchable documents.
  db=>{
    db.exec(`CREATE TABLE articles(id TEXT PRIMARY KEY,data TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','review','approved','published','archived')),version INTEGER NOT NULL DEFAULT 1,live TEXT,live_version INTEGER,author_id TEXT REFERENCES users(id) ON DELETE SET NULL,approved_by TEXT,published_at TEXT,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);
    CREATE INDEX idx_articles_status ON articles(status,updated_at);
    CREATE TABLE article_versions(article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,version INTEGER NOT NULL,data TEXT NOT NULL,by_user TEXT,created_at TEXT NOT NULL,PRIMARY KEY(article_id,version)) WITHOUT ROWID;
    CREATE TABLE article_events(id INTEGER PRIMARY KEY AUTOINCREMENT,article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,status TEXT NOT NULL,note TEXT NOT NULL DEFAULT '',by_user TEXT,created_at TEXT NOT NULL);
    CREATE TABLE documents(id TEXT PRIMARY KEY,title TEXT NOT NULL,file_name TEXT NOT NULL,mime TEXT NOT NULL,size INTEGER NOT NULL,sha256 TEXT NOT NULL,category TEXT NOT NULL DEFAULT '',audience TEXT NOT NULL DEFAULT '[]',review_at TEXT NOT NULL DEFAULT '',status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','approved','archived')),version INTEGER NOT NULL DEFAULT 1,uploaded_by TEXT REFERENCES users(id) ON DELETE SET NULL,approved_by TEXT,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);
    CREATE TABLE document_files(document_id TEXT PRIMARY KEY REFERENCES documents(id) ON DELETE CASCADE,data BLOB NOT NULL);
    CREATE TABLE document_chunks(id INTEGER PRIMARY KEY AUTOINCREMENT,document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,position INTEGER NOT NULL,section TEXT NOT NULL DEFAULT '',text TEXT NOT NULL,embedding BLOB);
    CREATE INDEX idx_chunks_document ON document_chunks(document_id,position);
    CREATE VIRTUAL TABLE chunk_index USING fts5(words,tokenize='unicode61 remove_diacritics 2');`);
  },
  // 6: lessons and academies written in the content studio.
  db=>{
    db.exec(`CREATE TABLE content_items(id TEXT PRIMARY KEY,kind TEXT NOT NULL CHECK(kind IN ('lesson','academy')),ref TEXT NOT NULL,data TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','review','approved','published','archived')),version INTEGER NOT NULL DEFAULT 1,published TEXT,published_version INTEGER,author_id TEXT REFERENCES users(id) ON DELETE SET NULL,reviewer_id TEXT,created_at TEXT NOT NULL,updated_at TEXT NOT NULL,UNIQUE(kind,ref));
    CREATE TABLE content_versions(item_id TEXT NOT NULL REFERENCES content_items(id) ON DELETE CASCADE,version INTEGER NOT NULL,data TEXT NOT NULL,by_user TEXT,created_at TEXT NOT NULL,PRIMARY KEY(item_id,version)) WITHOUT ROWID;
    CREATE TABLE content_events(id INTEGER PRIMARY KEY AUTOINCREMENT,item_id TEXT NOT NULL REFERENCES content_items(id) ON DELETE CASCADE,status TEXT NOT NULL,note TEXT NOT NULL DEFAULT '',by_user TEXT,created_at TEXT NOT NULL);`);
  },
  // 7: ideas, AI usage and the queue of messages. AI usage never holds the text of a request.
  db=>{
    db.exec(`CREATE TABLE ideas(id TEXT PRIMARY KEY,user_id ${user},title TEXT NOT NULL,data TEXT NOT NULL,stage TEXT NOT NULL DEFAULT 'submitted' CHECK(stage IN ('submitted','review','info','pilot','progress','implemented','declined','archived')),owner TEXT NOT NULL DEFAULT '',saving REAL,measured TEXT NOT NULL DEFAULT '',measured_hours REAL,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);
    CREATE INDEX idx_ideas_stage ON ideas(stage,updated_at);
    CREATE TABLE idea_events(id INTEGER PRIMARY KEY AUTOINCREMENT,idea_id TEXT NOT NULL REFERENCES ideas(id) ON DELETE CASCADE,by_user TEXT,stage TEXT NOT NULL DEFAULT '',note TEXT NOT NULL DEFAULT '',created_at TEXT NOT NULL);
    CREATE TABLE ai_usage(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id TEXT REFERENCES users(id) ON DELETE SET NULL,tool TEXT NOT NULL,provider TEXT NOT NULL,model TEXT NOT NULL,input_tokens INTEGER NOT NULL DEFAULT 0,output_tokens INTEGER NOT NULL DEFAULT 0,milliseconds INTEGER NOT NULL DEFAULT 0,status TEXT NOT NULL,created_at TEXT NOT NULL);
    CREATE INDEX idx_ai_usage ON ai_usage(user_id,created_at);
    CREATE TABLE deliveries(id INTEGER PRIMARY KEY AUTOINCREMENT,channel TEXT NOT NULL CHECK(channel IN ('mail','teams')),user_id TEXT REFERENCES users(id) ON DELETE CASCADE,notification_id TEXT REFERENCES notifications(id) ON DELETE CASCADE,data TEXT NOT NULL DEFAULT '{}',status TEXT NOT NULL DEFAULT 'waiting' CHECK(status IN ('waiting','sent','failed')),attempts INTEGER NOT NULL DEFAULT 0,next_at TEXT NOT NULL,error TEXT NOT NULL DEFAULT '',created_at TEXT NOT NULL,sent_at TEXT);
    CREATE INDEX idx_deliveries_next ON deliveries(status,next_at);`);addColumn(db,"preferences","mail","TEXT NOT NULL DEFAULT 'important'");
  },
  // 8: a document behind evidence, recordings of workshops, password recovery by email and private calendar addresses.
  db=>{
    addColumn(db,"evidence","link","TEXT NOT NULL DEFAULT ''");addColumn(db,"workshops","recording","TEXT NOT NULL DEFAULT ''");
    db.exec(`CREATE TABLE password_resets(token_hash TEXT PRIMARY KEY,user_id ${user},created_at TEXT NOT NULL,expires_at TEXT NOT NULL) WITHOUT ROWID;
    CREATE INDEX idx_resets_user ON password_resets(user_id);
    CREATE TABLE calendar_links(user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,token_hash TEXT NOT NULL UNIQUE,created_at TEXT NOT NULL,last_used_at TEXT);`);
  },
  // 9 (release 5.1): the name in Arabic and in English. "name" stays the account's main name.
  db=>{
    addColumn(db,"users","name_ar","TEXT NOT NULL DEFAULT ''");addColumn(db,"users","name_en","TEXT NOT NULL DEFAULT ''");
    const put=db.prepare("UPDATE users SET name_ar=?,name_en=? WHERE id=?");
    for(const u of db.prepare("SELECT id,name FROM users").all()){const {ar,en}=namesOf({name:u.name});put.run(ar,en,u.id);}
    // The organization: who reviews technical work, who stands in, and which other departments somebody leads.
    for(const [name,definition] of [["subdiscipline","TEXT NOT NULL DEFAULT ''"],["reviewer_id","TEXT REFERENCES users(id) ON DELETE SET NULL"],["acting_id","TEXT REFERENCES users(id) ON DELETE SET NULL"],["acting_until","TEXT NOT NULL DEFAULT ''"]])addColumn(db,"users",name,definition);
    db.exec(`CREATE TABLE user_more_roles(user_id ${user},role TEXT NOT NULL,PRIMARY KEY(user_id,role)) WITHOUT ROWID;
    CREATE TABLE user_departments(user_id ${user},department TEXT NOT NULL,PRIMARY KEY(user_id,department)) WITHOUT ROWID;
    CREATE INDEX idx_users_reviewer ON users(reviewer_id);CREATE INDEX idx_users_acting ON users(acting_id);`);
  },
  // 10 (release 5.1 to 5.4): approvals of content, practice results, follow-ups, plans with history, pilots, quality
  // measures, workshops that end in knowledge, and what people say about articles and videos.
  db=>{
    for(const [name,definition] of [["kind","TEXT NOT NULL DEFAULT 'mandatory'"],["revision","TEXT NOT NULL DEFAULT ''"],["release_at","TEXT"],["released_at","TEXT"],["held_at","TEXT"],["reason","TEXT NOT NULL DEFAULT ''"],["batch","TEXT NOT NULL DEFAULT ''"]])addColumn(db,"assignments",name,definition);
    db.exec("UPDATE assignments SET released_at=created_at WHERE released_at IS NULL");
    addColumn(db,"evidence","skill","TEXT NOT NULL DEFAULT ''");for(const [name,definition] of [["rubric","TEXT NOT NULL DEFAULT ''"],["next_behavior","TEXT NOT NULL DEFAULT ''"],["second","INTEGER NOT NULL DEFAULT 0"]])addColumn(db,"reviews",name,definition);
    for(const [name,definition] of [["kind","TEXT NOT NULL DEFAULT 'workshop'"],["department","TEXT NOT NULL DEFAULT ''"],["objectives","TEXT NOT NULL DEFAULT ''"],["facilitators","TEXT NOT NULL DEFAULT ''"],["zone","TEXT NOT NULL DEFAULT 'Africa/Cairo'"],["notes","TEXT NOT NULL DEFAULT ''"],["article_id","TEXT"]])addColumn(db,"workshops",name,definition);
    db.exec(`CREATE TABLE content_approvals(id INTEGER PRIMARY KEY AUTOINCREMENT,kind TEXT NOT NULL,ref TEXT NOT NULL,revision TEXT NOT NULL,status TEXT NOT NULL CHECK(status IN ('review','technical','approved','revision','archived')),owner_id TEXT REFERENCES users(id) ON DELETE SET NULL,scope TEXT NOT NULL DEFAULT '',sources TEXT NOT NULL DEFAULT '',note TEXT NOT NULL DEFAULT '',next_review TEXT NOT NULL DEFAULT '',by_user TEXT REFERENCES users(id) ON DELETE SET NULL,created_at TEXT NOT NULL);
    CREATE INDEX idx_approvals ON content_approvals(kind,ref,id);
    CREATE TABLE practice_runs(id TEXT PRIMARY KEY,user_id ${user},ref TEXT NOT NULL,revision TEXT NOT NULL,points INTEGER NOT NULL,max INTEGER NOT NULL,path TEXT NOT NULL DEFAULT '[]',request_id TEXT,created_at TEXT NOT NULL);
    CREATE INDEX idx_practice ON practice_runs(user_id,ref,created_at);CREATE UNIQUE INDEX idx_practice_request ON practice_runs(user_id,request_id) WHERE request_id IS NOT NULL;
    CREATE TABLE followups(id TEXT PRIMARY KEY,user_id ${user},evidence_id TEXT REFERENCES evidence(id) ON DELETE CASCADE,unit_id TEXT NOT NULL,skill TEXT NOT NULL DEFAULT '',day INTEGER NOT NULL CHECK(day IN (30,60,90)),due_on TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','used','not_used','no_opportunity')),answer TEXT NOT NULL DEFAULT '',answered_at TEXT,reviewer_id TEXT REFERENCES users(id) ON DELETE SET NULL,review TEXT NOT NULL DEFAULT '',reviewed_at TEXT,created_at TEXT NOT NULL,UNIQUE(evidence_id,day));
    CREATE INDEX idx_followups ON followups(user_id,status,due_on);
    CREATE TABLE plan_versions(user_id ${user},version INTEGER NOT NULL,data TEXT NOT NULL,note TEXT NOT NULL DEFAULT '',by_user TEXT,created_at TEXT NOT NULL,PRIMARY KEY(user_id,version)) WITHOUT ROWID;
    CREATE TABLE plan_targets(id TEXT PRIMARY KEY,user_id ${user},skill TEXT NOT NULL,level INTEGER NOT NULL CHECK(level BETWEEN 1 AND 5),reason TEXT NOT NULL,by_user TEXT NOT NULL,created_at TEXT NOT NULL);
    CREATE INDEX idx_plan_targets ON plan_targets(user_id,skill,created_at);
    CREATE TABLE cohorts(id TEXT PRIMARY KEY,title TEXT NOT NULL,start_on TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'planned' CHECK(status IN ('planned','active','closed')),targets TEXT NOT NULL DEFAULT '{}',data TEXT NOT NULL DEFAULT '{}',created_by TEXT NOT NULL,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);
    CREATE TABLE cohort_members(cohort_id TEXT NOT NULL REFERENCES cohorts(id) ON DELETE CASCADE,user_id ${user},place TEXT NOT NULL DEFAULT '',joined_at TEXT NOT NULL,left_at TEXT,PRIMARY KEY(cohort_id,user_id)) WITHOUT ROWID;
    CREATE TABLE cohort_answers(cohort_id TEXT NOT NULL REFERENCES cohorts(id) ON DELETE CASCADE,user_id ${user},score INTEGER CHECK(score BETWEEN 1 AND 5),text TEXT NOT NULL DEFAULT '',created_at TEXT NOT NULL,PRIMARY KEY(cohort_id,user_id)) WITHOUT ROWID;
    CREATE TABLE handover_samples(id TEXT PRIMARY KEY,cohort_id TEXT NOT NULL REFERENCES cohorts(id) ON DELETE CASCADE,phase TEXT NOT NULL CHECK(phase IN ('before','after')),stage TEXT NOT NULL DEFAULT '',complete INTEGER NOT NULL,comparable INTEGER NOT NULL DEFAULT 1,reopened INTEGER NOT NULL DEFAULT 0,sampled_on TEXT NOT NULL,note TEXT NOT NULL DEFAULT '',by_user TEXT NOT NULL,created_at TEXT NOT NULL);
    CREATE TABLE quality_measures(id TEXT PRIMARY KEY,measure TEXT NOT NULL,period TEXT NOT NULL,department TEXT NOT NULL DEFAULT '',stage TEXT NOT NULL DEFAULT '',value REAL NOT NULL,exposure REAL NOT NULL,source TEXT NOT NULL,note TEXT NOT NULL DEFAULT '',batch TEXT NOT NULL DEFAULT '',by_user TEXT NOT NULL,created_at TEXT NOT NULL,UNIQUE(measure,period,department,stage,source));
    CREATE TABLE workshop_actions(id TEXT PRIMARY KEY,workshop_id TEXT NOT NULL REFERENCES workshops(id) ON DELETE CASCADE,text TEXT NOT NULL,owner_id TEXT REFERENCES users(id) ON DELETE SET NULL,due_on TEXT NOT NULL DEFAULT '',done_at TEXT,created_at TEXT NOT NULL);
    CREATE TABLE workshop_feedback(workshop_id TEXT NOT NULL REFERENCES workshops(id) ON DELETE CASCADE,user_id ${user},score INTEGER NOT NULL CHECK(score BETWEEN 1 AND 5),text TEXT NOT NULL DEFAULT '',created_at TEXT NOT NULL,PRIMARY KEY(workshop_id,user_id)) WITHOUT ROWID;
    CREATE TABLE article_feedback(article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,user_id ${user},useful INTEGER NOT NULL,text TEXT NOT NULL DEFAULT '',created_at TEXT NOT NULL,PRIMARY KEY(article_id,user_id)) WITHOUT ROWID;
    CREATE TABLE earlier_learning(user_id ${user},lesson TEXT NOT NULL,day TEXT NOT NULL,created_at TEXT NOT NULL,PRIMARY KEY(user_id,lesson)) WITHOUT ROWID;
    CREATE TABLE video_feedback(video_id TEXT NOT NULL,user_id ${user},rating INTEGER CHECK(rating BETWEEN 1 AND 5),broken INTEGER NOT NULL DEFAULT 0,text TEXT NOT NULL DEFAULT '',status TEXT NOT NULL DEFAULT 'open',created_at TEXT NOT NULL,PRIMARY KEY(video_id,user_id)) WITHOUT ROWID;`);
  }
];
