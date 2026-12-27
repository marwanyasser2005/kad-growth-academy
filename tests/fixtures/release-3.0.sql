-- Database of release 3.0, written by its own program, with invented people only.
CREATE TABLE users(
 id TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE COLLATE NOCASE,name TEXT NOT NULL,
 role TEXT NOT NULL CHECK(role IN ('learner','manager','admin')),manager_id TEXT REFERENCES users(id),
 password_hash TEXT NOT NULL,must_change_password INTEGER NOT NULL DEFAULT 1,active INTEGER NOT NULL DEFAULT 1,
 created_at TEXT NOT NULL,updated_at TEXT NOT NULL
, department TEXT NOT NULL DEFAULT '', stage TEXT NOT NULL DEFAULT '');
CREATE TABLE sessions(
 id_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 csrf_hash TEXT NOT NULL,created_at TEXT NOT NULL,last_seen_at TEXT NOT NULL,expires_at TEXT NOT NULL,
 user_agent TEXT NOT NULL DEFAULT '',ip TEXT NOT NULL DEFAULT ''
);
CREATE TABLE preferences(
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,language TEXT CHECK(language IN ('ar','en')) DEFAULT 'ar',
 reduced_motion INTEGER NOT NULL DEFAULT 0,high_contrast INTEGER NOT NULL DEFAULT 0,updated_at TEXT NOT NULL
);
CREATE TABLE unit_progress(
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,unit_id TEXT NOT NULL,
 read_confirmed INTEGER NOT NULL DEFAULT 0,application TEXT NOT NULL DEFAULT '',best_score INTEGER NOT NULL DEFAULT 0,
 completed_at TEXT,updated_at TEXT NOT NULL,PRIMARY KEY(user_id,unit_id)
);
CREATE TABLE quiz_attempts(
 id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,unit_id TEXT NOT NULL,
 score INTEGER NOT NULL,answer_count INTEGER NOT NULL,created_at TEXT NOT NULL
);
CREATE TABLE assignments(
 id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,unit_id TEXT NOT NULL,
 due_at TEXT,assigned_by TEXT NOT NULL REFERENCES users(id),status TEXT NOT NULL DEFAULT 'assigned',created_at TEXT NOT NULL
);
CREATE TABLE evidence(
 id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,unit_id TEXT NOT NULL,
 summary TEXT NOT NULL,result TEXT NOT NULL,next_step TEXT NOT NULL,shared_with_manager INTEGER NOT NULL DEFAULT 0,
 created_at TEXT NOT NULL,updated_at TEXT NOT NULL
);
CREATE TABLE reviews(
 id TEXT PRIMARY KEY,evidence_id TEXT NOT NULL REFERENCES evidence(id) ON DELETE CASCADE,reviewer_id TEXT NOT NULL REFERENCES users(id),
 decision TEXT NOT NULL CHECK(decision IN ('acknowledged','revise')),comment TEXT NOT NULL,created_at TEXT NOT NULL
);
CREATE TABLE audit_events(
 id INTEGER PRIMARY KEY AUTOINCREMENT,actor_id TEXT,event_type TEXT NOT NULL,target_type TEXT NOT NULL,target_id TEXT,
 metadata TEXT NOT NULL DEFAULT '{}',created_at TEXT NOT NULL
);
CREATE INDEX idx_sessions_user ON sessions(user_id);
CREATE INDEX idx_sessions_expiry ON sessions(expires_at);
CREATE INDEX idx_progress_user ON unit_progress(user_id);
CREATE INDEX idx_users_manager ON users(manager_id);
CREATE INDEX idx_evidence_user_shared ON evidence(user_id,shared_with_manager);
CREATE INDEX idx_attempts_user_unit ON quiz_attempts(user_id,unit_id);
CREATE INDEX idx_reviews_evidence ON reviews(evidence_id);
CREATE UNIQUE INDEX idx_assignments_open ON assignments(user_id,unit_id) WHERE status='assigned';
INSERT INTO users(id,email,name,role,manager_id,password_hash,must_change_password,active,created_at,updated_at,department,stage) VALUES
 ('u1','old.admin@example.com','Old Admin','admin',NULL,'hash-1',0,1,'2026-09-01T08:00:00.000Z','2026-09-01T08:00:00.000Z','support','manager'),
 ('u2','old.manager@example.com','Old Manager','manager','u1','hash-2',0,1,'2026-09-01T08:00:00.000Z','2026-09-01T08:00:00.000Z','mep','leader'),
 ('u3','old.learner@example.com','Old Learner','learner','u2','hash-3',1,1,'2026-09-02T08:00:00.000Z','2026-09-02T08:00:00.000Z','mep','emerging');
INSERT INTO unit_progress VALUES('u3','lead-trust',1,'I kept one promise in writing and told the client before the date.',100,'2026-10-01T08:00:00.000Z','2026-10-01T08:00:00.000Z'),('u3','craft-brief',0,'Half a sentence',60,NULL,'2026-10-02T08:00:00.000Z');
INSERT INTO quiz_attempts VALUES('q1','u3','lead-trust',100,5,'2026-10-01T08:00:00.000Z'),('q2','u3','craft-brief',60,5,'2026-10-02T08:00:00.000Z');
INSERT INTO assignments VALUES('a1','u3','craft-brief','2026-11-01','u2','assigned','2026-10-01T08:00:00.000Z');
INSERT INTO evidence VALUES('e1','u3','lead-trust','What I did','What happened','What is next',1,'2026-10-03T08:00:00.000Z','2026-10-03T08:00:00.000Z');
INSERT INTO reviews VALUES('r1','e1','u2','acknowledged','Clear and useful','2026-10-04T08:00:00.000Z');
INSERT INTO preferences VALUES('u3','ar',0,0,'2026-10-01T08:00:00.000Z');
INSERT INTO audit_events(actor_id,event_type,target_type,target_id,metadata,created_at) VALUES('u1','user_created','user','u3','{}','2026-09-02T08:00:00.000Z');
PRAGMA user_version=1;
